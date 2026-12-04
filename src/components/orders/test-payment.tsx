'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { testPayment } from '@/modules/orders/actions/checkout-actions';
export function TestPayment({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState('');
  const router = useRouter();
  function simulate(outcome: 'paid' | 'rejected' | 'cancel') {
    start(async () => {
      try {
        const result = await testPayment(id, outcome);
        setError(result.error ?? '');
        router.refresh();
      } catch {
        setError('No se ha podido completar la prueba.');
      }
    });
  }
  return (
    <section className="test-payment">
      <h2>Entorno de pruebas: no se cobra dinero</h2>
      <p>Comprueba el recorrido mientras se confirma la pasarela del banco.</p>
      <div className="row-actions">
        <button className="button" disabled={pending} onClick={() => simulate('paid')}>
          Simular pago aprobado
        </button>
        <button
          className="secondary-button"
          disabled={pending}
          onClick={() => simulate('rejected')}
        >
          Simular rechazo
        </button>
        <button className="text-button" disabled={pending} onClick={() => simulate('cancel')}>
          Cancelar reserva
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
