import { ButtonLink } from '@/components/ui/button';
import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getCustomerAuth, customerAuthConfigured } from '@/modules/customer/auth';
import { money } from '@/config/store';
import { customerOrderLabel } from '@/modules/orders/status';
import { expireReservations, customerOrders } from '@/modules/orders/service/order-service';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mis pedidos', robots: { index: false, follow: false } };
export default async function Account() {
  if (!customerAuthConfigured())
    return (
      <div className="page-wrap account-page">
        <p>El acceso a cuentas todavía no está disponible.</p>
      </div>
    );
  const session = await getCustomerAuth().api.getSession({ headers: await headers() });
  if (!session) redirect('/cuenta/acceso');
  await expireReservations();
  const orders = await customerOrders(session.user.id);
  return (
    <div className="page-wrap account-page">
      <div className="account-heading">
        <div>
          <h1>Mis pedidos</h1>
          <p>{session.user.email}</p>
        </div>
      </div>
      {orders.length === 0 ? (
        <div className="empty-state">
          <h2>Todavía no tienes pedidos.</h2>
          <ButtonLink href="/catalogo">Explorar la colección</ButtonLink>
        </div>
      ) : (
        <ul className="order-list">
          {orders.map((order) => (
            <li key={order.id}>
              <Link href={`/cuenta/pedidos/${order.id}`}>
                <span>
                  <strong>Pedido {order.id.slice(0, 8)}</strong>
                  <small>
                    {order.createdAt.toLocaleDateString('es-ES', {
                      dateStyle: 'long',
                      timeZone: 'Europe/Madrid',
                    })}
                  </small>
                </span>
                <span className="order-badge">{customerOrderLabel(order)}</span>
                <strong>{money(order.totalCents)}</strong>
                <span className="text-link">Ver pedido →</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
