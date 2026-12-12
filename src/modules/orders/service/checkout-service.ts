import 'server-only';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@/generated/prisma-client/client';
import { findPublishedProducts } from '@/modules/catalog/repository/catalog-repository';
import { calculateCart, cartSchema } from '@/modules/cart/logic';
import { calculateShipping } from '@/modules/shipping/rates';
import { validateCheckoutDetails } from '../checkout-validation';
import { simulationEnabled } from '../payment';

// El servicio recibe una identidad obtenida de la sesión por la action.
// La clave evita crear dos pedidos al repetir la misma petición.
export async function reserveOrder(
  customerId: string,
  input: unknown,
  items: unknown,
  key: string,
  expectedTotal: number,
) {
  if (!simulationEnabled()) throw new Error('Los pagos online todavía no están disponibles.');
  if (!z.uuid().safeParse(key).success) throw new Error('Solicitud no válida.');
  const parsedCart = cartSchema.safeParse(items);
  if (!parsedCart.success) throw new Error('Revisa las prendas y cantidades.');
  const cart = parsedCart.data;
  await expireReservations();
  return prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT id FROM customers WHERE id = ${customerId} FOR UPDATE`;
      const customer = await tx.customer.findUnique({ where: { id: customerId } });
      if (!customer?.emailVerified) throw new Error('Confirma tu correo para continuar.');
      const existing = await tx.order.findUnique({ where: { checkoutKey: key } });
      if (existing) {
        if (existing.customerId !== customerId) throw new Error('Solicitud no válida.');
        return existing;
      }
      if (await tx.order.count({ where: { customerId, status: 'PENDING' } }))
        throw new Error('Tienes un pedido pendiente. Revísalo en Mis pedidos antes de crear otro.');
      await lockProducts(
        tx,
        cart.map((i) => i.productId),
      );
      // El servidor vuelve a obtener tarifas y productos: no toma los precios del navegador.
      const rates = await tx.shippingRate.findMany({ where: { approved: true } });
      const details = validateCheckoutDetails(
        { ...(input as object), email: customer.email },
        rates.map((r) => r.country),
      );
      if (!details.success) throw new Error('Revisa la dirección y el destino del envío.');
      const shipping = calculateShipping(details.data, rates);
      if (!shipping) throw new Error('No hay una tarifa aprobada para esta dirección.');
      const calculated = calculateCart(cart, await findPublishedProducts(tx));
      const total = calculated.total + shipping.priceCents;
      if (
        !Number.isSafeInteger(expectedTotal) ||
        expectedTotal !== calculated.total + shipping.priceCents
      )
        throw new Error('El importe ha cambiado. Calcula el total de nuevo antes de continuar.');
      const { email, name, ...address } = details.data;
      // Pedido, líneas y reservas se guardan juntos en la misma transacción.
      return tx.order.create({
        data: {
          id: randomUUID(),
          customerId,
          checkoutKey: key,
          email,
          shippingName: name,
          shippingAddress: address,
          shippingZone: shipping.zone,
          subtotalCents: calculated.total,
          shippingCents: shipping.priceCents,
          totalCents: total,
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
          items: {
            create: calculated.lines.map((line) => ({
              id: randomUUID(),
              productId: line.productId,
              productName: line.name,
              size: line.size,
              quantity: line.quantity,
              unitPriceCents: line.priceCents,
            })),
          },
          reservations: {
            create: calculated.lines.map((line) => ({
              productId: line.productId,
              size: line.size,
              quantity: line.quantity,
            })),
          },
        },
      });
    },
    { timeout: 15000 },
  );
}

export async function lockProducts(tx: Prisma.TransactionClient, ids: string[]) {
  for (const id of [...new Set(ids)].sort())
    await tx.$queryRaw`SELECT id FROM products WHERE id = ${id}::uuid FOR UPDATE`;
}

// La pasarela real deberá confirmar su cierre antes de liberar reservas.
// Este barrido únicamente afecta al entorno de simulación, sin cobros reales.
export async function expireReservations() {
  if (!simulationEnabled()) return;
  const expired = await prisma.order.findMany({
    where: { status: 'PENDING', expiresAt: { lte: new Date() } },
    select: { id: true },
    take: 100,
  });
  for (const { id } of expired)
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM orders WHERE id = ${id}::uuid FOR UPDATE`;
      const order = await tx.order.findUnique({ where: { id } });
      if (!order || order.status !== 'PENDING' || !order.expiresAt || order.expiresAt > new Date())
        return;
      await tx.reservation.updateMany({
        where: { orderId: id, status: 'ACTIVE' },
        data: { status: 'RELEASED' },
      });
      await tx.order.update({
        where: { id },
        data: { status: 'EXPIRED', paymentStatus: 'EXPIRED' },
      });
    });
}

