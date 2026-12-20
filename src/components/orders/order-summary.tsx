import { money } from '@/config/store';
import { customerOrderLabel, paymentStatusLabels, shipmentLabel } from '@/modules/orders/status';
import type { Order, OrderItem } from '@/generated/prisma-client/client';
import type { ReactNode } from 'react';

export function OrderSummary({
  order,
  checkingPayment = false,
  children,
}: {
  order: Order & { items: OrderItem[] };
  checkingPayment?: boolean;
  children?: ReactNode;
}) {
  const shipment = shipmentLabel(order);
  const address = order.shippingAddress as Record<string, string>;
  return (
    <>
      <div className="order-overview">
        <div>
          <small>Pago</small>
          <strong>
            {checkingPayment
              ? 'Esperando confirmación de Stripe'
              : (paymentStatusLabels[order.paymentStatus] ?? 'En revisión')}
          </strong>
        </div>
        {!checkingPayment && (
          <div>
            <small>{shipment ? 'Envío' : 'Pedido'}</small>
            <strong>{customerOrderLabel(order)}</strong>
          </div>
        )}
      </div>
      {children}
      <p>Creado el {order.createdAt.toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}</p>
      {order.status === 'PENDING' && order.expiresAt && !checkingPayment && (
        <p>
          Reserva hasta el {order.expiresAt.toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}.
          Un pago rechazado permite reintentarlo dentro de ese plazo.
        </p>
      )}
      {order.refundedAt && (
        <p>Reembolso total registrado el {order.refundedAt.toLocaleDateString('es-ES')}.</p>
      )}
      <h2>Productos</h2>
      <ul className="order-lines">
        {order.items.map((i) => (
          <li key={i.id}>
            <span>
              {i.productName}
              <small>
                Talla {i.size} · {i.quantity} {i.quantity === 1 ? 'unidad' : 'unidades'}
              </small>
            </span>
            <strong>{money(i.quantity * i.unitPriceCents)}</strong>
          </li>
        ))}
      </ul>
      <dl className="order-totals">
        <dt>Productos</dt>
        <dd>{money(order.subtotalCents)}</dd>
        <dt>Envío{order.shippingZone ? ` (${order.shippingZone})` : ''}</dt>
        <dd>{money(order.shippingCents)}</dd>
        <dt>Total</dt>
        <dd>
          <strong>{money(order.totalCents)}</strong>
        </dd>
      </dl>
      <h2>Entrega</h2>
      <address>
        {order.shippingName}
        <br />
        {address.address}
        <br />
        {address.postalCode} {address.city}
        <br />
        {address.country}
      </address>
      {shipment && order.trackingUrl && (
        <section>
          <h2>Seguimiento</h2>
          <p>
            {order.trackingCarrier} · {order.trackingNumber}
            <br />
            <a
              className="text-link"
              href={order.trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Seguir el envío ↗
            </a>
          </p>
        </section>
      )}
    </>
  );
}
