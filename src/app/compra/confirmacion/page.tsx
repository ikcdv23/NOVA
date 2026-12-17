import { redirect } from 'next/navigation';
import { z } from 'zod';

export default async function PurchaseConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ pedido?: string }>;
}) {
  // El detalle exige sesión, comprueba el propietario y muestra el estado guardado por el webhook.
  const id = (await searchParams).pedido;
  redirect(z.uuid().safeParse(id).success ? '/cuenta/pedidos/' + id + '?desde=pago' : '/cuenta');
}
