import { idSchema } from '@/modules/admin/validation';
import { imageCacheControl, imageEtag } from '@/modules/media/http';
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

  const etag = imageEtag(image.checksum);
  const headers: Record<string, string> = {
    'Content-Type': image.contentType,
    'Cache-Control': imageCacheControl(image.published),
    'X-Content-Type-Options': 'nosniff',
  };
  if (etag) headers.ETag = etag;

  if (etag && request.headers.get('if-none-match') === etag)
    return new Response(null, { status: 304, headers });

  headers['Content-Length'] = String(image.data.byteLength);
  return new Response(image.data, { status: 200, headers });
}
