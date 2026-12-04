'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { deleteShippingRate, saveShippingRate } from './service';

export async function addRate(form: FormData) {
  const ok = await saveShippingRate({
    id: String(form.get('id') ?? ''),
    zone: form.get('zone'),
    country: form.get('country'),
    prefixes: form.get('prefixes'),
    priceCents: form.get('priceCents'),
    approved: form.get('approved') === 'on',
  });
  revalidatePath('/admin/envios');
  redirect(ok ? '/admin/envios' : '/admin/envios?error=1');
}

export async function removeRate(form: FormData) {
  await deleteShippingRate(String(form.get('id') ?? ''));
  revalidatePath('/admin/envios');
}
