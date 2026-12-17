'use client';
import { ButtonLink, Button } from '@/components/ui/button';
import { StoreImage } from '@/components/store-image';
import Link from 'next/link';
import { useCart } from '@/modules/cart/provider';
import { shippingForSpain } from '@/modules/cart/logic';
import { money } from '@/config/store';
import type { Product } from '@/modules/catalog/types';
export function CartPage({ products }: { products: Product[] }) {
  // provider.tsx aporta la selección compartida y las funciones para modificarla.
  const { items, ready, update, remove } = useCart();
  // La página del carrito aporta los productos; el provider solo guarda identificador, talla y cantidad.
  const rows = items.map((item) => {
    const p = products.find((product) => product.id === item.productId);
    const stock = p?.variants.find((variant) => variant.size === item.size)?.stock ?? 0;
    return { item, p, stock };
  });
  const unavailable = rows.some(({ item, stock }) => item.quantity > stock);
  // Este total es informativo: el servidor tendrá que recalcularlo antes de cobrar.
  const total = rows.reduce((sum, { item, p }) => sum + (p?.priceCents ?? 0) * item.quantity, 0);
  const shipping = shippingForSpain(items.reduce((sum, item) => sum + item.quantity, 0));
  if (!ready) return <p role="status">Cargando tu selección…</p>;
  if (!items.length)
    return (
      <div className="empty-state">
        <p>Todavía no hay prendas en tu selección.</p>
        <ButtonLink href="/catalogo">Encontrar mi próxima prenda ↗</ButtonLink>
      </div>
    );
  return (
    <div className="cart-layout">
      <div className="cart-lines">
        {rows.map(({ item, p, stock }) => {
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
                <Button variant="text" onClick={() => remove(item.productId, item.size)}>
                  Quitar
                </Button>
              </div>
              <span className="line-total">{p ? money(p.priceCents * item.quantity) : '—'}</span>
            </article>
          );
        })}
      </div>
      <aside className="cart-summary">
        <h2>Resumen</h2>
        <dl className="order-totals">
          <dt>Artículos</dt>
          <dd>{unavailable ? '—' : money(total)}</dd>
          <dt>Envío a España</dt>
          <dd>{unavailable ? '—' : shipping ? money(shipping) : 'Gratis'}</dd>
        </dl>
        <div className="summary-total">
          <span>Total estimado</span>
          <strong>{unavailable ? '—' : money(total + shipping)}</strong>
        </div>
        {/* La página /compra comprueba la cuenta y prepara el resumen. */}
        {unavailable ? (
          <p role="status">Revisa las unidades disponibles antes de continuar.</p>
        ) : (
          <ButtonLink full href="/compra">
            Continuar con la compra
          </ButtonLink>
        )}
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
