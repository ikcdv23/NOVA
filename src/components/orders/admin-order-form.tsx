'use client';
import { useActionState } from 'react';
import { manageOrder, manageCustomerOrder } from '@/modules/orders/actions/admin-order-actions';

export function OrderPaymentForm({ id, customer = false }: { id: string; customer?: boolean }) {
  const action = customer ? manageCustomerOrder : manageOrder;
  const [state, submit, pending] = useActionState(action.bind(null, id), {});
  return (
    <form action={submit}>
      <fieldset disabled={pending}>
        {customer && (
          <button className="button" name="operation" value="resume">
            Continuar al pago
          </button>
        )}
        <button className="secondary-button" name="operation" value="cancel">
          Cancelar pedido pendiente
        </button>
      </fieldset>
      {state.error && <p role="alert">{state.error}</p>}
      {state.success && <p role="status">{state.success}</p>}
    </form>
  );
}
