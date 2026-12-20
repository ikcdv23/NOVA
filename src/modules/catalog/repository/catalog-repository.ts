import 'server-only';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@/generated/prisma-client/client';
import type { Product } from '../types';
import { secondHandEnabled } from '@/modules/settings/service';

// Seleccionamos solo lo que necesita el catálogo y ordenamos sus relaciones.
const select = {
  id: true,
  name: true,
  slug: true,
  collection: true,
  category: true,
  gender: true,
  saleCondition: true,
  priceCents: true,
  description: true,
  condition: true,
  measurements: true,
  published: true,
  featured: true,
  variants: { select: { size: true, stock: true }, orderBy: { position: 'asc' } },
  images: {
    select: { id: true, sampleUrl: true, alt: true, position: true },
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.ProductSelect;

type CatalogRow = NonNullable<Awaited<ReturnType<typeof findRow>>>;
function findRow(id: string) {
  return prisma.product.findUnique({ where: { id }, select });
}

function toProduct(row: CatalogRow): Product {
  return {
    ...row,
    collection: row.collection as Product['collection'],
    images: row.images.map(({ sampleUrl, ...image }) => ({
      ...image,
      url: sampleUrl ?? `/media/${image.id}`,
    })),
  };
}

// Los bloqueos y la lectura de disponibilidad deben compartir una transacción.
export async function lockProducts(ids: string[], tx: Prisma.TransactionClient) {
  for (const id of [...new Set(ids)].sort()) {
    await tx.$queryRaw`SELECT id FROM products WHERE id = ${id}::uuid FOR UPDATE`;
  }
}

export async function findPublishedProducts(
  db: Prisma.TransactionClient = prisma,
  productIds?: string[],
): Promise<Product[]> {
  const allowUsed = await secondHandEnabled(db);
  const rows = await db.product.findMany({
    where: {
      ...(productIds ? { id: { in: productIds } } : {}),
      published: true,
      saleCondition: { in: allowUsed ? ['NEW', 'USED'] : ['NEW'] },
    },
    orderBy: { createdAt: 'desc' },
    select,
  });
  const reservations = await db.reservation.groupBy({
    by: ['productId', 'size'],
    where: { status: 'ACTIVE', productId: { in: rows.map((p) => p.id) } },
    _sum: { quantity: true },
  });
  return rows.map((row) =>
    toProduct({
      ...row,
      variants: row.variants.map((v) => ({
        ...v,
        stock: Math.max(
          0,
          v.stock -
            (reservations.find((r) => r.productId === row.id && r.size === v.size)?._sum.quantity ??
              0),
        ),
      })),
    }),
  );
}
export async function findAdminProducts(): Promise<Product[]> {
  const rows = await prisma.product.findMany({ orderBy: { createdAt: 'desc' }, select });
  return rows.map(toProduct);
}
export async function findAdminProduct(id: string): Promise<Product | undefined> {
  const row = await findRow(id);
  return row ? toProduct(row) : undefined;
}
