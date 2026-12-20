import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireCustomer } from '@/modules/customer/session';
import { checkOrderPayment } from '@/modules/orders/service/stripe-checkout';

export default async function PurchaseConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ pedido?: string }>;
}) {
  // Stripe devuelve al navegador con el identificador del pedido. Sirve para localizarlo.
  const id = z.uuid().safeParse((await searchParams).pedido);
  if (!id.success) redirect('/cuenta');

  const customer = await requireCustomer();
  try {
    // stripe-checkout.ts comprueba la propiedad del pedido y consulta su sesión guardada en Stripe.
    await checkOrderPayment(customer.id, id.data);
  } catch (error) {
    // El detalle sigue disponible si Stripe tarda o no se puede consultar el pago.
    console.warn('Consulta de pago al volver de Stripe', error instanceof Error ? error.name : '');
  }
  redirect('/cuenta/pedidos/' + id.data + '?desde=pago');
}
