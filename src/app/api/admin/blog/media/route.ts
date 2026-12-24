import { getCloudflareContext } from '@opennextjs/cloudflare';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { deleteGoogleDriveFile, getGoogleDriveAccessToken, type GoogleDriveEnvironment } from '@/lib/google-drive';

export const dynamic = 'force-dynamic';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']);

function matchesImageSignature(bytes: Uint8Array, mimeType: string): boolean {
  const ascii = (start: number, length: number) =>
    String.fromCharCode(...bytes.slice(start, start + length));

  if (mimeType === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === 'image/png') return ascii(0, 8) === '\\x89PNG\\r\\n\\x1a\\n';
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
  const fileName = `HaGeez-blog-${crypto.randomUUID()}-${safeName}`;
  const publicUrlPrefix = '/api/blog-media/google-drive/';

  const { env } = getCloudflareContext();
  let accessToken: string;
  try {
    accessToken = await getGoogleDriveAccessToken(env as unknown as GoogleDriveEnvironment);
  } catch {
    return NextResponse.json({ error: 'Google Drive storage is not configured yet.' }, { status: 503 });
  }

  const boundary = `hageez_${crypto.randomUUID().replace(/-/g, '')}`;
  const metadata = { name: fileName, mimeType: file.type, description: 'HaGeez blog media' };
  const multipartBody = new Blob([
    `--${boundary}\\r\\nContent-Type: application/json; charset=UTF-8\\r\\n\\r\\n${JSON.stringify(metadata)}\\r\\n`,
    `--${boundary}\\r\\nContent-Type: ${file.type}\\r\\n\\r\\n`,
    bytes.buffer as ArrayBuffer,
    `\\r\\n--${boundary}--`,
  ]);

  let driveFileId: string;
  try {
    const uploadResponse = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartBody,
      }
    );
    if (!uploadResponse.ok) {
      return NextResponse.json({ error: 'Google Drive could not store the image.' }, { status: 502 });
    }
    const uploaded = await uploadResponse.json() as { id?: string };
    if (!uploaded.id) {
      return NextResponse.json({ error: 'Google Drive returned an invalid file record.' }, { status: 502 });
    }
    driveFileId = uploaded.id;
  } catch {
    return NextResponse.json({ error: 'Google Drive could not be reached. Please try again.' }, { status: 502 });
  }

  const objectKey = `google-drive/${driveFileId}`;
  const publicUrl = `${publicUrlPrefix}${encodeURIComponent(driveFileId)}`;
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
      await deleteGoogleDriveFile(accessToken, driveFileId);
    } catch {
      // A failed cleanup can be identified by its HaGeez-blog filename in Drive.
    }
    return NextResponse.json({ error: 'Image metadata could not be saved.' }, { status: 500 });
  }

  return NextResponse.json({ id: media.id, url: publicUrl }, { status: 201 });
}
