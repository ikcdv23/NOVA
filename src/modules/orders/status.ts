import type { Order } from '@/generated/prisma-client/client';

// Hasta recibir datos del transportista, el pago confirmado inicia la preparación.
export function shipmentLabel(order: Pick<Order, 'status' | 'paymentStatus'>) {
  if (order.paymentStatus !== 'PAID') return null;
  switch (order.status) {
    case 'PAID':
    case 'PREPARING':
      return 'En preparación';
    case 'SHIPPED':
      return 'Enviado';
    case 'COMPLETE':
      return 'Completado';
    default:
      return null;
  }
}

export function customerOrderLabel(order: Pick<Order, 'status' | 'paymentStatus'>) {
  if (order.paymentStatus === 'REFUNDED') return 'Reembolsado';
  return shipmentLabel(order) ?? orderStatusLabels[order.status];
}

export const orderStatusLabels: Record<string, string> = {
  PENDING: 'Pendiente de pago',
  PAID: 'Pagado',
  PREPARING: 'En preparación',
  SHIPPED: 'Enviado',
  COMPLETE: 'Completado',
  CANCELED: 'Cancelado',
  EXPIRED: 'Reserva caducada',
  PAYMENT_REVIEW: 'Pago en revisión',
};
export const paymentStatusLabels: Record<string, string> = {
  PENDING: 'Pendiente',
  FAILED: 'Fallido',
  REVIEW: 'En revisión',
  PAID: 'Pagado',
  CANCELED: 'Cancelado',
  EXPIRED: 'Caducado',
  REFUNDED: 'Reembolsado',
};
