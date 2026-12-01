import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAdminOrder } from '@/modules/orders/service/order-service';
import { prisma } from '@/lib/prisma';
import { OrderSummary } from '@/components/orders/order-summary';
import { AdminOrderForm } from '@/components/orders/admin-order-form';
export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getAdminOrder(id);
  if (!order) notFound();
  const notifications = await prisma.orderNotification.findMany({ where: { orderId: id } });
  return (
    <section className="order-detail">
      <Link className="back-link" href="/admin/pedidos">
        ← Pedidos
      </Link>
      <h1>Pedido {id.slice(0, 8)}</h1>
      <p className="small">Referencia completa: {id}</p>
      <p>Correo del comprador: {order.email}</p>
      <OrderSummary order={order} />
      <AdminOrderForm
        id={id}
        status={order.status}
        paymentStatus={order.paymentStatus}
        restocked={Boolean(order.restockedAt)}
      />
      <h2>Correos</h2>
      {notifications.length ? (
        <ul>
          {notifications.map((n) => (
            <li key={n.id}>
              {n.kind === 'CONFIRMED' ? 'Confirmación' : 'Seguimiento'}:{' '}
              {n.status === 'SENT'
                ? 'Enviado'
                : n.status === 'FAILED'
                  ? 'Pendiente de reintentar'
                  : 'Pendiente'}{' '}
              ({n.attempts} intentos)
            </li>
          ))}
        </ul>
      ) : (
        <p>Aún no hay correos para este pedido.</p>
      )}
      <p>
        Los reembolsos se realizan en la pasarela. En este panel se registra su referencia y se
        repone stock solo al recibir las prendas.
      </p>
    </section>
  );
}
