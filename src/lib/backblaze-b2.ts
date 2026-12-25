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

function getAccountCredentials(env: Record<string, unknown>, alias: string): B2Credentials {
  if (alias.length < 1 || alias.length > 30 || !/^[a-z]/.test(alias) || /[^a-z0-9]/.test(alias)) {
    throw new Error('The configured B2 storage account alias is invalid.');
  }
  const bindingAlias = alias.toUpperCase().replace(/[^A-Z0-9]/g, '_');
  const keyId = env[`B2_${bindingAlias}_KEY_ID`];
  const applicationKey = env[`B2_${bindingAlias}_APPLICATION_KEY`];

  if (typeof keyId !== 'string' || !keyId || typeof applicationKey !== 'string' || !applicationKey) {
    throw new Error(`B2 credentials are missing for storage account "${alias}".`);
  }
  return { keyId, applicationKey };
}

function buildObjectUrl(account: B2StorageAccount, objectKey: string): URL {
  const endpoint = new URL(account.endpoint_url);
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
  if (!objectKey || objectKey.startsWith('/') || objectKey.split('/').some((part) => !part || part === '.' || part === '..')) {
    throw new Error('The B2 object key is invalid.');
  }

  endpoint.pathname = `/${account.bucket_name}/${objectKey.split('/').map(encodeURIComponent).join('/')}`;
  endpoint.search = '';
  return endpoint;
}

/**
 * Signs a single S3-compatible request using AWS Signature Version 4.
 * The application key is only read from Cloudflare Worker secret bindings.
 */
export async function b2Request(
  env: Record<string, unknown>,
  account: B2StorageAccount,
  method: 'GET' | 'PUT',
  objectKey: string,
  body?: Uint8Array,
  mimeType = 'application/octet-stream'
): Promise<Response> {
  const credentials = getAccountCredentials(env, account.alias);
  const url = buildObjectUrl(account, objectKey);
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
    '',
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const scope = `${dateStamp}/${account.region}/s3/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    scope,
    await sha256Hex(encoder.encode(canonicalRequest)),
  ].join('\n');
  const signingKey = await deriveSigningKey(credentials.applicationKey, dateStamp, account.region);
  const signingCryptoKey = await crypto.subtle.importKey(
    'raw',
    toArrayBuffer(signingKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = bytesToHex(await crypto.subtle.sign(
    'HMAC',
    signingCryptoKey,
    toArrayBuffer(encoder.encode(stringToSign))
  ));

  const headers = new Headers({
    'Content-Type': contentType,
    'X-Amz-Content-Sha256': payloadHash,
    'X-Amz-Date': amzDate,
    Authorization: `AWS4-HMAC-SHA256 Credential=${credentials.keyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  });

  const requestInit: RequestInit = { method, headers };
  if (method === 'PUT' && body) {
    requestInit.body = toArrayBuffer(body);
  }
  return fetch(url, requestInit);
}

export function getB2Environment(env: unknown): Record<string, unknown> {
  if (typeof env !== 'object' || env === null) {
    throw new Error('Cloudflare Worker environment is unavailable.');
  }
  return env as Record<string, unknown>;
}
