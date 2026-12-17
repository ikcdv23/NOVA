import { ButtonLink } from '@/components/ui/button';
import { getPublicProducts } from '@/modules/catalog/service/catalog-service';
import { ProductCard } from '@/components/catalog/product-card';
import { filterProducts } from '@/modules/catalog/filter';
import { sizeValue } from '@/modules/catalog/sizes';
import { genders, type Filters } from '@/modules/catalog/types';
import { CatalogFilters } from '@/components/catalog/catalog-filters';
import { secondHandEnabled } from '@/modules/settings/service';
import { Reveal } from '@/components/reveal';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'La colección' };
export default async function Catalog({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const filters = Object.fromEntries(
    Object.entries(raw).map(([k, v]) => [k, typeof v === 'string' ? v : '']),
  ) as Filters;
  const [all, usedEnabled] = await Promise.all([getPublicProducts(), secondHandEnabled()]);
  const products = filterProducts(all, filters);
  // Cada enlace solicita el catálogo con el filtro nuevo y conserva la categoría.
  const tabs = Object.entries({ '': 'Todo', ...genders }).map(([gender, title]) => {
    const params = new URLSearchParams(filters);
    if (gender) params.set('gender', gender);
    else params.delete('gender');
    return { gender, title, href: params.size ? '/catalogo?' + params : '/catalogo' };
  });
  const sizes = [
    ...new Set(all.flatMap((p) => p.variants.map((v) => sizeValue(p.category, v.size)))),
  ].sort();
  return (
    <div className="page-wrap">
      <div className="page-intro">
        <h1>
          {filters.category === 'Calzado' || filters.category === 'Accesorios'
            ? filters.category
            : 'La colección'}
        </h1>
        <nav className="catalog-categories" aria-label="Filtrar por género">
          {tabs.map(({ gender, title, href }) => (
            <a
              key={gender}
              href={href}
              aria-current={gender === (filters.gender || '') ? 'page' : undefined}
            >
              {title}
            </a>
          ))}
        </nav>
      </div>
      <CatalogFilters
        filters={{ ...filters, size: filters.size && sizeValue('Calzado', filters.size) }}
        sizes={sizes}
        usedEnabled={usedEnabled}
      />
      <div className="results-count" aria-live="polite">
        {products.length} {products.length === 1 ? 'prenda' : 'prendas'}
      </div>
      {products.length ? (
        <div className="catalog-grid">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <h2>No hay coincidencias</h2>
          <p>Prueba con otra talla o amplía el rango de precio.</p>
          <ButtonLink href="/catalogo">Ver todas las prendas ↗</ButtonLink>
        </div>
      )}
      <Reveal key={JSON.stringify(filters)} />
    </div>
  );
}
