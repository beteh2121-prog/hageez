import { getCloudflareContext } from '@opennextjs/cloudflare';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);

interface BlogMediaBucket {
  put(
    key: string,
    value: Uint8Array,
    options: {
      httpMetadata: { contentType: string; cacheControl: string };
      customMetadata: Record<string, string>;
    }
  ): Promise<unknown>;
  delete(key: string): Promise<void>;
}

function matchesImageSignature(bytes: Uint8Array, mimeType: string): boolean {
  const ascii = (start: number, length: number) =>
    String.fromCharCode(...bytes.slice(start, start + length));

  if (mimeType === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === 'image/png') return ascii(0, 8) === '\x89PNG\r\n\x1a\n';
  if (mimeType === 'image/gif') return ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a';
  if (mimeType === 'image/webp') return ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP';
  if (mimeType === 'image/avif') return ascii(4, 4) === 'ftyp' && ['avif', 'avis'].includes(ascii(8, 4));
  return false;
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

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > MAX_IMAGE_BYTES + 64 * 1024) {
    return NextResponse.json({ error: 'Images must be 5 MB or smaller.' }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await request.formData();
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

  const safeName = file.name.normalize('NFKD')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .slice(-100) || 'image';
  const objectKey = `articles/${crypto.randomUUID()}-${safeName}`;
  // Store a same-origin relative URL so uploads made from preview or production hosts remain portable.
  const publicUrl = `/api/blog-media/${objectKey.split('/').map(encodeURIComponent).join('/')}`;

  const { env } = getCloudflareContext();
  const bucket = (env as unknown as { BLOG_MEDIA?: BlogMediaBucket }).BLOG_MEDIA;
  if (!bucket) {
    return NextResponse.json({ error: 'Blog image storage is not configured yet.' }, { status: 503 });
  }

  try {
    await bucket.put(objectKey, bytes, {
      httpMetadata: {
        contentType: file.type,
        cacheControl: 'public, max-age=31536000, immutable',
      },
      customMetadata: { uploadedBy: user.id },
    });
  } catch {
    return NextResponse.json({ error: 'The image could not be stored. Please try again.' }, { status: 502 });
  }

  const { data: media, error: mediaError } = await supabase
    .from('blog_media')
    .insert({
      object_key: objectKey,
      public_url: publicUrl,
      file_name: file.name,
      mime_type: file.type,
      size_bytes: file.size,
      uploaded_by: user.id,
    })
    .select('id')
    .single();

  if (mediaError || !media) {
    try {
      await bucket.delete(objectKey);
    } catch {
      // The object key is unique; an orphan can be safely identified for later cleanup.
    }
    return NextResponse.json({ error: 'Image metadata could not be saved.' }, { status: 500 });
  }

  return NextResponse.json({ id: media.id, url: publicUrl }, { status: 201 });
}
