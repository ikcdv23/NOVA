import { sizeValue } from './sizes';
import type { Filters, Product } from './types';
export function filterProducts(products: Product[], f: Filters) {
  const q = (f.q ?? '').trim().toLocaleLowerCase('es');
  const min = f.min?.trim() ? Number(f.min.replace(',', '.')) : undefined;
  const max = f.max?.trim() ? Number(f.max.replace(',', '.')) : undefined;
  function matchesVariant(product: Product) {
    if (!f.size && f.available !== 'true') return true;
    const requested = sizeValue(product.category, f.size ?? '');
    return product.variants.some(
      (variant) =>
        (!requested || sizeValue(product.category, variant.size) === requested) &&
        (f.available !== 'true' || variant.stock > 0),
    );
  }
  const result = products.filter(
    (p) =>
      p.published &&
      (!f.gender || p.gender === f.gender || (f.gender !== 'MIX' && p.gender === 'MIX')) &&
      (!q || p.name.toLocaleLowerCase('es').includes(q)) &&
      (!f.collection || p.collection === f.collection) &&
      (!f.category || p.category === f.category) &&
      matchesVariant(p) &&
      (min === undefined || !Number.isFinite(min) || p.priceCents >= Math.round(min * 100)) &&
      (max === undefined || !Number.isFinite(max) || p.priceCents <= Math.round(max * 100)) &&
      (!f.condition || p.condition === f.condition),
  );
  if (f.sort === 'price-asc') result.sort((a, b) => a.priceCents - b.priceCents);
  if (f.sort === 'price-desc') result.sort((a, b) => b.priceCents - a.priceCents);
  return result;
}
