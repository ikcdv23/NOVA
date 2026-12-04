import { prisma } from '@/lib/prisma';
import { isDemo } from '@/lib/db';
import { customerAuthConfigured, getCustomerAuth } from '@/modules/customer/auth';
import { headers } from 'next/headers';
import { checkoutAvailable } from '@/modules/orders/payment';
import { getPublicProducts } from '@/modules/catalog/service/catalog-service';
import { CartPage } from '@/components/cart/cart-page';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Tu selección' };
export default async function Cart() {
  const rates = isDemo()
    ? []
    : await prisma.shippingRate.findMany({
        where: { approved: true },
        select: { country: true },
        distinct: ['country'],
      });
  const countryNames = new Intl.DisplayNames(['es'], { type: 'region' });
  const session = customerAuthConfigured()
    ? await getCustomerAuth().api.getSession({ headers: await headers() })
    : null;
  return (
    <div className="page-wrap">
      <div className="page-intro">
        <h1>Tu selección</h1>
        <p>Revisa tus tallas y calcula el importe con envío.</p>
      </div>
      <CartPage
        products={await getPublicProducts()}
        checkoutOptions={{
          countries: rates.map((r) => ({
            code: r.country,
            name: countryNames.of(r.country) ?? r.country,
          })),
          enabled: checkoutAvailable(),
          customerEmail: session?.user.email,
        }}
      />
    </div>
  );
}
