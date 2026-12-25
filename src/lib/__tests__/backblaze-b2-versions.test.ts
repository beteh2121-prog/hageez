import { webcrypto } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { deleteAllB2ObjectVersions, hasAnyB2ObjectVersions } from '../backblaze-b2-versions';
import type { B2StorageAccount } from '../backblaze-b2';

const account: B2StorageAccount = {
  id: '00000000-0000-4000-8000-000000000001',
  alias: 'primary',
  bucket_name: 'hageez-primary-media',
  endpoint_url: 'https://s3.us-east-005.backblazeb2.com',
  region: 'us-east-005',
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  it('fails closed when a successful HTTP response is not a complete version-listing document', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(
      '<ListVersionsResult><Version><Key>blog/image.jpg</Key><VersionId>version-1</VersionId></Version></ListVersionsResult>',
      { status: 200 }
    ));
    vi.stubGlobal('fetch', fetchMock);

    await expect(hasAnyB2ObjectVersions({
      B2_PRIMARY_KEY_ID: 'test-key-id',
      B2_PRIMARY_APPLICATION_KEY: 'test-application-key',
    }, account, 'blog/image.jpg')).rejects.toThrow('IsTruncated');
  });

  it('fails closed when a version entry is missing its version ID', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(
      '<ListVersionsResult><IsTruncated>false</IsTruncated>' +
      '<Version><Key>blog/image.jpg</Key></Version></ListVersionsResult>',
      { status: 200 }
    ));
    vi.stubGlobal('fetch', fetchMock);

    await expect(hasAnyB2ObjectVersions({
      B2_PRIMARY_KEY_ID: 'test-key-id',
      B2_PRIMARY_APPLICATION_KEY: 'test-application-key',
    }, account, 'blog/image.jpg')).rejects.toThrow('without a key or version ID');
  });
});

describe('B2 version-aware deletion', () => {
  it('deletes every exact-key version and delete marker, then verifies absence', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(
        '<ListVersionsResult><IsTruncated>false</IsTruncated>' +
        '<Version><Key>blog/image.jpg</Key><VersionId>version-1</VersionId></Version>' +
        '<DeleteMarker><Key>blog/image.jpg</Key><VersionId>marker-2</VersionId></DeleteMarker>' +
        '<Version><Key>blog/image.jpg.backup</Key><VersionId>other-key</VersionId></Version>' +
        '</ListVersionsResult>',
        { status: 200 }
      ))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(
        '<ListVersionsResult><IsTruncated>false</IsTruncated></ListVersionsResult>',
        { status: 200 }
      ));
    vi.stubGlobal('fetch', fetchMock);

    await expect(deleteAllB2ObjectVersions({
      B2_PRIMARY_KEY_ID: 'test-key-id',
      B2_PRIMARY_APPLICATION_KEY: 'test-application-key',
    }, account, 'blog/image.jpg')).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenCalledTimes(4);
    const deletedVersions = fetchMock.mock.calls
      .filter((call) => (call[1] as RequestInit).method === 'DELETE')
      .map((call) => new URL(call[0] as string).searchParams.get('versionId'));
    expect(deletedVersions).toEqual(['version-1', 'marker-2']);
  });

  it('fails closed when B2 does not confirm deletion', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(
        '<ListVersionsResult><IsTruncated>false</IsTruncated>' +
        '<Version><Key>blog/image.jpg</Key><VersionId>version-1</VersionId></Version>' +
        '</ListVersionsResult>',
        { status: 200 }
      ))
      .mockResolvedValueOnce(new Response('AccessDenied', { status: 403 }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(deleteAllB2ObjectVersions({
      B2_PRIMARY_KEY_ID: 'test-key-id',
      B2_PRIMARY_APPLICATION_KEY: 'test-application-key',
    }, account, 'blog/image.jpg')).rejects.toThrow('B2 did not confirm deletion');
  });
});
