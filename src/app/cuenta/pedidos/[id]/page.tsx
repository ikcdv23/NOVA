import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { OrderPaymentForm } from '@/components/orders/admin-order-form';
import { requireCustomer } from '@/modules/customer/session';
import { expireReservations, getOrder } from '@/modules/orders/service/order-service';
import { OrderSummary } from '@/components/orders/order-summary';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mi pedido', robots: { index: false, follow: false } };
export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const customer = await requireCustomer();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  await expireReservations();
  const order = await getOrder(id, customer.id);
  if (!order) notFound();
  return (
    <div className="page-wrap order-page">
      <Link className="back-link" href="/cuenta">
        ← Mis pedidos
      </Link>
      <h1>Tu pedido</h1>
      <p className="order-id">{order.id}</p>
      <OrderSummary order={order} />
      {order.status === 'PENDING' && <OrderPaymentForm id={id} customer />}
    </div>
  );
}
