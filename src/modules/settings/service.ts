import 'server-only';
import type { Prisma } from '@/generated/prisma-client/client';
import { prisma } from '@/lib/prisma';
import { isDemo } from '@/lib/db';

// La ausencia de configuración mantiene la segunda mano oculta.
export async function secondHandEnabled(db: Prisma.TransactionClient = prisma) {
  if (isDemo()) return false;
  return (
    (await db.storeSettings.findUnique({ where: { id: 'store' } }))?.secondHandEnabled ?? false
  );
}
