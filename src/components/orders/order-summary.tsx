import { money } from '@/config/store';
import { orderStatusLabels, paymentStatusLabels } from '@/modules/orders/status';
import type { Order, OrderItem } from '@/generated/prisma-client/client';
export function OrderSummary({ order }: { order: Order & { items: OrderItem[] } }) {
  const address = order.shippingAddress as Record<string, string>;
  return (
    <>
      <p className="order-state">{orderStatusLabels[order.status] ?? order.status}</p>
      <p>Pago: {paymentStatusLabels[order.paymentStatus] ?? 'En revisión'}</p>
      <p>Creado el {order.createdAt.toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}</p>
      {order.status === 'PENDING' && order.expiresAt && (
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
                Talla {i.size} · {i.quantity} unidades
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
      <h2>Seguimiento</h2>
      {order.trackingUrl ? (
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
      ) : (
        <p>Aparecerá aquí cuando la tienda envíe el paquete.</p>
      )}
    </>
  );
}
