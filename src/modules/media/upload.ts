import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import type { Prisma } from '@/generated/prisma-client/client';
import sharp from 'sharp';
import * as repository from './repository/media-repository';

export class PhotoUploadError extends Error {}

export type PreparedPhoto = {
  bytes: Buffer;
  width: number;
  height: number;
  checksum: string;
};

export async function preparePhotos(entries: FormDataEntryValue[], limit = 5) {
  const files = entries.filter((entry): entry is File => entry instanceof File && entry.size > 0);
  if (files.length > limit) throw new PhotoUploadError(`Puedes subir hasta ${limit} fotos.`);

  const prepared: PreparedPhoto[] = [];
  for (const file of files) {
    if (file.size > 5 * 1024 * 1024)
      throw new PhotoUploadError(`“${file.name}” supera el máximo de 5 MB.`);
    try {
      const input = Buffer.from(await file.arrayBuffer());
      const metadata = await sharp(input, { limitInputPixels: 25_000_000 }).metadata();
      if (!['jpeg', 'png', 'webp'].includes(metadata.format ?? '') || (metadata.pages ?? 1) > 1)
        throw new PhotoUploadError(`“${file.name}” no es una imagen JPG, PNG o WebP válida.`);
      const { data, info } = await sharp(input, { limitInputPixels: 25_000_000 })
        .rotate()
        .resize({ width: 1600, height: 2000, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer({ resolveWithObject: true });
      prepared.push({
        bytes: data,
        width: info.width,
        height: info.height,
        checksum: createHash('sha256').update(data).digest('hex'),
      });
    } catch (error) {
      if (error instanceof PhotoUploadError) throw error;
      throw new PhotoUploadError(`No se ha podido leer “${file.name}”. Prueba con otra imagen.`);
    }
  }
  return prepared;
}

export async function storePreparedPhotos(
  client: Prisma.TransactionClient,
  productId: string,
  productName: string,
  photos: PreparedPhoto[],
  startPosition: number,
) {
  for (const [offset, photo] of photos.entries()) {
    await repository.addImage(
      client,
      randomUUID(),
      productId,
      photo,
      productName,
      startPosition + offset,
    );
  }
}