export async function simulatePayment(
  customerId: string,
  id: string,
  outcome: 'paid' | 'rejected' | 'cancel',
) {
  if (!simulationEnabled()) throw new Error('La simulación no está disponible.');
  if (!z.uuid().safeParse(id).success) throw new Error('Pedido no válido.');
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM orders WHERE id = ${id}::uuid FOR UPDATE`;
    const order = await tx.order.findFirst({
      where: { id, customerId },
      include: { reservations: true },
    });
    if (!order) throw new Error('Pedido no encontrado.');
    if (order.paymentStatus === 'PAID') return order; // Repetir la confirmación no descuenta de nuevo.
    if (order.status !== 'PENDING') throw new Error('Este pedido ya no admite pagos.');
    if (!order.expiresAt || order.expiresAt <= new Date()) {
      await tx.reservation.updateMany({
        where: { orderId: id, status: 'ACTIVE' },
        data: { status: 'RELEASED' },
      });
      return tx.order.update({
        where: { id },
        data: { status: 'EXPIRED', paymentStatus: 'EXPIRED' },
      });
    }
    if (outcome === 'rejected')
      return tx.order.update({ where: { id }, data: { paymentStatus: 'FAILED' } });
    if (outcome === 'cancel') {
      await tx.reservation.updateMany({
        where: { orderId: id, status: 'ACTIVE' },
        data: { status: 'RELEASED' },
      });
      return tx.order.update({
        where: { id },
        data: { status: 'CANCELED', paymentStatus: 'CANCELED' },
      });
    }
    await lockProducts(
      tx,
      order.reservations.map((r) => r.productId),
    );
    const allowUsed =
      (await tx.storeSettings.findUnique({ where: { id: 'store' } }))?.secondHandEnabled ?? false;
    const unavailable = await tx.product.count({
      where: {
        id: { in: order.reservations.map((r) => r.productId) },
        saleCondition: { in: allowUsed ? ['UNREVIEWED'] : ['UNREVIEWED', 'USED'] },
      },
    });
    if (unavailable) {
      await tx.reservation.updateMany({
        where: { orderId: id, status: 'ACTIVE' },
        data: { status: 'RELEASED' },
      });
      return tx.order.update({
        where: { id },
        data: { status: 'CANCELED', paymentStatus: 'CANCELED' },
      });
    }
    for (const reservation of order.reservations) {
      if (reservation.status !== 'ACTIVE') throw new Error('Reserva no disponible.');
      const changed = await tx.variant.updateMany({
        where: {
          productId: reservation.productId,
          size: reservation.size,
          stock: { gte: reservation.quantity },
        },
        data: { stock: { decrement: reservation.quantity } },
      });
      if (changed.count !== 1) throw new Error('Stock insuficiente: revisar el pedido.');
    }
    await tx.reservation.updateMany({
      where: { orderId: id, status: 'ACTIVE' },
      data: { status: 'COMMITTED' },
    });
    return tx.order.update({
      where: { id },
      data: {
        status: 'PAID',
        paymentStatus: 'PAID',
        notifications: { create: { kind: 'CONFIRMED' } },
      },
    });
  });
}
