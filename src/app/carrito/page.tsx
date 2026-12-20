import { getPublicProducts } from '@/modules/catalog/service/catalog-service';
import { CartPage } from '@/components/cart/cart-page';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Tu selección' };

export default async function Cart() {
  // El servicio consulta las prendas publicadas en el servidor.
  // CartPage las cruza con la selección que conserva el navegador.
  return (
    <div className="page-wrap">
      <div className="page-intro">
        <h1>Tu selección</h1>
        <p>Revisa tus tallas antes de continuar con la compra.</p>
      </div>
      <CartPage products={await getPublicProducts()} />
    </div>
  );
}
