import 'server-only';
import type { Prisma } from '@/generated/prisma-client/client';
import type { OrderStatus } from '@/generated/prisma-client/enums';
import { prisma } from '@/lib/prisma';

// La transacción agrupa las consultas de la compra y revierte los cambios si algo falla.
export function withOrderTransaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>) {
  return prisma.$transaction(work);
}

// El catálogo y la cuenta deben ver la caducidad del pedido y la liberación de sus tallas juntas.
export function expireReservations() {
  return withOrderTransaction(async (tx) => {
    const expiredOrders = await tx.order.updateManyAndReturn({
      where: {
        stripeSessionId: null, // Una sesión entregada solo se libera al verificar su estado en Stripe.
        status: 'PENDING',
        paymentStatus: { in: ['PENDING', 'FAILED'] },
        expiresAt: { lte: new Date() },
      },
      data: { status: 'EXPIRED', paymentStatus: 'EXPIRED' },
      select: { id: true },
    });
    if (!expiredOrders.length) return;

    await tx.reservation.updateMany({
      where: { orderId: { in: expiredOrders.map((order) => order.id) }, status: 'ACTIVE' },
      data: { status: 'RELEASED' },
    });
  });
}

// El servicio debe calcular y validar los importes antes de llamar al repositorio.
export function createOrder(data: Prisma.OrderCreateInput, tx?: Prisma.TransactionClient) {
  const client = tx ?? prisma;

  return client.order.create({
    // El servicio entrega el pedido con sus líneas ya validadas y valoradas.
    data,
    include: { items: { orderBy: { id: 'asc' } } },
  });
}

export function findOrder(id: string, tx?: Prisma.TransactionClient) {
  const client = tx ?? prisma;
  return client.order.findUnique({ where: { id }, include: { items: { orderBy: { id: 'asc' } } } });
}

// Lista resumida para el panel; no incluye dirección ni correo del comprador.
export function listOrders(page = 1, status?: OrderStatus) {
  return prisma.order.findMany({
    where: { status },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: (page - 1) * 50,
    take: 51,
    select: {
      id: true,
      createdAt: true,
      status: true,
      paymentStatus: true,
      totalCents: true,
      currency: true,
    },
  });
}

// También serializa dos peticiones para un pedido que aún no tiene fila.
export async function lockAttempt(id: string, tx: Prisma.TransactionClient) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${id}, 0))`;
}

export async function lockedOrder(id: string, tx: Prisma.TransactionClient) {
  await tx.$queryRaw`SELECT id FROM orders WHERE id = ${id}::uuid FOR UPDATE`;
  return tx.order.findUnique({ where: { id }, include: { reservations: true } });
}

export function linkSession(id: string, sessionId: string) {
  return prisma.order.updateMany({
    where: {
      id,
      status: 'PENDING',
      OR: [{ stripeSessionId: null }, { stripeSessionId: sessionId }],
    },
    data: { stripeSessionId: sessionId },
  });
}

export function updatePayment(
  id: string,
  status: OrderStatus,
  paymentStatus: string,
  tx: Prisma.TransactionClient,
) {
  return tx.order.update({ where: { id }, data: { status, paymentStatus } });
}

export function settleReservations(
  orderId: string,
  status: 'COMMITTED' | 'RELEASED',
  tx: Prisma.TransactionClient,
) {
  return tx.reservation.updateMany({ where: { orderId, status: 'ACTIVE' }, data: { status } });
}

export function deductStock(
  productId: string,
  size: string,
  quantity: number,
  tx: Prisma.TransactionClient,
) {
  return tx.variant.updateMany({
    where: { productId, size, stock: { gte: quantity } },
    data: { stock: { decrement: quantity } },
  });
}

export function customerOrder(customerId: string, id: string) {
  return prisma.order.findFirst({
    where: { customerId, id },
    include: { items: { orderBy: { id: 'asc' } } },
  });
}

export function customerOrders(customerId: string) {
  return prisma.order.findMany({
    where: { customerId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      createdAt: true,
      status: true,
      paymentStatus: true,
      totalCents: true,
      currency: true,
    },
  });
}
