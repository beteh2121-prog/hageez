import { getCloudflareContext } from '@opennextjs/cloudflare';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { getB2Environment, type B2StorageAccount } from '@/lib/backblaze-b2';
import { deleteAllB2ObjectVersions } from '@/lib/backblaze-b2-versions';

export const dynamic = 'force-dynamic';

interface DeletionReservation {
  media_id: string;
  storage_account_id: string;
  storage_alias: string;
  bucket_name: string;
  endpoint_url: string;
  region: string;
  object_key: string;
  size_bytes: number;
}

export async function POST(
  request: NextRequest,
  { params }: { params: { mediaId: string } }
) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Request origin could not be verified.' }, { status: 403 });
  }

  const mediaId = params.mediaId;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(mediaId)) {
    return NextResponse.json({ error: 'Image not found.' }, { status: 404 });
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profileError || !profile || (profile.role !== 'admin' && profile.role !== 'editor')) {
    return NextResponse.json({ error: 'You are not allowed to delete blog media.' }, { status: 403 });
  }

  const service = createServiceClient();
  const { data, error } = await service.rpc('begin_blog_media_deletion', { p_media_id: mediaId });
  if (error) {
    const referenced = error.message.includes('BLOG_MEDIA_STILL_REFERENCED');
    return NextResponse.json(
      { error: referenced
          ? 'This image is still used by an article or saved revision. Remove those references before deleting it.'
          : 'The image could not be prepared for safe deletion.' },
      { status: referenced ? 409 : 503 }
    );
  }
  if (!Array.isArray(data) || !data[0]) {
    return NextResponse.json({ error: 'Image not found or already deleted.' }, { status: 404 });
  }

  const reservation = data[0] as DeletionReservation;
  const account: B2StorageAccount = {
    id: reservation.storage_account_id,
    alias: reservation.storage_alias,
    bucket_name: reservation.bucket_name,
    endpoint_url: reservation.endpoint_url,
    region: reservation.region,
  };

  try {
    const env = getB2Environment(getCloudflareContext().env);
    await deleteAllB2ObjectVersions(env, account, reservation.object_key);
  } catch {
    // Keep the row in 'deleting' and keep the bytes reserved. A later retry
    // resumes the same operation; ambiguous B2 outcomes never release quota.
    return NextResponse.json(
      { error: 'Backblaze has not yet confirmed that every object version is gone. Storage remains reserved; retry deletion later.' },
      { status: 502 }
    );
  }

  const { data: finalized, error: finalizeError } = await service.rpc(
    'finalize_blog_media_deletion',
    { p_media_id: mediaId }
  );
  if (finalizeError || finalized !== true) {
    return NextResponse.json(
      { error: 'B2 confirmed deletion, but HaGeez could not finalize the storage ledger. The record remains blocked for safe recovery.' },
      { status: 503 }
    );
  }

  // Best-effort local cache eviction. Public reads also check the DB status
  // before using cache, so a missed regional eviction cannot resurrect media.
  try {
    const cache = (globalThis as unknown as { caches?: { default?: { delete(key: Request): Promise<boolean> } } }).caches?.default;
    if (cache) await cache.delete(new Request(new URL(`/api/blog-media/${mediaId}`, request.url)));
  } catch {
    // Cache eviction is optional; the DB tombstone remains authoritative.
  }

  return NextResponse.json({ deleted: true, storageBytesReleased: reservation.size_bytes }, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
