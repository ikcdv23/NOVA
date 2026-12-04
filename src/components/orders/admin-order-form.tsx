'use client';
import { useActionState } from 'react';
import { manageOrder } from '@/modules/orders/actions/admin-order-actions';
export function AdminOrderForm({
  id,
  status,
  paymentStatus,
  restocked,
}: {
  id: string;
  status: string;
  paymentStatus: string;
  restocked: boolean;
}) {
  const [state, action, pending] = useActionState(manageOrder.bind(null, id), {});
  return (
    <section className="form-section">
      <h2>Gestionar pedido</h2>
      <form action={action}>
        <fieldset disabled={pending}>
          {status === 'PENDING' && (
            <button className="secondary-button" name="operation" value="cancel">
              Cancelar pedido sin cobrar
            </button>
          )}
          {status === 'PAID' && (
            <button className="button" name="operation" value="prepare">
              Empezar preparación
            </button>
          )}
          {status === 'PREPARING' && (
            <>
              <div className="form-grid">
                <label>
                  Transportista
                  <input name="carrier" required maxLength={100} />
                </label>
                <label>
                  Número de seguimiento
                  <input name="number" required maxLength={100} />
                </label>
                <label className="span-two">
                  Enlace de seguimiento
                  <input name="url" type="url" required placeholder="https://…" maxLength={2048} />
                </label>
              </div>
              <label className="checkbox">
                <input name="emailTracking" type="checkbox" />
                Enviar también el seguimiento por correo
              </label>
              <button className="button" name="operation" value="ship">
                Registrar envío
              </button>
            </>
          )}
          {status === 'SHIPPED' && (
            <button className="button" name="operation" value="complete">
              Marcar como completado
            </button>
          )}
        </fieldset>
      </form>
      <form action={action}>
        <button className="text-button" name="operation" value="retryEmail" disabled={pending}>
          Reintentar correos pendientes
        </button>
      </form>
      {paymentStatus === 'PAID' && (
        <details>
          <summary>Registrar reembolso total</summary>
          <p>
            Realiza y comprueba el reembolso en el panel de la pasarela antes de registrarlo aquí.
            Este formulario no devuelve dinero.
          </p>
          <form action={action}>
            <label>
              Referencia del reembolso
              <input name="reference" required minLength={3} maxLength={200} />
            </label>
            <label className="checkbox">
              <input name="confirmed" type="checkbox" required />
              He comprobado el reembolso total en la pasarela
            </label>
            <button className="secondary-button" name="operation" value="refund" disabled={pending}>
              Registrar reembolso realizado
            </button>
          </form>
        </details>
      )}
      {paymentStatus === 'REFUNDED' && !restocked && (
        <form action={action}>
          <label className="checkbox">
            <input name="received" type="checkbox" required />
            He recibido y revisado todas las prendas; se pueden volver a vender
          </label>
          <button className="secondary-button" name="operation" value="restock" disabled={pending}>
            Reponer las unidades devueltas
          </button>
        </form>
      )}
      {restocked && <p>La devolución ya se ha repuesto en el inventario.</p>}
      {state.error && <p role="alert">{state.error}</p>}
      {state.success && <p role="status">{state.success}</p>}
    </section>
  );
}
