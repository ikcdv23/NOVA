import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireCustomer } from '@/modules/customer/session';
import { expireReservations } from '@/modules/orders/service/checkout-service';
import { simulationEnabled } from '@/modules/orders/payment';
import { OrderSummary } from '@/components/orders/order-summary';
import { TestPayment } from '@/components/orders/test-payment';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mi pedido', robots: { index: false, follow: false } };
export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const customer = await requireCustomer();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  await expireReservations();
  const order = await prisma.order.findFirst({
    where: { id, customerId: customer.id },
    include: { items: true },
  });
  if (!order) notFound();
  return (
    <div className="page-wrap order-page">
      <Link className="back-link" href="/cuenta">
        ← Mis pedidos
      </Link>
      <h1>Tu pedido</h1>
      <p className="order-id">{order.id}</p>
      <OrderSummary order={order} />
      {simulationEnabled() && order.status === 'PENDING' && <TestPayment id={id} />}
    </div>
  );
}
