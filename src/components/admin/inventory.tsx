'use client';
import { ButtonLink, Button } from '@/components/ui/button';
import { StoreImage } from '@/components/store-image';
import Link from 'next/link';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { money } from '@/config/store';
import { collections, type Product } from '@/modules/catalog/types';
import {
  deleteProduct,
  setVisibility,
  restockProduct,
} from '@/modules/admin/actions/admin-actions';
import { lowStockLimit } from '@/modules/catalog/stock';
import { runCleanup } from '@/modules/media/actions/media-actions';
export function Inventory({ products }: { products: Product[] }) {
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState('all'),
    [message, setMessage] = useState(''),
    [pending, start] = useTransition(),
    [deleteId, setDeleteId] = useState<string | null>(null);
  const [restockMessage, setRestockMessage] = useState<{
    id: string;
    text: string;
    error: boolean;
  } | null>(null);
  const router = useRouter();
  const rows = products.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) &&
      (filter === 'all' || (filter === 'published' ? p.published : !p.published)),
  );
  const lowProducts = products.filter((p) => p.variants.some((v) => v.stock < lowStockLimit));
  function run(work: () => Promise<{ error?: string; success?: string }>) {
    start(async () => {
      try {
        const result = await work();
        setMessage(result.error ?? result.success ?? '');
        setDeleteId(null);
        router.refresh();
      } catch {
        setMessage('No se ha podido completar la acción. Vuelve a iniciar sesión si ha caducado.');
      }
    });
  }
  return (
    <>
      <div className="admin-heading">
        <div>
          <h1>El inventario</h1>
          <p>
            {products.length} prendas ·{' '}
            {products.reduce((s, p) => s + p.variants.reduce((t, v) => t + v.stock, 0), 0)} unidades
          </p>
        </div>
        <ButtonLink href="/admin/prendas/nueva">Añadir prenda +</ButtonLink>
      </div>
      <div className="inventory-alert-link">
        <ButtonLink href="/admin/stock-escaso" variant="secondary">
          Ver stock escaso ({lowProducts.length})
        </ButtonLink>
      </div>
      <div className="inventory-filters">
        <label>
          Buscar en el inventario
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nombre de la prenda"
            type="search"
          />
        </label>
        <label>
          Visibilidad
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">Todas ({products.length})</option>
            <option value="published">
              Publicadas ({products.filter((p) => p.published).length})
            </option>
            <option value="draft">Ocultas ({products.filter((p) => !p.published).length})</option>
          </select>
        </label>
      </div>
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      <div className="table-scroll">
        <table className="inventory-table">
          <thead>
            <tr>
              <th>Prenda</th>
              <th>Colección</th>
              <th>Precio</th>
              <th>Tallas / stock</th>
              <th>Visibilidad</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} id={`product-${p.id}`}>
                <td>
                  <Link className="inventory-name" href={`/admin/prendas/${p.id}`}>
                    {p.images[0] && (
                      <StoreImage src={p.images[0].url} alt="" width="48" height="60" />
                    )}
                    <span>
                      {p.name}
                      <small>{p.category}</small>
                    </span>
                  </Link>
                </td>
                <td>{collections[p.collection]}</td>
                <td className="numeric">{money(p.priceCents)}</td>
                <td>
                  <strong className="inventory-stock-total">
                    {p.variants.reduce((total, variant) => total + variant.stock, 0)} unidades
                  </strong>
                  <div className="inventory-sizes" aria-label="Stock por talla">
                    {p.variants.map((v) => (
                      <span
                        key={v.size}
                        className={`inventory-size${v.stock < lowStockLimit ? ' inventory-low' : ''}`}
                      >
                        <strong>Talla {v.size}</strong>
                        <span>
                          {v.stock === 0
                            ? 'Agotada'
                            : `${v.stock} ${v.stock === 1 ? 'unidad' : 'unidades'}`}
                        </span>
                      </span>
                    ))}
                  </div>
                  {p.variants.length > 0 && (
                    <details className="restock-form">
                      <summary>+ Añadir stock</summary>
                      <form
                        onSubmit={(event) => {
                          event.preventDefault();
                          const form = event.currentTarget;
                          const data = new FormData(form);
                          const size = String(data.get('size'));
                          const quantity = Number(data.get('quantity'));
                          setRestockMessage(null);
                          start(async () => {
                            try {
                              const result = await restockProduct(p.id, size, quantity);
                              if (result.error) {
                                setRestockMessage({ id: p.id, text: result.error, error: true });
                                return;
                              }
                              setRestockMessage({
                                id: p.id,
                                text: `Añadidas ${quantity} ${quantity === 1 ? 'unidad' : 'unidades'} a la talla ${size}.`,
                                error: false,
                              });
                              form.reset();
                              router.refresh();
                            } catch {
                              setRestockMessage({
                                id: p.id,
                                text: 'No se ha podido actualizar el stock. Inténtalo de nuevo.',
                                error: true,
                              });
                            }
                          });
                        }}
                      >
                        <p>Selecciona la talla e indica las unidades que llegan.</p>
                        <label>
                          Talla
                          <select name="size" defaultValue="" required>
                            <option value="" disabled>
                              Elegir talla
                            </option>
                            {p.variants.map((v) => (
                              <option key={v.size} value={v.size}>
                                {v.size} — {v.stock} disponibles en almacén
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Unidades que llegan
                          <input
                            name="quantity"
                            type="number"
                            min="1"
                            max="10000"
                            placeholder="Ej. 5"
                            required
                          />
                        </label>
                        <Button disabled={pending}>
                          {pending ? 'Guardando…' : 'Añadir unidades'}
                        </Button>
                      </form>
                      {restockMessage?.id === p.id && (
                        <p
                          className={
                            restockMessage.error ? 'restock-feedback error' : 'restock-feedback'
                          }
                          role="status"
                        >
                          {restockMessage.text}
                        </p>
                      )}
                    </details>
                  )}
                </td>
                <td>{p.published ? 'Publicada' : 'Oculta'}</td>
                <td>
                  <div className="row-actions">
                    <Link href={`/admin/prendas/${p.id}`}>Editar</Link>
                    <button
                      disabled={pending}
                      onClick={() => run(() => setVisibility(p.id, !p.published))}
                    >
                      {p.published ? 'Ocultar' : 'Publicar'}
                    </button>
                    <button disabled={pending} onClick={() => setDeleteId(p.id)}>
                      Eliminar
                    </button>
                  </div>
                  {deleteId === p.id && (
                    <div className="delete-confirm" role="alert">
                      <p>¿Eliminar «{p.name}» y sus fotos? No se puede deshacer.</p>
                      <button disabled={pending} onClick={() => run(() => deleteProduct(p.id))}>
                        Sí, eliminar
                      </button>
                      <button onClick={() => setDeleteId(null)}>Cancelar</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!rows.length && (
        <div className="empty-state">
          <p>No hay prendas que mostrar.</p>
          <Link href="/admin/prendas/nueva">Crear una prenda →</Link>
        </div>
      )}
      <div className="admin-maintenance">
        <p>
          Al borrar fotos o prendas, los archivos se retiran del catálogo al instante. Completa aquí
          su eliminación del bucket.
        </p>
        <Button variant="text" disabled={pending} onClick={() => run(runCleanup)}>
          Limpiar archivos pendientes
        </Button>
      </div>
    </>
  );
}
