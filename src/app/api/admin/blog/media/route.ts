import { getCloudflareContext } from '@opennextjs/cloudflare';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createServiceClient } from '@/lib/supabase/service';
import { B2RequestPreparationError, b2Request, getB2Environment, type B2StorageAccount } from '@/lib/backblaze-b2';

export const dynamic = 'force-dynamic';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_IMAGE_BYTES + 64 * 1024;
const MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);

function matchesImageSignature(bytes: Uint8Array, mimeType: string): boolean {
  const ascii = (start: number, length: number) =>
    String.fromCharCode(...bytes.slice(start, start + length));

  if (mimeType === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === 'image/png') {
    return bytes[0] === 0x89 && ascii(1, 3) === 'PNG' && bytes[4] === 0x0d &&
      bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  }
  if (mimeType === 'image/gif') return ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a';
  if (mimeType === 'image/webp') return ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP';
  if (mimeType === 'image/avif') return ascii(4, 4) === 'ftyp' && ['avif', 'avis'].includes(ascii(8, 4));
  return false;
}

async function cancelReservation(mediaId: string): Promise<void> {
  const service = createServiceClient();
  const { data, error } = await service.rpc('cancel_blog_media_upload', { p_media_id: mediaId });
  if (error || data !== true) throw new Error('The storage reservation could not be confirmed as released.');
}


