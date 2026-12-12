'use client';
import { StoreImage } from '@/components/store-image';
import Link from 'next/link';
import { useCart } from '@/modules/cart/provider';
import { money } from '@/config/store';
import type { Product } from '@/modules/catalog/types';
export function CartPage({ products }: { products: Product[] }) {
  // provider.tsx aporta la selección compartida y las funciones para modificarla.
  const { items, ready, update, remove } = useCart();
  // La página del carrito aporta los productos; el provider solo guarda identificador, talla y cantidad.
  const rows = items.map((i) => ({ item: i, p: products.find((p) => p.id === i.productId) }));
  // Este total es informativo: el servidor tendrá que recalcularlo antes de cobrar.
  const total = rows.reduce((sum, { item, p }) => sum + (p?.priceCents ?? 0) * item.quantity, 0);
  if (!ready) return <p role="status">Cargando tu selección…</p>;
  if (!items.length)
    return (
      <div className="empty-state">
        <p>Todavía no hay prendas en tu selección.</p>
        <Link className="button" href="/catalogo">
          Encontrar mi próxima prenda ↗
        </Link>
      </div>
    );
  return (
    <div className="cart-layout">
      <div className="cart-lines">
        {rows.map(({ item, p }) => {
          const stock = p?.variants.find((v) => v.size === item.size)?.stock ?? 0;
          return (
            <article className="cart-line" key={`${item.productId}:${item.size}`}>
              {p?.images[0] && (
                <Link href={`/producto/${p.slug}`}>
                  <StoreImage src={p.images[0].url} alt={p.name} width="160" height="200" />
                </Link>
              )}
              <div className="cart-line-info">
                <h2>{p?.name ?? 'Prenda retirada'}</h2>
                <p>
                  Talla {item.size} · {p ? money(p.priceCents) : 'No disponible'}
                </p>
                <div className="quantity">
                  <button
                    aria-label={`Reducir cantidad de ${p?.name}`}
                    disabled={item.quantity <= 1}
                    onClick={() => update(item.productId, item.size, item.quantity - 1)}
                  >
                    −
                  </button>
                  <span aria-live="polite">{item.quantity}</span>
                  <button
                    aria-label={`Aumentar cantidad de ${p?.name}`}
                    disabled={item.quantity >= Math.min(stock, 99)}
                    onClick={() => update(item.productId, item.size, item.quantity + 1)}
                  >
                    +
                  </button>
                </div>
                {item.quantity > stock && (
                  <p className="error-text">
                    {stock ? 'Reduce la cantidad disponible.' : 'Esta talla ya no está disponible.'}
                  </p>
                )}
                <button className="text-button" onClick={() => remove(item.productId, item.size)}>
                  Quitar
                </button>
              </div>
              <span className="line-total">{p ? money(p.priceCents * item.quantity) : '—'}</span>
            </article>
          );
        })}
      </div>
      <aside className="cart-summary">
        <h2>Tu selección, lista.</h2>
        <div className="summary-total">
          <span>Total de prendas</span>
          <strong>{money(total)}</strong>
        </div>
        {/* La página /compra comprueba la cuenta y prepara el resumen. */}
        <Link className="button full" href="/compra">
          Continuar con la compra
        </Link>
        <Link className="text-link" href="/cuenta">
          Mis pedidos →
        </Link>
        <Link className="text-link" href="/catalogo">
          Seguir explorando →
        </Link>
      </aside>
    </div>
  );
}
