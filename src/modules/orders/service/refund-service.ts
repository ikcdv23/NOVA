import 'server-only';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { lockProducts } from './checkout-service';

// Solo registra un reembolso YA realizado y comprobado en la pasarela.
// La action comprueba el permiso de administración antes de entrar aquí.
export async function recordFullRefund(id: string, reference: string) {
  const parsed = z.string().trim().min(3).max(200).safeParse(reference);
  if (!parsed.success) throw new Error('Indica la referencia del reembolso de la pasarela.');
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM orders WHERE id = ${id}::uuid FOR UPDATE`;
    const order = await tx.order.findUniqueOrThrow({ where: { id } });
    if (order.paymentStatus === 'REFUNDED' && order.refundReference === parsed.data) return;
    if (order.paymentStatus !== 'PAID')
      throw new Error('Solo se puede registrar un reembolso de un pago confirmado.');
    await tx.order.update({
      where: { id },
      data: {
        status: 'CANCELED',
        paymentStatus: 'REFUNDED',
        refundReference: parsed.data,
        refundedAt: new Date(),
      },
    });
  });
}

export async function restockReturnedOrder(id: string) {
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM orders WHERE id = ${id}::uuid FOR UPDATE`;
    const order = await tx.order.findUniqueOrThrow({
      where: { id },
      include: { reservations: true },
    });
    if (order.paymentStatus !== 'REFUNDED')
      throw new Error('Registra primero el reembolso verificado.');
    if (order.restockedAt) return;
    await lockProducts(
      tx,
      order.reservations.map((r) => r.productId),
    );
    for (const row of order.reservations.filter((r) => r.status === 'COMMITTED')) {
      const changed = await tx.variant.updateMany({
        where: { productId: row.productId, size: row.size },
        data: { stock: { increment: row.quantity } },
      });
      if (changed.count !== 1)
        throw new Error('Una talla ya no existe. Revisa la devolución antes de reponer.');
    }
    await tx.reservation.updateMany({
      where: { orderId: id, status: 'COMMITTED' },
      data: { status: 'RELEASED' },
    });
    await tx.order.update({ where: { id }, data: { restockedAt: new Date() } });
  });
}
