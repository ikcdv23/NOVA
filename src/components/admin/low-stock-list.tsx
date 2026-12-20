'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { StoreImage } from '@/components/store-image';
import { restockProduct } from '@/modules/admin/actions/admin-actions';
import { lowStockLimit } from '@/modules/catalog/stock';
import type { Product } from '@/modules/catalog/types';

export function LowStockList({ products }: { products: Product[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  if (!products.length && !message) return <p>No hay tallas con stock escaso.</p>;

  return (
    <>
      {message && (
        <p className={message.error ? 'restock-feedback error' : 'restock-feedback'} role="status">
          {message.text}
        </p>
      )}
      {!products.length && <p>No hay tallas con stock escaso.</p>}
      <ul className="inventory-alert-products">
        {products.map((product) => (
          <li key={product.id}>
            <Link href={`/admin/prendas/${product.id}`} className="low-stock-product">
              {product.images[0] ? (
                <StoreImage
                  src={product.images[0].url}
                  alt=""
                  width={64}
                  height={80}
                  sizes="64px"
                />
              ) : (
                <span className="low-stock-no-image">Sin foto</span>
              )}
              <span>{product.name}</span>
            </Link>
            <ul className="inventory-alert-sizes">
              {product.variants
                .filter((variant) => variant.stock < lowStockLimit)
                .map((variant) => (
                  <li key={variant.size}>
                    <div className="low-stock-size">
                      <span>Talla {variant.size}</span>
                      <strong>
                        {variant.stock === 0
                          ? 'Agotada'
                          : `${variant.stock} ${variant.stock === 1 ? 'unidad' : 'unidades'}`}
                      </strong>
                    </div>
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        const form = event.currentTarget;
                        const quantity = Number(new FormData(form).get('quantity'));
                        setMessage(null);
                        startTransition(async () => {
                          try {
                            const result = await restockProduct(product.id, variant.size, quantity);
                            if (result.error) {
                              setMessage({ text: result.error, error: true });
                              return;
                            }
                            form.reset();
                            setMessage({
                              text: `${product.name}, talla ${variant.size}: ${quantity} ${quantity === 1 ? 'unidad añadida' : 'unidades añadidas'}.`,
                              error: false,
                            });
                            router.refresh();
                          } catch {
                            setMessage({
                              text: 'No se ha podido actualizar el stock. Inténtalo de nuevo.',
                              error: true,
                            });
                          }
                        });
                      }}
                    >
                      <label>
                        <span className="low-stock-input-label">
                          Unidades para {product.name}, talla {variant.size}
                        </span>
                        <input
                          name="quantity"
                          type="number"
                          min="1"
                          max="10000"
                          placeholder="Unidades"
                          required
                        />
                      </label>
                      <Button disabled={pending}>{pending ? 'Guardando…' : 'Añadir'}</Button>
                    </form>
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}
