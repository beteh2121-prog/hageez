import { webcrypto } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import worker, { parseVersionListing } from './b2-smoke-test-worker';

const objectId = '123e4567-e89b-42d3-a456-426614174000';
const objectKey = `hageez-smoke-tests/${objectId}.txt`;
const env = {
  B2_SMOKE_KEY_ID: 'smoke-key-id',
  B2_SMOKE_APPLICATION_KEY: 'smoke-application-key',
  B2_SMOKE_TEST_TOKEN: 'diagnostic-test-token',
  B2_SMOKE_TEST_ENABLED: 'true',
};

function listing(entries: string, truncated = false): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
    <ListVersionsResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/">
      ${entries}
      <IsTruncated>${truncated}</IsTruncated>
    </ListVersionsResult>`;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('isolated B2 diagnostic cleanup', () => {
  it('parses object versions and delete markers with exact version IDs', () => {
    const parsed = parseVersionListing(listing(
      `<Version><Key>${objectKey}</Key><VersionId>version-one</VersionId></Version>
       <DeleteMarker><Key>${objectKey}</Key><VersionId>marker-two</VersionId></DeleteMarker>`
    ));

    expect(parsed).toEqual({
      versions: [
        { key: objectKey, versionId: 'version-one' },
        { key: objectKey, versionId: 'marker-two' },
      ],
      isTruncated: false,
    });
  });

  it('rejects malformed or truncated version-list responses', () => {
    expect(() => parseVersionListing('<Error><Message>denied</Message></Error>')).toThrow();
    expect(() => parseVersionListing(listing('', false).replace('</ListVersionsResult>', '')))
      .toThrow('incomplete version-list response');
    expect(() => parseVersionListing(listing(
      `<Version><Key>${objectKey}</Key></Version>`
    ))).toThrow('without its exact key and version ID');
    expect(parseVersionListing(listing('', true)).isTruncated).toBe(true);
  });

  it('deletes every exact version and delete marker, then verifies the prefix is empty', async () => {
    vi.stubGlobal('crypto', webcrypto);
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-25T10:20:30.000Z'));
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(listing(
        `<Version><Key>${objectKey}</Key><VersionId>version-one</VersionId></Version>
         <DeleteMarker><Key>${objectKey}</Key><VersionId>marker-two</VersionId></DeleteMarker>`
      )))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(listing('')));
    vi.stubGlobal('fetch', fetchMock);

    const response = await worker.fetch(new Request(
      `https://diagnostic.example/cleanup/${objectId}`,
      { method: 'POST', headers: { Authorization: 'Bearer diagnostic-test-token' } }
    ), env);
    const body = await response.json() as Record<string, unknown>;

    expect(response.status).toBe(200);
    expect(body).toMatchObject({ success: true, cleaned: true, id: objectId, deletedVersions: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    const deleteCalls = fetchMock.mock.calls.slice(1, 3);
    expect(deleteCalls.map((call) => (call[0] as URL).search)).toEqual([
      '?versionId=version-one',
      '?versionId=marker-two',
    ]);
    expect(deleteCalls.every((call) => (call[0] as URL).pathname === `/hageez-blog-media-primary/${objectKey}`)).toBe(true);
    expect((fetchMock.mock.calls[0]![0] as URL).search).toContain(`prefix=hageez-smoke-tests%2F${objectId}.txt`);
  });

  it('fails closed when a prefix listing contains a different key', async () => {
    vi.stubGlobal('crypto', webcrypto);
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(listing(
      '<Version><Key>hageez-smoke-tests/unrelated.txt</Key><VersionId>do-not-delete</VersionId></Version>'
    )));
    vi.stubGlobal('fetch', fetchMock);

    const response = await worker.fetch(new Request(
      `https://diagnostic.example/cleanup/${objectId}`,
      { method: 'POST', headers: { Authorization: 'Bearer diagnostic-test-token' } }
    ), env);

    expect(response.status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps the diagnostic disabled without contacting B2', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const response = await worker.fetch(
      new Request('https://diagnostic.example/write', { method: 'POST' }),
      { ...env, B2_SMOKE_TEST_ENABLED: 'false' }
    );

    expect(response.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
