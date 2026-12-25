import { webcrypto } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  b2Request,
  getB2Environment,
  signAwsV4CanonicalRequest,
  type B2StorageAccount,
} from './b2-smoke-test-client';

const account: B2StorageAccount = {
  id: '00000000-0000-4000-8000-000000000001',
  alias: 'smoke',
  bucket_name: 'hageez-blog-media-primary',
  endpoint_url: 'https://s3.us-east-005.backblazeb2.com',
  region: 'us-east-005',
};

const credentials = {
  B2_SMOKE_KEY_ID: 'test-key-id',
  B2_SMOKE_APPLICATION_KEY: 'test-application-key',
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('Backblaze B2 request preparation', () => {
  it('rejects a missing account secret before making a network request', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(b2Request({}, account, 'GET', 'blog/image.jpg'))
      .rejects.toMatchObject({
        name: 'B2RequestPreparationError',
        accountSpecific: true,
      });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects an endpoint that does not match the configured B2 region before fetch', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(b2Request(credentials, {
      ...account,
      endpoint_url: 'https://example.com',
    }, 'GET', 'blog/image.jpg')).rejects.toMatchObject({
      name: 'B2RequestPreparationError',
      accountSpecific: true,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects an invalid object key before making a network request', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(b2Request(credentials, account, 'GET', '../private.jpg'))
      .rejects.toMatchObject({ accountSpecific: true });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('matches the official AWS S3 Signature V4 header-authentication example', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const canonicalRequest = [
      'PUT',
      '/test%24file.text',
      '',
      'date:Fri, 24 May 2013 00:00:00 GMT',
      'host:examplebucket.s3.amazonaws.com',
      'x-amz-content-sha256:44ce7dd67c959e0d3524ffac1771dfbba87d2b6b4b4e99e42034a8b803f8b072',
      'x-amz-date:20130524T000000Z',
      'x-amz-storage-class:REDUCED_REDUNDANCY',
      '',
      'date;host;x-amz-content-sha256;x-amz-date;x-amz-storage-class',
      '44ce7dd67c959e0d3524ffac1771dfbba87d2b6b4b4e99e42034a8b803f8b072',
    ].join('\n');

    await expect(signAwsV4CanonicalRequest(
      'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
      '20130524',
      'us-east-1',
      '20130524T000000Z',
      canonicalRequest
    )).resolves.toBe('98ad721746da40c64f1a55b78f14c238d841ea1380cd77a1b5971af0ece108bd');
  });

  it('creates an AWS Signature V4 authorization header for a valid PUT', async () => {
    vi.stubGlobal('crypto', webcrypto);
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-25T10:20:30.000Z'));
    const fetchMock = vi.fn().mockResolvedValue({ ok: true } as Response);
    vi.stubGlobal('fetch', fetchMock);

    const body = new TextEncoder().encode('hello');
    await b2Request(credentials, account, 'PUT', "blog/test image!'()*?.jpg", body, 'image/jpeg');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [requestUrl, requestInit] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
    const headers = new Headers(requestInit.headers);

    expect(requestUrl.hostname).toBe('s3.us-east-005.backblazeb2.com');
    expect(requestUrl.pathname).toBe('/hageez-blog-media-primary/blog/test%20image%21%27%28%29%2A%3F.jpg');
    expect(headers.get('X-Amz-Date')).toBe('20261225T102030Z');
    expect(headers.get('X-Amz-Content-Sha256'))
      .toBe('2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
    expect(headers.get('Authorization')).toBe(
      'AWS4-HMAC-SHA256 Credential=test-key-id/20261225/us-east-005/s3/aws4_request, ' +
      'SignedHeaders=content-type;host;x-amz-content-sha256;x-amz-date, ' +
      'Signature=6bcaefa43cf844d8755405f5db3931f4ba12894c0c766ec244ac9b3e0c2e0c1b'
    );
    expect(requestInit.method).toBe('PUT');
  });

  it('signs bucket-level version listing and exact-version deletion query parameters', async () => {
    vi.stubGlobal('crypto', webcrypto);
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-25T10:20:30.000Z'));
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
    const smokeAccount = { ...account, alias: 'smoke' };
    const smokeCredentials = {
      B2_SMOKE_KEY_ID: 'smoke-key-id',
      B2_SMOKE_APPLICATION_KEY: 'smoke-application-key',
    };

    await b2Request(
      smokeCredentials,
      smokeAccount,
      'GET',
      null,
      undefined,
      'application/xml',
      { versions: 'null', prefix: 'hageez-smoke-tests/123.txt', 'max-keys': '1000' }
    );
    const [listUrl, listInit] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
    expect(listInit.method).toBe('GET');
    expect(listUrl.pathname).toBe('/hageez-blog-media-primary/');
    expect(listUrl.search).toBe('?max-keys=1000&prefix=hageez-smoke-tests%2F123.txt&versions=null');
    expect(new Headers(listInit.headers).get('Authorization')).toContain('Credential=smoke-key-id/');

    await b2Request(
      smokeCredentials,
      smokeAccount,
      'DELETE',
      'hageez-smoke-tests/123.txt',
      undefined,
      'application/octet-stream',
      { versionId: '4_version-id_example' }
    );
    const [deleteUrl, deleteInit] = fetchMock.mock.calls[1] as unknown as [URL, RequestInit];
    expect(deleteInit.method).toBe('DELETE');
    expect(deleteUrl.pathname).toBe('/hageez-blog-media-primary/hageez-smoke-tests/123.txt');
    expect(deleteUrl.search).toBe('?versionId=4_version-id_example');
    expect(new Headers(deleteInit.headers).get('Authorization')).toContain('Credential=smoke-key-id/');
  });

  it('keeps fetch/network failures distinguishable from preflight failures', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('network unavailable'));
    vi.stubGlobal('fetch', fetchMock);

    await expect(b2Request(credentials, account, 'GET', 'blog/image.jpg'))
      .rejects.toThrow('network unavailable');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('validates the Worker environment object', () => {
    expect(getB2Environment({ B2_SMOKE_KEY_ID: 'present' })).toEqual({
      B2_SMOKE_KEY_ID: 'present',
    });
    expect(() => getB2Environment(null)).toThrow('Cloudflare Worker environment is unavailable.');
  });
});
