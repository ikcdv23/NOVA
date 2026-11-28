import 'server-only';
import type { Prisma } from '@/generated/prisma-client/client';
import { prisma } from '@/lib/prisma';

type Transaction = Prisma.TransactionClient;

export async function lockProduct(tx: Transaction, id: string) {
  const rows = await tx.$queryRaw<
    { name: string }[]
  >`SELECT name FROM products WHERE id = ${id}::uuid FOR UPDATE`;
  return rows[0];
}

export async function listImages(tx: Transaction, productId: string) {
  const images = await tx.image.findMany({
    where: { productId },
    select: { id: true, objectKey: true },
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
  });
  return images.map(({ id, objectKey }) => ({ id, object_key: objectKey }));
}

export async function deleteImage(
  tx: Transaction,
  imageId: string,
  productId: string,
  last: boolean,
) {
  await tx.image.deleteMany({ where: { id: imageId } });
  if (last) await tx.product.updateMany({ where: { id: productId }, data: { published: false } });
}

export async function reorderImages(tx: Transaction, ids: string[]) {
  for (const [position, id] of ids.entries())
    await tx.image.updateMany({ where: { id }, data: { position } });
}

export async function findImage(id: string) {
  const image = await prisma.image.findUnique({
    where: { id },
    select: {
      sampleUrl: true,
      product: { select: { published: true } },
      blob: { select: { data: true, contentType: true, checksum: true } },
    },
  });
  if (!image) return undefined;
  return {
    sampleUrl: image.sampleUrl,
    published: image.product.published,
    blob: image.blob,
  };
}

export async function addImage(
  tx: Transaction,
  id: string,
  productId: string,
  photo: { bytes: Buffer; width: number; height: number; checksum: string },
  name: string,
  position: number,
) {
  await tx.image.create({
    data: {
      id,
      productId,
      alt: name,
      position,
      blob: {
        create: {
          data: new Uint8Array(photo.bytes),
          byteSize: photo.bytes.byteLength,
          width: photo.width,
          height: photo.height,
          checksum: photo.checksum,
        },
      },
    },
  });
}
