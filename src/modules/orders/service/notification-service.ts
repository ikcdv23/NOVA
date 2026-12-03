import 'server-only';
import { prisma } from '@/lib/prisma';
import { sendEmail } from '@/modules/email/service';
import { money } from '@/config/store';

// Pedido y aviso se guardan juntos. El envío del correo ocurre después del commit.
export async function deliverOrderNotifications(orderId: string) {
  const pending = await prisma.orderNotification.findMany({
    where: { orderId, status: { not: 'SENT' } },
  });
  for (const notification of pending) {
    const claimed = await prisma.orderNotification.updateMany({
      where: {
        id: notification.id,
        OR: [
          { status: { in: ['PENDING', 'FAILED'] } },
          { status: 'SENDING', updatedAt: { lt: new Date(Date.now() - 300000) } },
        ],
      },
      data: { status: 'SENDING', attempts: { increment: 1 } },
    });
    if (!claimed.count) continue;
    try {
      const order = await prisma.order.findUniqueOrThrow({
        where: { id: orderId },
        include: { items: true },
      });
      const origin = process.env.BETTER_AUTH_URL;
      if (!origin) throw new Error('URL de la tienda pendiente');
      const tracking = notification.kind === 'TRACKING';
      const subject = tracking
        ? 'Tu pedido de D Bamba está en camino'
        : 'Pedido confirmado en D Bamba';
      const text = [
        subject,
        `Pedido: ${order.id}`,
        ...order.items.map(
          (i) => `${i.productName} · ${i.size} · ${i.quantity} × ${money(i.unitPriceCents)}`,
        ),
        `Envío: ${money(order.shippingCents)}`,
        `Total: ${money(order.totalCents)}`,
        tracking
          ? `Transportista: ${order.trackingCarrier}. Seguimiento: ${order.trackingNumber}`
          : '',
        `Consulta tu pedido: ${new URL(`/cuenta/pedidos/${order.id}`, origin)}`,
      ]
        .filter(Boolean)
        .join('\n');
      await sendEmail(order.email, subject, text, `order-${notification.id}`);
      await prisma.orderNotification.update({
        where: { id: notification.id },
        data: { status: 'SENT' },
      });
    } catch {
      await prisma.orderNotification.update({
        where: { id: notification.id },
        data: { status: 'FAILED' },
      });
    }
  }
}
