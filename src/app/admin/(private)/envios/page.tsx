import Link from 'next/link';
import { listShippingRates } from '@/modules/shipping/service';
import { addRate, removeRate } from '@/modules/shipping/actions';

export default async function ShippingAdmin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const rates = await listShippingRates();
  const { error } = await searchParams;
  return (
    <main className="shipping-admin">
      <Link href="/admin">← Volver al inventario</Link>
      <h1>Tarifas de envío</h1>
      <p>
        Configura tarifas fijas por país y, si hace falta, por prefijo postal. Una tarifa debe estar
        aprobada para utilizarse.
      </p>
      <p>Si dos tarifas aprobadas coinciden para una dirección, no se podrá calcular el envío.</p>
      {error && (
        <p role="alert">
          Revisa los campos: país de dos letras, precio entero en céntimos y prefijos válidos.
        </p>
      )}
      <h2>Crear tarifa</h2>
      <form action={addRate} className="shipping-form">
        <p>
          <label>
            Zona <input name="zone" required maxLength={100} />
          </label>
        </p>
        <p>
          <label>
            País (código de dos letras){' '}
            <input name="country" required minLength={2} maxLength={2} placeholder="ES" />
          </label>
        </p>
        <p>
          <label>
            Prefijos postales separados por comas <input name="prefixes" placeholder="35, 38" />
          </label>
          <br />
          <small>Vacío significa todo el país.</small>
        </p>
        <p>
          <label>
            Precio en céntimos{' '}
            <input name="priceCents" type="number" min="0" max="10000000" required />
          </label>
          <small>Por ejemplo, 500 céntimos son 5,00 €.</small>
        </p>
        <p>
          <label>
            <input type="checkbox" name="approved" /> Tarifa aprobada
          </label>
        </p>
        <button className="button" type="submit">
          Añadir tarifa
        </button>
      </form>
      <h2>Tarifas configuradas</h2>
      {rates.length === 0 ? (
        <p>Aún no hay tarifas configuradas.</p>
      ) : (
        <ul className="shipping-list">
          {rates.map((rate) => (
            <li key={rate.id}>
              <form action={addRate} className="shipping-form">
                <input type="hidden" name="id" value={rate.id} />
                <label>
                  Zona <input name="zone" defaultValue={rate.zone} required maxLength={100} />
                </label>{' '}
                <label>
                  País{' '}
                  <input
                    name="country"
                    defaultValue={rate.country}
                    required
                    minLength={2}
                    maxLength={2}
                  />
                </label>{' '}
                <label>
                  Prefijos <input name="prefixes" defaultValue={rate.postalPrefixes.join(', ')} />
                </label>{' '}
                <label>
                  Precio en céntimos{' '}
                  <input
                    name="priceCents"
                    type="number"
                    min="0"
                    max="10000000"
                    defaultValue={rate.priceCents}
                    required
                  />
                </label>{' '}
                <label>
                  <input type="checkbox" name="approved" defaultChecked={rate.approved} /> Aprobada
                </label>{' '}
                <button className="button" type="submit">
                  Guardar cambios
                </button>
              </form>
              <form action={removeRate}>
                <input type="hidden" name="id" value={rate.id} />
                <button className="text-button" type="submit">
                  Eliminar tarifa
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
