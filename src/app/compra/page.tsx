import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { customerAuthConfigured, getCustomerAuth } from '@/modules/customer/auth';
import { listCustomerAddresses } from '@/modules/customer/repository/customers-repository';
import { getPublicProducts } from '@/modules/catalog/service/catalog-service';
import { PurchaseSummary } from '@/components/cart/purchase-summary';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Resumen de compra', robots: { index: false, follow: false } };

export default async function PurchasePage() {
  // Solo los compradores con una cuenta verificada pueden abrir el resumen.
  if (!customerAuthConfigured())
    return (
      <div className="page-wrap">
        <h1>Tu compra</h1>
        <p>El acceso a cuentas todavía no está disponible.</p>
        <Link href="/carrito">Volver al carrito</Link>
      </div>
    );
  const session = await getCustomerAuth().api.getSession({ headers: await headers() });
  if (!session?.user.emailVerified) redirect('/cuenta/acceso?next=%2Fcompra');
  // La página consulta los productos y las direcciones del cliente en el servidor.
  const [products, addresses] = await Promise.all([
    getPublicProducts(),
    listCustomerAddresses(session.user.id),
  ]);
  // El resumen combina estos datos con el carrito guardado en el navegador.
  return <PurchaseSummary customerId={session.user.id} products={products} addresses={addresses} />;
}
