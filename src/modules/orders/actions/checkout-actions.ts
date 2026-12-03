'use server';
import { requireCustomer } from '@/modules/customer/session';
import { reserveOrder, simulatePayment } from '../service/checkout-service';
import { deliverOrderNotifications } from '../service/notification-service';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
export async function checkout(input: unknown, items: unknown, key: string, expectedTotal: number) {
  const customer = await requireCustomer();
  try {
    const order = await reserveOrder(customer.id, input, items, key, expectedTotal);
    revalidatePath('/', 'layout');
    return { orderId: order.id };
  } catch (error) {
    return {
      error:
        error instanceof Error && !('code' in error)
          ? error.message
          : 'No se ha podido reservar el pedido. Vuelve a intentarlo.',
    };
  }
}
export async function testPayment(id: string, outcome: 'paid' | 'rejected' | 'cancel') {
  const customer = await requireCustomer();
  if (!['paid', 'rejected', 'cancel'].includes(outcome)) return { error: 'Solicitud no válida.' };
  try {
    await simulatePayment(customer.id, id, outcome);
    after(() => deliverOrderNotifications(id));
    revalidatePath('/', 'layout');
    return { success: true };
  } catch {
    return { error: 'No se ha podido actualizar este pedido.' };
  }
}
