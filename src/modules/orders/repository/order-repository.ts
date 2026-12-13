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
    include: { items: true },
  });
}

export function findOrder(id: string, tx?: Prisma.TransactionClient) {
  const client = tx ?? prisma;
  return client.order.findUnique({ where: { id }, include: { items: true } });
}

// Lista resumida para el panel; no incluye dirección ni correo del comprador.
export function listOrders() {
  return prisma.order.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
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

export function changeStatus(id: string, status: OrderStatus, tx?: Prisma.TransactionClient) {
  const client = tx ?? prisma;
  return client.order.update({
    where: { id },
    data: { status },
  });
}
