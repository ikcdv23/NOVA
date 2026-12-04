import 'server-only';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/modules/auth/session';

const rateSchema = z.object({
  id: z.union([z.literal(''), z.uuid()]),
  zone: z.string().trim().min(1).max(100),
  country: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/),
  prefixes: z.string().max(1000),
  priceCents: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(0).max(10000000)),
  approved: z.boolean(),
});

export async function listShippingRates() {
  await requireAdmin();
  return prisma.shippingRate.findMany({ orderBy: [{ country: 'asc' }, { zone: 'asc' }] });
}

export async function saveShippingRate(input: unknown) {
  await requireAdmin();
  const parsed = rateSchema.safeParse(input);
  if (!parsed.success) return false;
  const { id, prefixes, ...rate } = parsed.data;
  const postalPrefixes = prefixes
    .split(',')
    .map((v) => v.trim().toUpperCase().replace(/\s+/g, ''))
    .filter(Boolean);
  if (postalPrefixes.some((value) => !/^[A-Z0-9-]{1,20}$/.test(value))) return false;
  if (id) await prisma.shippingRate.update({ where: { id }, data: { ...rate, postalPrefixes } });
  else await prisma.shippingRate.create({ data: { ...rate, postalPrefixes } });
  return true;
}

export async function deleteShippingRate(id: string) {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return false;
  await prisma.shippingRate.deleteMany({ where: { id } });
  return true;
}
