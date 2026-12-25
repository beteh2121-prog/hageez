import { getCloudflareContext } from '@opennextjs/cloudflare';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { b2Request, getB2Environment, type B2StorageAccount } from '@/lib/backblaze-b2';
import { hasAnyB2ObjectVersions } from '@/lib/backblaze-b2-versions';

export const dynamic = 'force-dynamic';

interface ReconciliationCandidate {
  media_id: string;
  storage_account_id: string;
  storage_alias: string;
  bucket_name: string;
  endpoint_url: string;
  region: string;
  object_key: string;
  mime_type: string;
  size_bytes: number;
}

async function releaseReservation(service: ReturnType<typeof createServiceClient>, mediaId: string) {
  const { data, error } = await service.rpc('cancel_blog_media_upload', { p_media_id: mediaId });
  return !error && data === true;
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: 'Request origin could not be verified.' }, { status: 403 });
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
    return NextResponse.json({ error: 'You are not allowed to reconcile blog media.' }, { status: 403 });
  }

  const service = createServiceClient();
  const { data, error } = await service.rpc('claim_blog_media_upload_reconciliation', {
    p_min_age_seconds: 900,
    p_limit: 25,
  });

  if (error || !Array.isArray(data)) {
    return NextResponse.json({ error: 'Pending media could not be checked.' }, { status: 503 });
  }

  let env: Record<string, unknown>;
  try {
    env = getB2Environment(getCloudflareContext().env);
  } catch {
    return NextResponse.json({ error: 'Cloudflare storage configuration is unavailable.' }, { status: 503 });
  }

  const candidates = data as ReconciliationCandidate[];
  const result = { checked: candidates.length, finalized: 0, released: 0, heldForReview: 0 };

  for (const candidate of candidates) {
    const account: B2StorageAccount = {
      id: candidate.storage_account_id,
      alias: candidate.storage_alias,
      bucket_name: candidate.bucket_name,
      endpoint_url: candidate.endpoint_url,
      region: candidate.region,
    };

    let head: Response;
    try {
      head = await b2Request(env, account, 'HEAD', candidate.object_key);
    } catch {
      // Network and signing failures are not proof that the object is absent.
      // The reconciliation lease expires and a later invocation may retry.
      result.heldForReview += 1;
      continue;
    }

    if (head.status === 404) {
      // HEAD can report 404 when the latest version is a delete marker while
      // older billable versions still exist. Release only after a complete
      // ListObjectVersions result confirms the exact key has no versions.
      try {
        const versionsRemain = await hasAnyB2ObjectVersions(env, account, candidate.object_key);
        if (!versionsRemain && await releaseReservation(service, candidate.media_id)) result.released += 1;
        else result.heldForReview += 1;
      } catch {
        result.heldForReview += 1;
      }
      continue;
    }

    if (!head.ok) {
      result.heldForReview += 1;
      continue;
    }

    const storedLength = Number(head.headers.get('content-length'));
    const storedType = head.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase();
    if (
      !Number.isSafeInteger(storedLength) ||
      storedLength !== Number(candidate.size_bytes) ||
      storedType !== candidate.mime_type.toLowerCase()
    ) {
      // An object exists, but it does not match the reservation metadata.
      // Keep the bytes reserved and require a human review.
      result.heldForReview += 1;
      continue;
    }

    const { data: finalized, error: finalizeError } = await service.rpc(
      'finalize_blog_media_reconciliation',
      { p_media_id: candidate.media_id }
    );
    if (!finalizeError && finalized === true) result.finalized += 1;
    else result.heldForReview += 1;
  }

  return NextResponse.json(result, {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
  });
}
