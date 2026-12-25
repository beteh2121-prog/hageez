import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { NextRequest } from 'next/server';
import { getGoogleDriveAccessToken, type GoogleDriveEnvironment } from '@/lib/google-drive';
import { createServiceClient } from '@/lib/supabase/service';

export const dynamic = 'force-dynamic';

interface EdgeCache {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { key: string[] } }
) {
  const key = params.key.join('/');
  const match = /^google-drive\/([A-Za-z0-9_-]{10,200})$/.exec(key);
  if (!match) return new Response('Not found', { status: 404 });

  const fileId = match[1];
  if (!fileId) return new Response('Not found', { status: 404 });

  // Only serve files registered by HaGeez. The public anon role cannot read
  // blog_media under RLS, so use the server-only service client here.
  const supabase = createServiceClient();
  const { data: media, error: mediaError } = await supabase
    .from('blog_media')
    .select('id, mime_type')
    .eq('object_key', `google-drive/${fileId}`)
    .maybeSingle();

  if (mediaError) return new Response('Image storage is temporarily unavailable', { status: 503 });
  if (!media || !['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(media.mime_type)) {
    return new Response('Not found', { status: 404 });
  }

  const cache = (globalThis as unknown as { caches?: { default?: EdgeCache } }).caches?.default;
  const cacheKey = new Request(new URL(request.url).toString(), { method: 'GET' });

  if (cache) {
    try {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
    } catch {
      // Continue to Drive if edge cache is unavailable.
    }
  }

  const { env } = getCloudflareContext();
  let accessToken: string;
  try {
    accessToken = await getGoogleDriveAccessToken(env as unknown as GoogleDriveEnvironment);
  } catch {
    return new Response('Image storage is temporarily unavailable', { status: 503 });
  }

  let driveResponse: Response;
  try {
    driveResponse = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
  } catch {
    return new Response('Image storage is temporarily unavailable', { status: 503 });
  }

  if (!driveResponse.ok || !driveResponse.body) {
    return new Response(driveResponse.status === 404 ? 'Not found' : 'Image could not be loaded', {
      status: driveResponse.status === 404 ? 404 : 502,
    });
  }

  const headers = new Headers({
    'Content-Type': media.mime_type,
    'Cache-Control': 'public, max-age=300, s-maxage=86400',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'inline',
  });
  const contentLength = driveResponse.headers.get('content-length');
  if (contentLength) headers.set('Content-Length', contentLength);

  const response = new Response(driveResponse.body, { status: 200, headers });
  if (cache) {
    try {
      await cache.put(cacheKey, response.clone());
    } catch {
      // A cache failure must not prevent image delivery.
    }
  }
  return response;
}
