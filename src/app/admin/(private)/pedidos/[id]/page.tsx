import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/modules/auth/session';
import { getOrder } from '@/modules/orders/service/order-service';
import { OrderSummary } from '@/components/orders/order-summary';
import { OrderPaymentForm } from '@/components/orders/order-payment-form';

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const order = await getOrder((await params).id);
  if (!order) notFound();
  return (
    <section className="order-detail">
      <Link className="back-link" href="/admin/pedidos">
        ← Pedidos
      </Link>
      <h1>Pedido {order.id.slice(0, 8)}</h1>
      <p>Correo del comprador: {order.email}</p>
      <OrderSummary order={order} />
      {order.status === 'PENDING' && <OrderPaymentForm id={order.id} />}
    </section>
  );
}
