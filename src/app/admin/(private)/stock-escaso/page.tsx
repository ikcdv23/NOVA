import Link from 'next/link';
import { LowStockList } from '@/components/admin/low-stock-list';
import { getAdminProducts } from '@/modules/catalog/service/catalog-service';
import { lowStockLimit } from '@/modules/catalog/stock';

export default async function LowStockPage() {
  const products = (await getAdminProducts()).filter((product) =>
    product.variants.some((variant) => variant.stock < lowStockLimit),
  );

  return (
    <main className="low-stock-page">
      <Link href="/admin" className="text-link">
        ← Volver al inventario
      </Link>
      <div className="admin-heading">
        <div>
          <h1>Stock escaso</h1>
          <p>Tallas con menos de {lowStockLimit} unidades en almacén.</p>
        </div>
      </div>
      <LowStockList products={products} />
    </main>
  );
}
