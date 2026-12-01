import 'server-only';
import { prisma } from '@/lib/prisma';
import { isDemo } from '@/lib/db';

// La ausencia de configuración mantiene la segunda mano oculta.
export async function secondHandEnabled() {
  if (isDemo()) return false;
  return (
    (await prisma.storeSettings.findUnique({ where: { id: 'store' } }))?.secondHandEnabled ?? false
  );
}
