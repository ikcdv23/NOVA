import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getCustomerAuth, customerAuthConfigured } from '@/modules/customer/auth';
import { prisma } from '@/lib/prisma';
import { CustomerLogout } from '@/components/auth/customer-logout';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mis pedidos', robots: { index: false, follow: false } };
export default async function Account() {
  if (!customerAuthConfigured())
    return (
      <main className="page-wrap">
        <p>El acceso a cuentas todavía no está disponible.</p>
      </main>
    );
  const session = await getCustomerAuth().api.getSession({ headers: await headers() });
  if (!session) redirect('/cuenta/acceso');
  const orders = await prisma.order.findMany({
    where: { customerId: session.user.id },
    orderBy: { createdAt: 'desc' },
    select: { id: true, createdAt: true, status: true, totalCents: true, currency: true },
  });
  return (
    <main className="page-wrap">
      <h1>Mis pedidos</h1>
      <p>{session.user.email}</p>
      <CustomerLogout />
      {orders.length === 0 ? (
        <p>
          Todavía no tienes pedidos. <Link href="/catalogo">Ver prendas</Link>
        </p>
      ) : (
        <ul>
          {orders.map((order) => (
            <li key={order.id}>
              {order.createdAt.toLocaleDateString('es-ES')} · {order.status} ·{' '}
              {(order.totalCents / 100).toFixed(2)} {order.currency}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
