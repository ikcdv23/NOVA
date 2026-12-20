'use client';
import { Button } from '@/components/ui/button';

import Link from 'next/link';
import { useState } from 'react';
import { StoreImage } from '@/components/store-image';
import { checkoutAttempt, forgetAttempt } from '@/modules/cart/checkout-attempt';
import { shippingForSpain } from '@/modules/cart/logic';
import { money } from '@/config/store';
import { useCart } from '@/modules/cart/provider';
import { saveAddress } from '@/modules/customer/actions/address-actions';
import type { Product } from '@/modules/catalog/types';

type Address = {
  id: string;
  name: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
};
export function PurchaseSummary({
  customerId,
  products,
  addresses: initial,
}: {
  customerId: string;
  products: Product[];
  addresses: Address[];
}) {
  // provider.tsx comparte la selección del navegador; ready indica que ya se ha cargado.
  const { items, ready } = useCart();

  // Las direcciones iniciales llegan desde app/compra/page.tsx, consultadas en el servidor.
  // selected guarda el identificador de la dirección elegida que se envía al servicio de compra.
  const [addresses, setAddresses] = useState(initial);
  const [selected, setSelected] = useState(initial[0]?.id ?? '');
  const [adding, setAdding] = useState(initial.length === 0);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [paying, setPaying] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  // Cruzamos los identificadores del carrito con los productos recibidos de la página.
  const rows = items.map((item) => ({
    item,
    product: products.find((p) => p.id === item.productId),
  }));

  // Detectamos prendas retiradas o cantidades superiores al stock recibido en esta página.
  const unavailable = rows.some(
    ({ item, product }) =>
      !product || (product.variants.find((v) => v.size === item.size)?.stock ?? 0) < item.quantity,
  );

  // Es un importe visual: el servidor deberá calcular el precio definitivo antes del pago.
  const total = rows.reduce(
    (sum, { item, product }) => sum + (product?.priceCents ?? 0) * item.quantity,
    0,
  );
  const shipping = shippingForSpain(items.reduce((sum, item) => sum + item.quantity, 0));

  // El formulario envía la dirección a address-actions.ts y selecciona la que devuelve.
  async function submitLocation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      // FormData recoge los campos del formulario y la acción los valida en el servidor.
      const result = await saveAddress(Object.fromEntries(new FormData(event.currentTarget)));
      if (result.error) setError(result.error);
      else if (result.address) {
        const address = result.address;
        setAddresses((previous) => [address, ...previous]);
        setSelected(address.id);
        setAdding(false);
      }
    } catch {
      setError('No se ha podido guardar la dirección. Inténtalo de nuevo.');
    } finally {
      setPending(false);
    }
  }

  // El botón llama a app/api/checkout/route.ts con la selección del comprador.
  async function handlePay() {
    if (paying) return;
    setPaying(true);
    setPaymentError('');
    try {
      // Reutilizar el intento tras una recarga evita crear otro pedido para la misma selección.
      const attemptId = checkoutAttempt(customerId, selected, items);
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, addressId: selected, attemptId }),
      });
      // La API devuelve la URL del pago o del pedido si el intento ya se cerró.
      const data = await res.json();
      if (!res.ok || !data.url) {
        if ([400, 401, 409].includes(res.status)) forgetAttempt(attemptId);
        setPaymentError(data.error ?? 'No se ha podido iniciar el pago.');
        return;
      }

      // Seguimos la URL elegida por la API. El pago se confirma después en el servidor.
      window.location.assign(data.url);
    } catch {
      setPaymentError('No se ha podido conectar. Reintenta o consulta Mis pedidos.');
    } finally {
      setPaying(false);
    }
  }

  // No mostramos un carrito vacío mientras se recupera la selección del navegador.
  if (!ready)
    return (
      <div className="page-wrap">
        <p>Cargando tu selección…</p>
      </div>
    );
  if (!items.length)
    return (
      <div className="page-wrap">
        <h1>Tu compra</h1>
        <p>Tu selección está vacía.</p>
        <Link href="/catalogo">Ver prendas</Link>
      </div>
    );
  return (
    <div className="page-wrap purchase-page">
      <Link className="back-link" href="/carrito">
        ← Volver al carrito
      </Link>
      <div className="page-intro">
        <h1>Resumen de tu compra</h1>
        <p>Revisa tu selección y elige dónde quieres recibirla.</p>
      </div>
      <div className="purchase-layout">
        <div>
          <section className="purchase-section checkout-form">
            <h2>Dirección de entrega</h2>
            <p>Envío gratis a España a partir de cuatro prendas.</p>
            {addresses.map((address) => (
              <label className="purchase-address" key={address.id}>
                <input
                  type="radio"
                  name="delivery"
                  value={address.id}
                  checked={selected === address.id}
                  onChange={() => setSelected(address.id)}
                />
                <span>
                  <strong>{address.name}</strong>
                  <br />
                  {address.address}
                  <br />
                  {address.postalCode} {address.city}, España
                </span>
              </label>
            ))}
            {!adding && (
              <Button variant="text" type="button" onClick={() => setAdding(true)}>
                + Añadir dirección
              </Button>
            )}
            {adding && (
              <form onSubmit={submitLocation}>
                <fieldset disabled={pending}>
                  <label>
                    Nombre completo
                    <input name="name" autoComplete="name" maxLength={120} required />
                  </label>
                  <label>
                    Dirección
                    <input name="address" autoComplete="street-address" maxLength={200} required />
                  </label>
                  <label>
                    Localidad
                    <input name="city" autoComplete="address-level2" maxLength={100} required />
                  </label>
                  <label>
                    Código postal
                    <input
                      name="postalCode"
                      autoComplete="postal-code"
                      inputMode="numeric"
                      pattern="[0-9]{5}"
                      required
                    />
                  </label>
                  <p>País: España</p>
                  <Button variant="secondary" type="submit">
                    {pending ? 'Guardando…' : 'Guardar dirección'}
                  </Button>
                  {addresses.length > 0 && (
                    <Button type="button" variant="text" onClick={() => setAdding(false)}>
                      Cancelar
                    </Button>
                  )}
                  {error && <p role="alert">{error}</p>}
                </fieldset>
              </form>
            )}
          </section>
          <section className="purchase-section">
            <h2>Tus prendas</h2>
            {rows.map(({ item, product }) => (
              <article className="purchase-item" key={`${item.productId}:${item.size}`}>
                {product?.images[0] && (
                  <StoreImage
                    src={product.images[0].url}
                    alt={product.name}
                    width="100"
                    height="125"
                  />
                )}
                <div>
                  <strong>{product?.name ?? 'Prenda no disponible'}</strong>
                  <p>
                    Talla {item.size} · Cantidad {item.quantity}
                  </p>
                  {product && <p>{money(product.priceCents)} por unidad</p>}
                </div>
                <strong>{product ? money(product.priceCents * item.quantity) : '—'}</strong>
              </article>
            ))}
            {unavailable && (
              <p role="alert">
                Una prenda ya no está disponible en la cantidad seleccionada. Revisa tu carrito.
              </p>
            )}
          </section>
        </div>
        <aside className="cart-summary">
          <h2>Resumen</h2>
          <dl className="order-totals">
            <dt>Prendas</dt>
            <dd>{unavailable ? '—' : money(total)}</dd>
            <dt>Envío</dt>
            <dd>{shipping === 0 ? 'Gratis' : money(shipping)}</dd>
            <dt>
              <strong>Total</strong>
            </dt>
            <dd>
              <strong>{unavailable ? '—' : money(total + shipping)}</strong>
            </dd>
          </dl>
          <Button full onClick={handlePay} disabled={!selected || paying}>
            {paying ? 'Abriendo el pago…' : 'Continuar al pago'}
          </Button>
          {paymentError && <p role="alert">{paymentError}</p>}
        </aside>
      </div>
    </div>
  );
}
