'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { addDeliveryAddress, removeDeliveryAddress } from '../service/address-service';
import { requireCustomer } from '../session';

// Datos que acepta el formulario de direcciones del resumen de compra.
const addressSchema = z.object({
  name: z.string().trim().min(1).max(120),
  address: z.string().trim().min(1).max(200),
  city: z.string().trim().min(1).max(100),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/),
});

export async function saveAddress(input: unknown) {
  // La identidad procede de la sesión, no de los datos enviados por el navegador.
  const customer = await requireCustomer();
  // La acción recibe el formulario de purchase-summary.tsx y comprueba sus campos.
  const parsed = addressSchema.safeParse(input);

  if (!parsed.success) return { error: 'Revisa la dirección y el código postal de cinco cifras.' };

  // address-service.ts guarda la dirección del cliente y la devuelve al resumen para seleccionarla.
  const address = await addDeliveryAddress(customer.id, parsed.data);

  // La próxima lectura de /compra reflejará la dirección guardada.
  revalidatePath('/compra');
  return { address };
}

export async function deleteAddress(addressId: string) {
  const customer = await requireCustomer();
  if (!z.uuid().safeParse(addressId).success) return { error: 'Dirección no válida.' };
  const deleted = await removeDeliveryAddress(customer.id, addressId);
  if (!deleted) return { error: 'No se ha encontrado la dirección.' };
  revalidatePath('/compra');
  return { success: true };
}
