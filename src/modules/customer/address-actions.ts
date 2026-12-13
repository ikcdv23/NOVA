'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { requireCustomer } from './session';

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
  
  // Guardamos la dirección para este cliente y la devolvemos al resumen.
  const address = await prisma.customerAddress.create({
    data: { ...parsed.data, country: 'ES', customerId: customer.id },
  });

  // La próxima lectura de /compra reflejará la dirección guardada.
  revalidatePath('/compra');
  return { address };
}

export async function deleteAddress(addressId: string) {
  const customer = await requireCustomer();
  // Solo se puede borrar una dirección que pertenezca al cliente de la sesión.
  const deleted = await prisma.customerAddress.deleteMany({
    where: { id: addressId, customerId: customer.id },
  });
  if (deleted.count === 0) return { error: 'No se ha encontrado la dirección.' };
  revalidatePath('/compra');
  return { success: true };
}
