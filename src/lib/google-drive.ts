export interface GoogleDriveEnvironment {
  GOOGLE_DRIVE_CLIENT_ID?: string;
  GOOGLE_DRIVE_CLIENT_SECRET?: string;
  GOOGLE_DRIVE_REFRESH_TOKEN?: string;
}

export const GOOGLE_DRIVE_REDIRECT_URI =
  'https://ethio-orthodox-store.beteh2121.workers.dev/api/admin/google-drive/callback';

export const GOOGLE_DRIVE_CONNECT_ORIGIN = 'https://ethio-orthodox-store.beteh2121.workers.dev';

export async function getGoogleDriveAccessToken(env: GoogleDriveEnvironment): Promise<string> {
  const { GOOGLE_DRIVE_CLIENT_ID, GOOGLE_DRIVE_CLIENT_SECRET, GOOGLE_DRIVE_REFRESH_TOKEN } = env;
  if (!GOOGLE_DRIVE_CLIENT_ID || !GOOGLE_DRIVE_CLIENT_SECRET || !GOOGLE_DRIVE_REFRESH_TOKEN) {
    throw new Error('Google Drive credentials are not configured.');
  }

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: GOOGLE_DRIVE_CLIENT_ID,
      client_secret: GOOGLE_DRIVE_CLIENT_SECRET,
      refresh_token: GOOGLE_DRIVE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });

  if (!response.ok) throw new Error('Google Drive authorization failed.');
  const result = await response.json() as { access_token?: string };
  if (!result.access_token) throw new Error('Google Drive did not return an access token.');
  return result.access_token;
}

export async function deleteGoogleDriveFile(accessToken: string, fileId: string): Promise<void> {
  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
    { method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!response.ok && response.status !== 404) {
    throw new Error('Google Drive cleanup failed.');
  }
}
