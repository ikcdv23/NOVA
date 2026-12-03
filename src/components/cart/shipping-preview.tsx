'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/modules/cart/provider';
import { previewOrder } from '@/modules/orders/actions/quote-actions';
import { checkout } from '@/modules/orders/actions/checkout-actions';
import { money } from '@/config/store';
type Result = Awaited<ReturnType<typeof previewOrder>>;
export type CheckoutOptions = {
  countries: { code: string; name: string }[];
  enabled: boolean;
  customerEmail?: string;
};
export function ShippingPreview({ countries, enabled, customerEmail }: CheckoutOptions) {
  const { items } = useCart();
  const router = useRouter();
  const [result, setResult] = useState<Result | null>(null);
  const [quotedItems, setQuotedItems] = useState('');
  const [details, setDetails] = useState<Record<string, FormDataEntryValue>>({});
  const [key, setKey] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setResult(null);
    setError('');
    const input = Object.fromEntries(new FormData(event.currentTarget));
    setDetails(input);
    setQuotedItems(JSON.stringify(items));
    try {
      setResult(await previewOrder(input, items));
    } catch {
      setError('No se ha podido calcular el envío.');
    } finally {
      setPending(false);
    }
  }
  const currentResult = quotedItems === JSON.stringify(items) ? result : null;
  const errors =
    currentResult && 'fieldErrors' in currentResult ? currentResult.fieldErrors : undefined;
  const quote = currentResult && 'quote' in currentResult ? currentResult.quote : undefined;
  async function reserve() {
    if (!quote) return;
    setPending(true);
    setError('');
    const requestKey = key || crypto.randomUUID();
    setKey(requestKey);
    try {
      const created = await checkout(details, items, requestKey, quote.totalCents);
      if (created.orderId) {
        router.push(`/cuenta/pedidos/${created.orderId}`);
        router.refresh();
      } else setError(created.error ?? 'No se ha podido crear el pedido.');
    } catch {
      setError('No se ha podido conectar. Puedes volver a intentarlo.');
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="checkout-form">
      <h2>Envío y total</h2>
      {!enabled && (
        <p role="status">
          Los pagos online todavía no están disponibles. Puedes consultar el importe del envío.
        </p>
      )}
      {countries.length === 0 ? (
        <p>Todavía no hay destinos de envío disponibles. Contacta con la tienda.</p>
      ) : (
        <form onSubmit={submit} onChange={() => setResult(null)}>
          <fieldset disabled={pending}>
            <legend>Datos de entrega</legend>
            {(
              [
                ['email', 'Correo electrónico', 'email', 'email'],
                ['name', 'Nombre completo', 'text', 'name'],
                ['address', 'Dirección', 'text', 'street-address'],
                ['city', 'Localidad', 'text', 'address-level2'],
                ['postalCode', 'Código postal', 'text', 'postal-code'],
              ] as const
            ).map(([name, label, type, autocomplete]) => (
              <label key={name}>
                {label}
                <input
                  name={name}
                  type={type}
                  required
                  maxLength={name === 'email' ? 254 : 200}
                  autoComplete={autocomplete}
                  defaultValue={name === 'email' ? customerEmail : undefined}
                  readOnly={name === 'email' && Boolean(customerEmail)}
                  aria-invalid={Boolean(errors?.[name]?.length)}
                />
                {errors?.[name]?.map((e) => (
                  <span className="field-error" role="alert" key={e}>
                    {e}
                  </span>
                ))}
              </label>
            ))}
            <label htmlFor="checkout-country">País</label>
            <select id="checkout-country" name="country" required defaultValue="">
              <option value="" disabled>
                Selecciona un destino
              </option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors?.country?.map((e) => (
              <span role="alert" key={e}>
                {e}
              </span>
            ))}
            <button className="secondary-button full" disabled={pending || !items.length}>
              {pending ? 'Un momento…' : 'Calcular envío y total'}
            </button>
          </fieldset>
        </form>
      )}
      {currentResult && 'error' in currentResult && currentResult.error && (
        <p role="alert">{currentResult.error}</p>
      )}
      {quote && (
        <>
          <dl className="order-totals">
            <dt>Productos</dt>
            <dd>{money(quote.subtotalCents)}</dd>
            <dt>Envío ({quote.zone})</dt>
            <dd>{money(quote.shippingCents)}</dd>
            <dt>Total</dt>
            <dd>
              <strong>{money(quote.totalCents)}</strong>
            </dd>
          </dl>
          {enabled &&
            (customerEmail ? (
              <>
                <p>Al continuar se reservan estas tallas durante 30 minutos.</p>
                <button className="button full" disabled={pending} onClick={reserve}>
                  {pending ? 'Reservando…' : 'Continuar al pago de prueba'}
                </button>
              </>
            ) : (
              <Link className="button full" href="/cuenta/acceso">
                Inicia sesión para continuar
              </Link>
            ))}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
