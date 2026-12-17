import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import {
  getCustomer,
  getCustomerAddress,
} from '@/modules/customer/repository/customers-repository';
import { calculateCart, cartSchema, shippingForSpain, type CartItem } from '@/modules/cart/logic';
import {
  findPublishedProducts,
  lockProducts,
} from '@/modules/catalog/repository/catalog-repository';
import { z } from 'zod';
import {
  createOrder,
  withOrderTransaction,
  lockAttempt,
  findOrder,
  customerOrder,
} from '../repository/order-repository';

// El catálogo y la cuenta llaman a esta operación antes de mostrar disponibilidad y pedidos.
export { expireReservations } from '../repository/order-repository';

export class OrderInputError extends Error {}

export async function startOrder(
  customerId: string,
  addressId: string,
  items: CartItem[],
  attemptId: string,
) {
  // Comprobamos que el comprador y la dirección son válidos, y que hay artículos en el carrito.
  if (
    !z.uuid().safeParse(attemptId).success ||
    !customerId ||
    !z.uuid().safeParse(addressId).success
  ) {
    throw new OrderInputError('Falta una dirección de envío válida.');
  }
  const parsed = cartSchema.safeParse(items);
  if (!parsed.success || parsed.data.length === 0)
    throw new OrderInputError('Revisa tu selección.');

  return withOrderTransaction(async (tx) => {
    // El navegador conserva attemptId al reintentar. Solo su propietario y la misma cesta pueden reutilizarlo.
    const fingerprint = createHash('sha256')
      .update(JSON.stringify([attemptId, customerId, addressId, parsed.data]))
      .digest('hex');
    await lockAttempt(attemptId, tx);
    const previous = await findOrder(attemptId, tx);
    if (previous) {
      if (previous.customerId !== customerId || previous.checkoutKey !== fingerprint)
        throw new OrderInputError('El intento pertenece a otra selección.');
      return previous;
    }

    // Los repositorios consultan el cliente y su dirección en la misma transacción.
    const customer = await getCustomer(customerId, tx);
    if (!customer?.emailVerified) throw new OrderInputError('Confirma tu correo para continuar.');

    const address = await getCustomerAddress(customerId, addressId, tx);
    if (!address || address.country !== 'ES')
      throw new OrderInputError('Dirección de envío no disponible.');

    // Bloqueamos las prendas en orden estable antes de calcular el stock disponible.

    const productIds = parsed.data.map((item) => item.productId);
    await lockProducts(productIds, tx);

    // catalog-repository.ts consulta las prendas publicadas en la base de datos.
    // calculateCart cruza esos datos con el carrito para comprobar precios y stock por talla.
    const products = await findPublishedProducts(tx, productIds);
    let cart;
    try {
      cart = calculateCart(parsed.data, products);
    } catch (error) {
      throw new OrderInputError(error instanceof Error ? error.message : 'Revisa tu selección.');
    }
    // Sumamos las unidades de todas las tallas para calcular el envío.
    const quantity = cart.lines.reduce((sum, line) => sum + line.quantity, 0);
    const shippingCents = shippingForSpain(quantity);

    // Pedido, líneas y reservas se guardan juntos: si falla algo, se revierte todo.
    return createOrder(
      {
        id: attemptId,
        checkoutKey: fingerprint,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        customer: { connect: { id: customerId } },
        email: customer.email,
        shippingName: address.name,
        shippingAddress: {
          address: address.address,
          city: address.city,
          postalCode: address.postalCode,
          country: address.country,
        },
        shippingZone: 'España',
        subtotalCents: cart.total,
        shippingCents,
        totalCents: cart.total + shippingCents,
        items: {
          create: cart.lines.map((line) => ({
            id: randomUUID(),
            product: { connect: { id: line.productId } },
            productName: line.name,
            size: line.size,
            quantity: line.quantity,
            unitPriceCents: line.priceCents,
          })),
        },
        reservations: {
          create: cart.lines.map((line) => ({
            productId: line.productId,
            size: line.size,
            quantity: line.quantity,
          })),
        },
      },
      tx,
    );
  });
}

export async function getOrder(id: string, customerId?: string) {
  if (!z.uuid().safeParse(id).success) return null;
  return customerId ? customerOrder(customerId, id) : findOrder(id);
}
export { customerOrders, listOrders } from '../repository/order-repository';
