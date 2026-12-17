import { StoreImage } from '@/components/store-image';
import Link from 'next/link';
import { money } from '@/config/store';
import { lowStockMessage } from '@/modules/catalog/stock';
import { collections, type Product } from '@/modules/catalog/types';
export function ProductCard({ product: p }: { product: Product }) {
  const available = p.variants.filter((v) => v.stock > 0).map((v) => v.size);
  const lowStock = lowStockMessage(p.variants.reduce((total, variant) => total + variant.stock, 0));
  return (
    <article className="product-card" data-reveal>
      <Link href={`/producto/${p.slug}`} className="product-image" aria-label={`Ver ${p.name}`}>
        {p.images[0] ? (
          <StoreImage
            src={p.images[0].url}
            alt={p.images[0].alt}
            width="600"
            height="750"
            loading="lazy"
            sizes="(max-width: 767px) 46vw, (max-width: 1100px) 30vw, 320px"
          />
        ) : (
          <div className="no-photo">Sin fotografía</div>
        )}
        <span className="collection-tag">{collections[p.collection]}</span>
        {available.length === 0 && <span className="stock-tag sold-tag">Agotada</span>}
        {lowStock && <span className="stock-tag low-stock">{lowStock}</span>}
      </Link>
      <div className="product-meta">
        <div>
          <h3>
            <Link href={`/producto/${p.slug}`}>{p.name}</Link>
          </h3>
          <p>
            {p.category}
            {available.length > 0 && ' · ' + available.join(' / ')}
          </p>
        </div>
        <span>{money(p.priceCents)}</span>
      </div>
    </article>
  );
}
