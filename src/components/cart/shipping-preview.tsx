'use client';
import { useState } from 'react';
import { useCart } from '@/modules/cart/provider';
import { previewOrder } from '@/modules/orders/actions/quote-actions';
import { money } from '@/config/store';

type Result = Awaited<ReturnType<typeof previewOrder>>;
export function ShippingPreview() {
  const { items } = useCart();
  const [result, setResult] = useState<Result | null>(null);
  const [quotedItems, setQuotedItems] = useState('');
  const [pending, setPending] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setResult(null);
    const itemSnapshot = JSON.stringify(items);
    setQuotedItems(itemSnapshot);
    try {
      setResult(await previewOrder(Object.fromEntries(new FormData(event.currentTarget)), items));
    } catch {
      setResult({ error: 'No se ha podido calcular el envío.' });
    } finally {
      setPending(false);
    }
  }
  const currentResult = quotedItems === JSON.stringify(items) ? result : null;
  const errors =
    currentResult && 'fieldErrors' in currentResult ? currentResult.fieldErrors : undefined;
  return (
    <section>
      <h2>Calcular envío</h2>
      <p>El cálculo es orientativo y no crea un pedido ni reserva las prendas.</p>
      <form onSubmit={submit} onChange={() => setResult(null)}>
        <fieldset disabled={pending}>
          <legend>Datos de envío</legend>
          {(
            [
              ['email', 'Correo electrónico', 'email'],
              ['name', 'Nombre completo', 'text'],
              ['address', 'Dirección', 'text'],
              ['city', 'Localidad', 'text'],
              ['postalCode', 'Código postal', 'text'],
              ['country', 'País (código de dos letras)', 'text'],
            ] as const
          ).map(([name, label, type]) => (
            <p key={name}>
              <label>
                {label}{' '}
                <input
                  name={name}
                  type={type}
                  required
                  aria-invalid={Boolean(errors?.[name]?.length)}
                />
              </label>
              {errors?.[name]?.map((error) => (
                <span role="alert" key={error}>
                  {' '}
                  {error}
                </span>
              ))}
            </p>
          ))}
          <button disabled={pending || !items.length} type="submit">
            {pending ? 'Calculando…' : 'Calcular'}
          </button>
        </fieldset>
      </form>
      {currentResult && 'error' in currentResult && currentResult.error && (
        <p role="alert">{currentResult.error}</p>
      )}
      {currentResult && 'quote' in currentResult && currentResult.quote && (
        <p role="status">
          Prendas: {money(currentResult.quote.subtotalCents)} · Envío ({currentResult.quote.zone}):{' '}
          {money(currentResult.quote.shippingCents)} · Total:{' '}
          {money(currentResult.quote.totalCents)}
        </p>
      )}
    </section>
  );
}
