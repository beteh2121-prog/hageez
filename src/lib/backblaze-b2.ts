export interface B2StorageAccount {
  id: string;
  alias: string;
  bucket_name: string;
  endpoint_url: string;
  region: string;
}

export interface B2Credentials {
  keyId: string;
  applicationKey: string;
}

/**
 * A failure detected before fetch() is called. These errors are safe to
 * release from the reservation ledger because B2 could not have stored data.
 */
export class B2RequestPreparationError extends Error {
  constructor(message: string, public readonly accountSpecific: boolean) {
    super(message);
    this.name = 'B2RequestPreparationError';
  }
}

const encoder = new TextEncoder();
const EMPTY_SHA256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}

function bytesToHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  return bytesToHex(await crypto.subtle.digest('SHA-256', toArrayBuffer(bytes)));
}

async function hmacSha256(key: Uint8Array, message: string): Promise<Uint8Array> {
  const keyCopy = new Uint8Array(key.byteLength);
  keyCopy.set(key);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(keyCopy),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, toArrayBuffer(encoder.encode(message))));
}

async function deriveSigningKey(secret: string, dateStamp: string, region: string): Promise<Uint8Array> {
  const dateKey = await hmacSha256(encoder.encode(`AWS4${secret}`), dateStamp);
  const regionKey = await hmacSha256(dateKey, region);
  const serviceKey = await hmacSha256(regionKey, 's3');
  return hmacSha256(serviceKey, 'aws4_request');
}

