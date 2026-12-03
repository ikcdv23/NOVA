'use server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { requireAdmin } from '@/modules/auth/session';
import { prisma } from '@/lib/prisma';
import { deliverOrderNotifications } from '../service/notification-service';
import { recordFullRefund, restockReturnedOrder } from '../service/refund-service';
const trackingSchema = z.object({
  carrier: z.string().trim().min(1).max(100),
  number: z.string().trim().min(1).max(100),
  url: z
    .url()
    .max(2048)
    .refine((value) => new URL(value).protocol === 'https:'),
});
export async function manageOrder(
  id: string,
  _state: { error?: string; success?: string },
  form: FormData,
): Promise<{ error?: string; success?: string }> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return { error: 'Pedido no válido.' };
  const operation = form.get('operation');
  try {
    if (operation === 'refund') {
      if (form.get('confirmed') !== 'on')
        throw new Error('Confirma que el reembolso ya está realizado.');
      await recordFullRefund(id, String(form.get('reference') ?? ''));
    } else if (operation === 'restock') {
      if (form.get('received') !== 'on')
        throw new Error('Confirma que has recibido y revisado las prendas.');
      await restockReturnedOrder(id);
    } else
      await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM orders WHERE id = ${id}::uuid FOR UPDATE`;
        const order = await tx.order.findUniqueOrThrow({ where: { id } });
        if (operation === 'prepare' && order.status === 'PAID' && order.paymentStatus === 'PAID') {
          await tx.order.update({ where: { id }, data: { status: 'PREPARING' } });
        } else if (
          operation === 'ship' &&
          order.status === 'PREPARING' &&
          order.paymentStatus === 'PAID'
        ) {
          const tracking = trackingSchema.safeParse({
            carrier: form.get('carrier'),
            number: form.get('number'),
            url: form.get('url'),
          });
          if (!tracking.success)
            throw new Error(
              'Indica transportista, número y un enlace de seguimiento HTTPS válido.',
            );
          await tx.order.update({
            where: { id },
            data: {
              status: 'SHIPPED',
              trackingCarrier: tracking.data.carrier,
              trackingNumber: tracking.data.number,
              trackingUrl: tracking.data.url,
              shippedAt: new Date(),
              ...(form.get('emailTracking') === 'on'
                ? { notifications: { create: { kind: 'TRACKING' } } }
                : {}),
            },
          });
        } else if (operation === 'complete' && order.status === 'SHIPPED') {
          await tx.order.update({ where: { id }, data: { status: 'COMPLETE' } });
        } else if (operation === 'cancel' && order.status === 'PENDING') {
          await tx.reservation.updateMany({
            where: { orderId: id, status: 'ACTIVE' },
            data: { status: 'RELEASED' },
          });
          await tx.order.update({
            where: { id },
            data: { status: 'CANCELED', paymentStatus: 'CANCELED' },
          });
        } else if (operation !== 'retryEmail')
          throw new Error('El pedido ha cambiado. Recarga antes de continuar.');
      });
    after(() => deliverOrderNotifications(id));
    revalidatePath('/', 'layout');
    return { success: 'Pedido actualizado.' };
  } catch (error) {
    return {
      error:
        error instanceof Error && !('code' in error)
          ? error.message
          : 'No se ha podido actualizar el pedido.',
    };
  }
}
