'use client';
import { Button } from '@/components/ui/button';
import { StoreImage } from '@/components/store-image';
import { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/modules/cart/provider';
import { money } from '@/config/store';
import { lowStockMessage } from '@/modules/catalog/stock';
import { collections, type Product } from '@/modules/catalog/types';
export function ProductDetail({ product: p }: { product: Product }) {
  // La página del producto entrega sus fotos, tallas y existencias en la propiedad product.
  const [photo, setPhoto] = useState(0),
    [size, setSize] = useState(
      p.variants.find((v) => v.stock > 0)?.size ?? p.variants[0]?.size ?? '',
    );
  // provider.tsx ofrece add para guardar la talla elegida en el carrito del navegador.
  // ready evita modificar el carrito antes de recuperar una selección guardada.
  const { add, ready } = useCart();
  const variant = p.variants.find((v) => v.size === size),
    image = p.images[photo];
  const stock = variant?.stock ?? 0;
  const lowStock = lowStockMessage(stock);
  return (
    <div className="product-detail">
      <div className="gallery">
        <div className="gallery-main">
          {image ? (
            <StoreImage
              src={image.url}
              alt={image.alt}
              width="900"
              height="1125"
              fetchPriority="high"
            />
          ) : (
            <div className="no-photo">Sin fotografía</div>
          )}
        </div>
        {p.images.length > 1 && (
          <div className="thumbnails">
            {p.images.map((i, n) => (
              <button
                key={i.id}
                aria-label={`Ver foto ${n + 1}`}
                aria-pressed={n === photo}
                onClick={() => setPhoto(n)}
              >
                <StoreImage src={i.url} alt={i.alt} width="100" height="125" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="product-info">
        <Link className="back-link" href="/catalogo">
          ← Volver a la colección
        </Link>
        <h1>{p.name}</h1>
        <div className="detail-price">
          <span>{money(p.priceCents)}</span>
          <span className="label">{collections[p.collection]}</span>
        </div>
        <p className="description">{p.description}</p>
        <fieldset className="sizes">
          <legend>{p.category === 'Calzado' ? 'Talla europea' : 'Talla'}</legend>
          {p.variants.map((v) => (
            <button
              key={v.size.replace('.', ',')}
              disabled={!v.stock}
              aria-pressed={size === v.size}
              onClick={() => setSize(v.size)}
              className={size === v.size ? 'selected' : ''}
            >
              {v.size}
              {v.stock === 0 ? ' · Agotada' : ''}
            </button>
          ))}
        </fieldset>
        <p className="stock" role="status">
          {lowStock ? (
            <strong className="low-stock">{lowStock} en esta talla</strong>
          ) : stock > 0 ? (
            `${stock} unidades disponibles en esta talla`
          ) : (
            'Sin unidades disponibles en esta talla'
          )}
        </p>
        {/* Enviamos identificador, talla y stock al carrito; todavía no se crea un pedido. */}
        <Button
          full
          disabled={!ready || !variant?.stock}
          onClick={() => variant && add(p.id, size, variant.stock)}
        >
          {variant?.stock ? 'Añadir a mi selección' : 'Agotada'} <span aria-hidden="true">↗</span>
        </Button>
        <Link className="text-link" href="/carrito">
          Ver mi selección →
        </Link>
        <p className="small muted">
          Añadir al carrito no reserva el producto. La disponibilidad se comprueba al crear el
          pedido.
        </p>
        <dl className="specs">
          <div>
            <dt>Categoría</dt>
            <dd>{p.category}</dd>
          </div>
          <div>
            <dt>Estado</dt>
            <dd>{p.condition}</dd>
          </div>
          <div>
            <dt>Medidas</dt>
            <dd className="measurements">{p.measurements}</dd>
          </div>
          <div>
            <dt>Unidades totales</dt>
            <dd>{p.variants.reduce((s, v) => s + v.stock, 0)}</dd>
          </div>
        </dl>
        <p className="small">
          {p.category === 'Calzado'
            ? 'Compara la longitud interior con la de un zapato que te quede bien.'
            : p.category === 'Accesorios'
              ? 'Consulta las dimensiones del accesorio antes de elegir.'
              : 'Compara las medidas con una prenda tuya extendida sobre una superficie plana.'}
        </p>
      </div>
    </div>
  );
}
