import { Button } from '@/components/ui/button';
import { secondHandEnabled } from '@/modules/settings/service';
import { saveStoreSettings } from '@/modules/settings/actions';
export default async function Settings() {
  const enabled = await secondHandEnabled();
  return (
    <section className="form-section">
      <h1>Configuración de la tienda</h1>
      <form action={saveStoreSettings}>
        <label className="checkbox">
          <input type="checkbox" name="secondHandEnabled" defaultChecked={enabled} />
          Mostrar y vender productos de segunda mano
        </label>
        <p>
          Al desactivarlo se ocultan y dejan de poder añadirse a nuevos pedidos. Los datos se
          conservan. El estilo vintage se configura por separado.
        </p>
        <Button>Guardar configuración</Button>
      </form>
      <h2>Antes de abrir la tienda</h2>
      <ul>
        <li>Confirmar la pasarela con el banco y probar cobros y reembolsos.</li>
        <li>Aprobar destinos y tarifas en Envíos.</li>
        <li>Configurar almacenamiento de fotos y correos.</li>
        <li>Aprobar los textos de devoluciones, privacidad, impuestos y facturación.</li>
      </ul>
    </section>
  );
}
