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
  FAILED: 'Rechazado: puedes volver a intentarlo',
  PAID: 'Pagado',
  CANCELED: 'Cancelado',
  EXPIRED: 'Caducado',
  REFUNDED: 'Reembolsado',
};
