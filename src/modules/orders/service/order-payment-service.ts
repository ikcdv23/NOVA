import 'server-only';
import { lockProducts } from '@/modules/catalog/repository/catalog-repository';
import * as orders from '../repository/order-repository';

type PaymentUpdate = {
  orderId: string;
  sessionId: string;
  sessionExpired: boolean;
  paymentCompleted: boolean;
  paymentUnpaid: boolean;
  isPayment: boolean;
  currency: string | null;
  totalCents: number | null;
};

type CloseReason = 'FAILED' | 'CANCELED';

export async function closeOrderWithoutSession(orderId: string, reason: CloseReason) {
  return orders.withOrderTransaction(async (tx) => {
    const order = await orders.lockedOrder(orderId, tx);
    // Volvemos a comprobar la vinculación bajo bloqueo antes de liberar las unidades.
    if (!order || order.stripeSessionId || order.status !== 'PENDING') return false;
    await orders.settleReservations(orderId, 'RELEASED', tx);
    await orders.updatePayment(orderId, 'CANCELED', reason, tx);
    return true;
  });
}

// El webhook y la consulta desde el detalle comparten la misma actualización del pedido.
export async function applyPaymentUpdate(update: PaymentUpdate, reason?: CloseReason) {
  const { orderId, sessionId } = update;
  await orders.withOrderTransaction(async (tx) => {
    const order = await orders.lockedOrder(orderId, tx);
    if (!order) throw new Error('Pedido no encontrado.');
    // Una sesión huérfana que nunca se entregó puede expirar después de cancelar el pedido.
    if (!order.stripeSessionId && update.sessionExpired) return;
    if (order.stripeSessionId !== sessionId) throw new Error('Sesión de pago sin vincular.');
    // Un pago que llega tras liberar las reservas necesita intervención manual.
    if ((order.status === 'EXPIRED' || order.status === 'CANCELED') && update.paymentCompleted) {
      await orders.updatePayment(orderId, 'PAYMENT_REVIEW', 'REVIEW', tx);
      return;
    }
    // Si otro aviso lo confirmó mientras esperábamos el bloqueo, el stock ya se descontó.
    if (order.status !== 'PENDING') return;

    if (
      !update.isPayment ||
      update.currency?.toUpperCase() !== order.currency ||
      update.totalCents !== order.totalCents
    ) {
      // Una discrepancia deja el pedido en revisión y conserva sus reservas.
      await orders.updatePayment(orderId, 'PAYMENT_REVIEW', 'REVIEW', tx);
      return;
    }

    if (update.paymentCompleted) {
      // Cada reserva indica qué variante y cuántas unidades debe descontar el repositorio.
      const active = order.reservations.filter((row) => row.status === 'ACTIVE');
      if (!active.length || active.length !== order.reservations.length)
        throw new Error('Reserva incompleta.');
      await lockProducts(
        active.map((row) => row.productId),
        tx,
      );
      for (const row of active) {
        const updated = await orders.deductStock(row.productId, row.size, row.quantity, tx);
        if (!updated.count) throw new Error('Inventario insuficiente para confirmar la reserva.');
      }

      // Si falla un descuento, la transacción revierte también los anteriores.
      await orders.settleReservations(orderId, 'COMMITTED', tx);
      await orders.updatePayment(orderId, 'PAID', 'PAID', tx);
    } else if (update.paymentUnpaid && (update.sessionExpired || reason === 'FAILED')) {
      await orders.settleReservations(orderId, 'RELEASED', tx);
      await orders.updatePayment(orderId, reason ? 'CANCELED' : 'EXPIRED', reason ?? 'EXPIRED', tx);
    }
  });
}
