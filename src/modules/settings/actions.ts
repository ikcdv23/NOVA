'use server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/modules/auth/session';
import { prisma } from '@/lib/prisma';
export async function saveStoreSettings(form: FormData) {
  await requireAdmin();
  await prisma.storeSettings.upsert({
    where: { id: 'store' },
    create: { id: 'store', secondHandEnabled: form.get('secondHandEnabled') === 'on' },
    update: { secondHandEnabled: form.get('secondHandEnabled') === 'on' },
  });
  revalidatePath('/', 'layout');
}