export async function GET(request: NextRequest) {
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
    return NextResponse.json({ error: 'You are not allowed to browse blog media.' }, { status: 403 });
  }

  const rawOffset = Number(request.nextUrl.searchParams.get('offset') ?? '0');
  const offset = Number.isSafeInteger(rawOffset) && rawOffset >= 0 ? Math.min(rawOffset, 100000) : 0;
  const search = (request.nextUrl.searchParams.get('search') ?? '').trim().slice(0, 100);
  const service = createServiceClient();
  let query = service
    .from('blog_media')
    .select('id, public_url, file_name, mime_type, size_bytes, width, height, alt_text, caption, created_at', { count: 'exact' })
    .eq('upload_status', 'ready')
    .in('mime_type', [...MIME_TYPES])
    .order('created_at', { ascending: false })
    .range(offset, offset + 49);

  if (search) {
    const safeSearch = search.replace(/[%,()]/g, ' ').trim();
    if (safeSearch) query = query.or('file_name.ilike.%' + safeSearch + '%,alt_text.ilike.%' + safeSearch + '%,caption.ilike.%' + safeSearch + '%');
  }

  const { data, error, count } = await query;
  if (error) {
    return NextResponse.json({ error: 'The media library could not be loaded.' }, { status: 503 });
  }

  return NextResponse.json({
    items: (data ?? []).map((item) => ({
      ...item,
      url: item.public_url || '/api/blog-media/' + item.id,
    })),
    total: count ?? 0,
    offset,
    limit: 50,
  }, { headers: { 'Cache-Control': 'private, no-store' } });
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
    return NextResponse.json({ error: 'You are not allowed to upload blog media.' }, { status: 403 });
  }

  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    if (!/^\d+$/.test(contentLengthHeader)) {
      return NextResponse.json({ error: 'Invalid upload size header.' }, { status: 400 });
    }
    const declaredLength = Number(contentLengthHeader);
    if (!Number.isSafeInteger(declaredLength) || declaredLength <= 0 || declaredLength > MAX_REQUEST_BYTES) {
      return NextResponse.json({ error: 'Images must be 5 MB or smaller.' }, { status: 413 });
    }
  }

  if (!request.body) {
    return NextResponse.json({ error: 'The upload body is empty.' }, { status: 400 });
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let receivedBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      receivedBytes += value.byteLength;
      if (receivedBytes > MAX_REQUEST_BYTES) {
        await reader.cancel();
        return NextResponse.json({ error: 'Images must be 5 MB or smaller.' }, { status: 413 });
      }
      chunks.push(value);
    }
  } catch {
    return NextResponse.json({ error: 'The upload body could not be read.' }, { status: 400 });
  }

  const requestBody = new Uint8Array(receivedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    requestBody.set(chunk, offset);
    offset += chunk.byteLength;
  }

  let form: FormData;
  try {
    const boundedRequest = new Request(request.url, {
      method: 'POST',
      headers: request.headers,
      body: requestBody,
    });
    form = await boundedRequest.formData();
  } catch {
    return NextResponse.json({ error: 'The upload form could not be read.' }, { status: 400 });
  }

  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Choose an image file to upload.' }, { status: 400 });
  }
  if (!MIME_TYPES.has(file.type) || file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: 'Use a JPEG, PNG, WebP, GIF, or AVIF image up to 5 MB.' }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!matchesImageSignature(bytes, file.type)) {
    return NextResponse.json({ error: 'The file content does not match its image type.' }, { status: 415 });
  }

  const service = createServiceClient();
  const excludedAccountIds: string[] = [];

  // If B2 explicitly rejects a request, try the next configured account.
  // Ambiguous network/5xx outcomes are not retried because the object may
  // already exist and its capacity reservation must remain held.
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const { data: reservationRows, error: reservationError } = await service.rpc('reserve_blog_media_upload', {
      p_file_name: file.name.slice(0, 255),
      p_mime_type: file.type,
      p_size_bytes: file.size,
      p_uploaded_by: user.id,
      p_excluded_account_ids: excludedAccountIds,
    });

    if (reservationError || !Array.isArray(reservationRows) || !reservationRows[0]) {
      const noCapacity = reservationError?.message.includes('NO_CONFIGURED_STORAGE_CAPACITY');
      return NextResponse.json(
        { error: noCapacity
            ? 'All configured B2 storage locations are full or disabled. No paid storage will be activated.'
            : 'A storage location could not be reserved. Check the B2 storage configuration.' },
        { status: noCapacity ? 507 : 503 }
      );
    }

    const reservation = reservationRows[0] as {
      media_id: string;
      storage_account_id: string;
      storage_alias: string;
      bucket_name: string;
      endpoint_url: string;
      region: string;
      object_key: string;
    };
    const account: B2StorageAccount = {
      id: reservation.storage_account_id,
      alias: reservation.storage_alias,
      bucket_name: reservation.bucket_name,
      endpoint_url: reservation.endpoint_url,
      region: reservation.region,
    };

    let env: Record<string, unknown>;
    try {
      const context = getCloudflareContext();
      env = getB2Environment(context.env);
    } catch {
      try {
        await cancelReservation(reservation.media_id);
      } catch {
        return NextResponse.json(
          { error: 'Cloudflare storage configuration failed and the reservation could not be released. Please review the storage ledger.' },
          { status: 503 }
        );
      }
      return NextResponse.json(
        { error: 'Cloudflare storage configuration is unavailable.' },
        { status: 503 }
      );
    }

    let uploadResponse: Response;
    try {
      uploadResponse = await b2Request(env, account, 'PUT', reservation.object_key, bytes, file.type);
    } catch (error) {
      if (error instanceof B2RequestPreparationError) {
        // Validation/signing failed before fetch(), so B2 cannot have stored
        // this object. Release the reservation rather than strand capacity.
        try {
          await cancelReservation(reservation.media_id);
        } catch {
          return NextResponse.json(
            { error: 'B2 request preparation failed, but HaGeez could not release its reservation. Please review the storage ledger.' },
            { status: 503 }
          );
        }

        if (error.accountSpecific) {
          excludedAccountIds.push(reservation.storage_account_id);
          continue;
        }

        return NextResponse.json(
          { error: 'The Worker could not prepare a secure B2 request. The reservation was released; check the Worker runtime configuration.' },
          { status: 503 }
        );
      }

      // A fetch/network failure is ambiguous: B2 may have accepted the object.
      // Keep the reservation rather than risk under-counting storage.
      return NextResponse.json(
        { error: 'B2 could not confirm the upload. The reserved capacity is held safely; check storage before retrying.' },
        { status: 502 }
      );
    }

    if (!uploadResponse.ok) {
      if (uploadResponse.status >= 500) {
        // A server error may have happened after B2 accepted the object.
        // Keep this reservation and do not risk a duplicate upload elsewhere.
        return NextResponse.json(
          { error: 'Backblaze B2 returned an uncertain server error. The reserved capacity is held safely for review.' },
          { status: 502 }
        );
      }

      try {
        await cancelReservation(reservation.media_id);
      } catch {
        return NextResponse.json(
          { error: 'B2 rejected the upload, but HaGeez could not release its storage reservation. Please review the storage ledger.' },
          { status: 503 }
        );
      }
      excludedAccountIds.push(reservation.storage_account_id);
      continue;
    }

    const publicUrl = `/api/blog-media/${reservation.media_id}`;
    const { data: finalized, error: finalizeError } = await service
      .from('blog_media')
      .update({ upload_status: 'ready', public_url: publicUrl })
      .eq('id', reservation.media_id)
      .eq('upload_status', 'uploading')
      .select('id')
      .maybeSingle();

    if (finalizeError || !finalized) {
      // B2 buckets retain object versions by default. Do not treat a delete
      // marker as reclaimed storage; keep the reservation for reconciliation.
      return NextResponse.json(
        { error: 'The image was stored, but its HaGeez media record could not be finalized. Its capacity remains reserved for review.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ id: finalized.id, url: publicUrl }, { status: 201 });
  }

  return NextResponse.json(
    { error: 'Too many configured B2 storage locations rejected this upload. No paid storage was activated.' },
    { status: 502 }
  );
}
