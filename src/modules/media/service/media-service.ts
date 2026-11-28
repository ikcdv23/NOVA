import 'server-only';
import { prisma } from '@/lib/prisma';
import { currentAdmin } from '@/modules/auth/session';
import { preparePhotos, storePreparedPhotos } from '../upload';
import { cleanupMedia } from '../storage';
import * as repository from '../repository/media-repository';

export async function runCleanup() {
  return cleanupMedia();
}

export async function uploadPhoto(productId: string, entry: FormDataEntryValue | null) {
  const photos = await preparePhotos(entry === null ? [] : [entry], 1);
  if (!photos.length) throw new Error('Elige una imagen JPG, PNG o WebP de hasta 5 MB.');
  await prisma.$transaction(
    async (db) => {
      const product = await repository.lockProduct(db, productId);
      if (!product) throw new Error('Prenda no encontrada.');
      const images = await repository.listImages(db, productId);
      if (images.length >= 5) throw new Error('Cada prenda admite hasta 5 fotos.');
      await storePreparedPhotos(db, productId, product.name, photos, images.length);
    },
    { timeout: 180_000 },
  );
}

export async function changePhoto(
  productId: string,
  imageId: string,
  operation: 'primary' | 'delete',
) {
  await prisma.$transaction(async (db) => {
    await repository.lockProduct(db, productId);
    const images = await repository.listImages(db, productId);
    const image = images.find((item) => item.id === imageId);
    if (!image) throw new Error('MISSING');
    if (operation === 'delete')
      await repository.deleteImage(db, image, productId, images.length === 1);
    const others = images.filter((item) => item.id !== imageId);
    const ordered = operation === 'primary' ? [image, ...others] : others;
    await repository.reorderImages(
      db,
      ordered.map((item) => item.id),
    );
  });
}

export type StoredImage =
  | { kind: 'redirect'; url: string }
  | {
      kind: 'bytes';
      data: Uint8Array<ArrayBuffer>;
      contentType: string;
      checksum: string | null;
      published: boolean;
    };

export async function imageBytes(id: string): Promise<StoredImage | null> {
  const photo = await repository.findImage(id);
  if (!photo) return null;

  if (photo.blob) {
    if (!photo.published && !(await currentAdmin())) return null;
    return {
      kind: 'bytes',
      data: photo.blob.data,
      contentType: photo.blob.contentType,
      checksum: photo.blob.checksum,
      published: photo.published,
    };
  }

  // Las imágenes de ejemplo viven en /public y no necesitan pasar por la base.
  if (photo.sampleUrl) return { kind: 'redirect', url: photo.sampleUrl };
  return null;
}
