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

function plainText(message: string, status = 200) {
  return new NextResponse(message, {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      'Pragma': 'no-cache',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function GET(request: NextRequest) {
  if (request.nextUrl.origin !== GOOGLE_DRIVE_CONNECT_ORIGIN) {
    return plainText('Invalid callback host.', 404);
  }

  const suppliedState = request.nextUrl.searchParams.get('state');
  const cookieState = request.cookies.get(STATE_COOKIE)?.value;
  const responseError = request.nextUrl.searchParams.get('error');
  const code = request.nextUrl.searchParams.get('code');

  const clearStateCookie = (response: NextResponse) => {
    response.cookies.set(STATE_COOKIE, '', {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/api/admin/google-drive',
      maxAge: 0,
    });
    return response;
  };

  if (!suppliedState || !cookieState || suppliedState !== cookieState) {
    return clearStateCookie(plainText('Authorization state check failed. Start the connection again.', 400));
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return clearStateCookie(plainText('Your HaGeez admin session expired. Sign in and start again.', 401));
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return clearStateCookie(plainText('Only a HaGeez administrator can complete this connection.', 403));
  }

  if (responseError) {
    return clearStateCookie(plainText('Google authorization was not completed. You can safely close this page.', 400));
  }
  if (!code) {
    return clearStateCookie(plainText('Google did not return an authorization code.', 400));
  }

  const { env } = getCloudflareContext();
  const credentials = env as unknown as GoogleDriveEnvironment;
  if (!credentials.GOOGLE_DRIVE_CLIENT_ID || !credentials.GOOGLE_DRIVE_CLIENT_SECRET) {
    return clearStateCookie(plainText('Google Drive OAuth client credentials are not configured.', 503));
  }

  let tokenResponse: Response;
  try {
    tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: credentials.GOOGLE_DRIVE_CLIENT_ID,
        client_secret: credentials.GOOGLE_DRIVE_CLIENT_SECRET,
        redirect_uri: GOOGLE_DRIVE_REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    });
  } catch {
    return clearStateCookie(plainText('Google token exchange could not be reached. Please try again.', 502));
  }

  if (!tokenResponse.ok) {
    return clearStateCookie(plainText('Google rejected the authorization-code exchange. Check the OAuth client and redirect URI.', 502));
  }

  const tokens = await tokenResponse.json() as { refresh_token?: string };
  if (!tokens.refresh_token) {
    return clearStateCookie(plainText('Google did not return a refresh token. Start again and approve the requested access.', 502));
  }

  const response = clearStateCookie(plainText(
    'Google Drive authorization succeeded. Copy the refresh token below and save it directly as the Cloudflare Worker secret GOOGLE_DRIVE_REFRESH_TOKEN. Do not share it or commit it.\n\n' +
    tokens.refresh_token +
    '\n\nAfter saving the secret, close this page. This token is shown only in this response.'
  ));
  return response;
}
