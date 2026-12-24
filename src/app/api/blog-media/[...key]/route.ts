import { getCloudflareContext } from '@opennextjs/cloudflare';
import type { NextRequest } from 'next/server';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

interface BlogMediaObject {
  body: ReadableStream | null;
  size: number;
  httpMetadata?: { contentType?: string; cacheControl?: string };
}

interface BlogMediaBucket {
  get(key: string): Promise<BlogMediaObject | null>;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: { key: string[] } }
) {
  const key = params.key.join('/');
  if (!/^articles\/[0-9a-f-]{36}-[A-Za-z0-9._-]{1,100}$/i.test(key)) {
    return new Response('Not found', { status: 404 });
  }

  const { env } = getCloudflareContext();
  const bucket = (env as unknown as { BLOG_MEDIA?: BlogMediaBucket }).BLOG_MEDIA;
  if (!bucket) return new Response('Not found', { status: 404 });

  const object = await bucket.get(key);
  if (!object?.body) return new Response('Not found', { status: 404 });

  return new Response(object.body, {
    headers: {
      'Content-Type': object.httpMetadata?.contentType ?? 'application/octet-stream',
      'Content-Length': String(object.size),
      'Cache-Control': object.httpMetadata?.cacheControl ?? 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
    },
  });
}