/** Computes the final SigV4 signature for a canonical request. */
export async function signAwsV4CanonicalRequest(
  secret: string,
  dateStamp: string,
  region: string,
  amzDate: string,
  canonicalRequest: string
): Promise<string> {
  const scope = `${dateStamp}/${region}/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    scope,
    await sha256Hex(encoder.encode(canonicalRequest)),
  ].join('\n');
  const signingKey = await deriveSigningKey(secret, dateStamp, region);
  return bytesToHex(toArrayBuffer(await hmacSha256(signingKey, stringToSign)));
}

function getAccountCredentials(env: Record<string, unknown>, alias: string): B2Credentials {
  if (alias.length < 1 || alias.length > 30 || !/^[a-z]/.test(alias) || /[^a-z0-9]/.test(alias)) {
    throw new B2RequestPreparationError('The configured B2 storage account alias is invalid.', true);
  }
  const bindingAlias = alias.toUpperCase();
  const keyId = env[`B2_${bindingAlias}_KEY_ID`];
  const applicationKey = env[`B2_${bindingAlias}_APPLICATION_KEY`];

  if (typeof keyId !== 'string' || !keyId || typeof applicationKey !== 'string' || !applicationKey) {
    throw new B2RequestPreparationError(`B2 credentials are missing for storage account "${alias}".`, true);
  }
  return { keyId, applicationKey };
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(/[!'()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function canonicalQueryString(query: Record<string, string> = {}): string {
  return Object.entries(query)
    .map(([key, value]) => [encodeRfc3986(key), encodeRfc3986(value)] as const)
    .sort(([leftKey, leftValue], [rightKey, rightValue]) => {
      if (leftKey !== rightKey) return leftKey < rightKey ? -1 : 1;
      if (leftValue !== rightValue) return leftValue < rightValue ? -1 : 1;
      return 0;
    })
    .map(([key, value]) => `${key}=${value}`)
    .join('&');
}

function buildObjectUrl(
  account: B2StorageAccount,
  objectKey: string | null,
  query: Record<string, string> = {}
): URL {
  let endpoint: URL;
  try {
    endpoint = new URL(account.endpoint_url);
  } catch {
    throw new Error('The configured B2 endpoint URL is invalid.');
  }
  if (
    endpoint.protocol !== 'https:' ||
    endpoint.hostname !== `s3.${account.region}.backblazeb2.com` ||
    endpoint.port ||
    endpoint.username ||
    endpoint.password ||
    endpoint.search ||
    endpoint.hash
  ) {
    throw new Error('The configured B2 endpoint does not match its Backblaze region.');
  }
  const bucketName = account.bucket_name;
  const alphaNumeric = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const reservedPrefixes = ['b2-', 'xn--', 'sthree-', 'amzn-s3-demo-'];
  const reservedSuffixes = ['-s3alias', '--ol-s3', '.mrap', '--x-s3', '--table-s3'];
  if (
    bucketName.length < 6 ||
    bucketName.length > 63 ||
    !alphaNumeric.includes(bucketName.charAt(0)) ||
    !alphaNumeric.includes(bucketName.charAt(bucketName.length - 1)) ||
    /[^a-z0-9.-]/.test(bucketName) ||
    bucketName.includes('..') ||
    reservedPrefixes.some((prefix) => bucketName.startsWith(prefix)) ||
    reservedSuffixes.some((suffix) => bucketName.endsWith(suffix))
  ) {
    throw new Error('The configured B2 bucket name is invalid.');
  }
  if (
    objectKey !== null &&
    (!objectKey || objectKey.startsWith('/') ||
      objectKey.split('/').some((part) => !part || part === '.' || part === '..'))
  ) {
    throw new Error('The B2 object key is invalid.');
  }

  // A null key addresses the bucket itself (used only for version listing).
  // Preserve slash separators while encoding each object-key segment.
  const objectPath = objectKey === null
    ? `/${bucketName}/`
    : `/${bucketName}/${objectKey.split('/').map(encodeRfc3986).join('/')}`;
  const url = new URL(`${endpoint.origin}${objectPath}`);
  const canonicalQuery = canonicalQueryString(query);
  if (canonicalQuery) url.search = canonicalQuery;
  return url;
}

/**
 * Signs a single S3-compatible request using AWS Signature Version 4.
 * The application key is only read from Cloudflare Worker secret bindings.
 *
 * All validation and signing completes before fetch() is called. A rejected
 * promise from fetch() is therefore an ambiguous network outcome and must
 * retain its capacity reservation.
 */
export async function b2Request(
  env: Record<string, unknown>,
  account: B2StorageAccount,
  method: 'GET' | 'HEAD' | 'PUT' | 'DELETE',
  objectKey: string | null,
  body?: Uint8Array,
  mimeType = 'application/octet-stream',
  queryParams: Record<string, string> = {}
): Promise<Response> {
  let credentials: B2Credentials;
  let url: URL;
  try {
    credentials = getAccountCredentials(env, account.alias);
    url = buildObjectUrl(account, objectKey, queryParams);
  } catch (error) {
    if (error instanceof B2RequestPreparationError) throw error;
    throw new B2RequestPreparationError('The B2 account configuration is invalid.', true);
  }

  let headers: Headers;
  try {
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const payloadHash = body ? await sha256Hex(body) : EMPTY_SHA256;
    const contentType = mimeType.trim().toLowerCase();

    const canonicalHeaders =
      `content-type:${contentType}\n` +
      `host:${url.host}\n` +
      `x-amz-content-sha256:${payloadHash}\n` +
      `x-amz-date:${amzDate}\n`;
    const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';
    const canonicalRequest = [
      method,
      url.pathname,
      url.search.slice(1),
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join('\n');

    const scope = `${dateStamp}/${account.region}/s3/aws4_request`;
    const signature = await signAwsV4CanonicalRequest(
      credentials.applicationKey,
      dateStamp,
      account.region,
      amzDate,
      canonicalRequest
    );

    headers = new Headers({
      'Content-Type': contentType,
      'X-Amz-Content-Sha256': payloadHash,
      'X-Amz-Date': amzDate,
      Authorization: `AWS4-HMAC-SHA256 Credential=${credentials.keyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    });
  } catch {
    throw new B2RequestPreparationError('The B2 request could not be signed in this Worker.', false);
  }

  const requestInit: RequestInit = { method, headers };
  if ((method === 'PUT' || method === 'DELETE') && body) {
    requestInit.body = toArrayBuffer(body);
  }
  // Keep fetch outside the preparation try/catch: failures here are ambiguous.
  return fetch(url, requestInit);
}

export function getB2Environment(env: unknown): Record<string, unknown> {
  if (typeof env !== 'object' || env === null) {
    throw new Error('Cloudflare Worker environment is unavailable.');
  }
  return env as Record<string, unknown>;
}
