'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireAdmin } from '@/modules/auth/session';
import { requireCustomer } from '@/modules/customer/session';
import { cancelOrder, checkOrderPayment, resumeOrder } from '../service/stripe-checkout';
import { OrderInputError } from '../service/order-service';

type FormState = { error?: string; success?: string };

export async function manageOrder(
  id: string,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success || form.get('operation') !== 'cancel')
    return { error: 'Operación no válida.' };
  try {
    await cancelOrder(id);
  } catch {
    return { error: 'Comprueba el estado del pago antes de volver a cancelar.' };
  }
  revalidatePath('/', 'layout');
  return { success: 'Estado del pedido actualizado.' };
}

export async function manageCustomerOrder(
  id: string,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  // order-payment-form.tsx envía la operación. El servicio limita la acción al pedido del comprador.
  const customer = await requireCustomer();
  if (!z.uuid().safeParse(id).success) return { error: 'Pedido no válido.' };
  let url;
  try {
    if (form.get('operation') === 'resume') url = (await resumeOrder(customer.id, id)).url;
    else if (form.get('operation') === 'check') {
      await checkOrderPayment(customer.id, id);
      revalidatePath('/cuenta');
      revalidatePath('/cuenta/pedidos/' + id);
      return { success: 'Estado del pago comprobado.' };
    } else if (form.get('operation') === 'cancel') await cancelOrder(id, customer.id);
    else return { error: 'Operación no válida.' };
  } catch (error) {
    return {
      error:
        error instanceof OrderInputError
          ? error.message
          : 'No se ha podido comprobar el pago. Vuelve a intentarlo.',
    };
  }
  revalidatePath('/', 'layout');
  if (url) redirect(url);
  return { success: 'Estado del pedido actualizado.' };
}
