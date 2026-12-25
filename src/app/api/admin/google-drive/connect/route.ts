import { getCloudflareContext } from '@opennextjs/cloudflare';
import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  GOOGLE_DRIVE_CONNECT_ORIGIN,
  GOOGLE_DRIVE_REDIRECT_URI,
  type GoogleDriveEnvironment,
} from '@/lib/google-drive';

export const dynamic = 'force-dynamic';

const STATE_COOKIE = 'hageez_google_drive_oauth_state';
const STATE_MAX_AGE_SECONDS = 10 * 60;

export async function GET(request: NextRequest) {
  if (request.nextUrl.origin !== GOOGLE_DRIVE_CONNECT_ORIGIN) {
    return new NextResponse('Google Drive authorization is only available on the production site.', { status: 404 });
  }

  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return new NextResponse('Sign in to the HaGeez admin account first.', { status: 401 });

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return new NextResponse('Only a HaGeez administrator can connect Google Drive.', { status: 403 });
  }

  const { env } = getCloudflareContext();
  const credentials = env as unknown as GoogleDriveEnvironment;
  if (!credentials.GOOGLE_DRIVE_CLIENT_ID || !credentials.GOOGLE_DRIVE_CLIENT_SECRET) {
    return new NextResponse('Google Drive Client ID and Client Secret are not configured.', { status: 503 });
  }

  const stateBytes = crypto.getRandomValues(new Uint8Array(32));
  const state = Array.from(stateBytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  const authorizationUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authorizationUrl.search = new URLSearchParams({
    client_id: credentials.GOOGLE_DRIVE_CLIENT_ID,
    redirect_uri: GOOGLE_DRIVE_REDIRECT_URI,
    response_type: 'code',
    scope: 'https://www.googleapis.com/auth/drive.file',
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    state,
  }).toString();

  const response = NextResponse.redirect(authorizationUrl);
  response.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/api/admin/google-drive',
    maxAge: STATE_MAX_AGE_SECONDS,
  });
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}
