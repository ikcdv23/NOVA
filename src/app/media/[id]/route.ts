import { idSchema } from '@/modules/admin/validation';
import { imageBytes } from '@/modules/media/service/media-service';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) return new Response('Not found', { status: 404 });

  const image = await imageBytes(id);
  if (!image) return new Response('Not found', { status: 404 });

  if (image.kind === 'redirect')
    return new Response(null, {
      status: 307,
      headers: { Location: image.url, 'Cache-Control': 'public, max-age=3600' },
    });

  // La URL es estable y su contenido no cambia: se puede cachear para siempre.
  const cacheControl = image.published
    ? 'public, max-age=31536000, immutable'
    : 'private, no-store';
  const etag = image.checksum ? `"${image.checksum}"` : null;
  const headers: Record<string, string> = {
    'Content-Type': image.contentType,
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
  };
  if (etag) headers.ETag = etag;

  if (etag && request.headers.get('if-none-match') === etag)
    return new Response(null, { status: 304, headers });

  headers['Content-Length'] = String(image.data.byteLength);
  return new Response(image.data, { status: 200, headers });
}
