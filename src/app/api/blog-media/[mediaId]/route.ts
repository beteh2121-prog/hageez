import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { NextRequest } from 'next/server';
import { b2Request, getB2Environment, type B2StorageAccount } from '@/lib/backblaze-b2';
import { createServiceClient } from '@/lib/supabase/service';

export const dynamic = 'force-dynamic';

interface EdgeCache {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
}

interface MediaRecord {
  id: string;
  object_key: string;
  mime_type: string;
  storage_account_id: string | null;
  upload_status: string;
}

interface StorageAccountRecord {
  id: string;
  alias: string;
  bucket_name: string;
  endpoint_url: string;
  region: string;
}

export async function GET(
  request: NextRequest,
  { params }: { params: { mediaId: string } }
) {
  const mediaId = params.mediaId;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(mediaId)) {
    return new Response('Not found', { status: 404 });
  }

  // Media IDs are immutable UUIDs. Cache hits can be served without a
  // Supabase round trip; the short edge TTL bounds stale media after deletion.
  const cacheUrl = new URL(request.url);
  cacheUrl.search = '';
  cacheUrl.hash = '';
  const cacheKey = new Request(cacheUrl.toString(), { method: 'GET' });
  const cache = (globalThis as unknown as { caches?: { default?: EdgeCache } }).caches?.default;

  if (cache) {
    try {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
    } catch {
      // Continue to the authoritative metadata lookup if cache is unavailable.
    }
  }

  const service = createServiceClient();
  const { data: media, error: mediaError } = await service
    .from('blog_media')
    .select('id, object_key, mime_type, storage_account_id, upload_status')
    .eq('id', mediaId)
    .eq('upload_status', 'ready')
    .maybeSingle();

  if (mediaError) return new Response('Image storage is temporarily unavailable', { status: 503 });
  if (!media || !['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(media.mime_type)) {
    return new Response('Not found', { status: 404 });
  }

  const mediaRecord = media as MediaRecord;
  if (!mediaRecord.storage_account_id) {
    return new Response('Not found', { status: 404 });
  }

  const { data: accountData, error: accountError } = await service
    .from('blog_media_storage_accounts')
    .select('id, alias, bucket_name, endpoint_url, region')
    .eq('id', mediaRecord.storage_account_id)
    .maybeSingle();

  if (accountError) return new Response('Image storage is temporarily unavailable', { status: 503 });
  if (!accountData) return new Response('Not found', { status: 404 });

  const accountRecord = accountData as StorageAccountRecord;
  const account: B2StorageAccount = {
    id: accountRecord.id,
    alias: accountRecord.alias,
    bucket_name: accountRecord.bucket_name,
    endpoint_url: accountRecord.endpoint_url,
    region: accountRecord.region,
  };

  let upstream: Response;
  try {
    const context = getCloudflareContext();
    const env = getB2Environment(context.env);
    upstream = await b2Request(env, account, 'GET', mediaRecord.object_key);
  } catch {
    return new Response('Image storage is temporarily unavailable', { status: 503 });
  }

  if (!upstream.ok || !upstream.body) {
    return new Response(upstream.status === 404 ? 'Not found' : 'Image could not be loaded', {
      status: upstream.status === 404 ? 404 : 502,
    });
  }

  const headers = new Headers({
    'Content-Type': mediaRecord.mime_type,
    'Cache-Control': 'public, max-age=300, s-maxage=3600',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'inline',
  });
  const contentLength = upstream.headers.get('content-length');
  if (contentLength) headers.set('Content-Length', contentLength);
  const etag = upstream.headers.get('etag');
  if (etag) headers.set('ETag', etag);

  const response = new Response(upstream.body, { status: 200, headers });
  if (cache) {
    try {
      await cache.put(cacheKey, response.clone());
    } catch {
      // A cache failure must not prevent image delivery.
    }
  }
  return response;
}
