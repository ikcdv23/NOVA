'use client';
import { Button } from '@/components/ui/button';
import { useActionState } from 'react';
import { manageOrder, manageCustomerOrder } from '@/modules/orders/actions/admin-order-actions';

export function OrderPaymentForm({
  id,
  customer = false,
  checkingPayment = false,
}: {
  id: string;
  customer?: boolean;
  checkingPayment?: boolean;
}) {
  const action = customer ? manageCustomerOrder : manageOrder;
  const [state, submit, pending] = useActionState(action.bind(null, id), {});
  return (
    <form action={submit}>
      {checkingPayment && (
        <p className="notice">Estamos esperando la confirmación del pago de Stripe.</p>
      )}
      <fieldset className="order-payment-actions" disabled={pending}>
        <legend className="sr-only">Gestionar pago</legend>
        {customer && (
          <Button name="operation" value={checkingPayment ? 'check' : 'resume'}>
            {checkingPayment ? 'Comprobar pago' : 'Continuar al pago'}
          </Button>
        )}
        {!checkingPayment && (
          <Button variant="secondary" name="operation" value="cancel">
            Cancelar pedido pendiente
          </Button>
        )}
      </fieldset>
      {state.error && <p role="alert">{state.error}</p>}
      {state.success && <p role="status">{state.success}</p>}
    </form>
  );
}
