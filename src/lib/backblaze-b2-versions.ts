import { b2Request, type B2StorageAccount } from '@/lib/backblaze-b2';

interface ObjectVersion {
  key: string;
  versionId: string;
}

interface VersionPage {
  versions: ObjectVersion[];
  truncated: boolean;
  nextKeyMarker: string | null;
  nextVersionIdMarker: string | null;
}

function decodeXml(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (entity, token: string) => {
    if (token === 'amp') return '&';
    if (token === 'lt') return '<';
    if (token === 'gt') return '>';
    if (token === 'quot') return '"';
    if (token === 'apos') return "'";
    if (token.startsWith('#x')) return String.fromCodePoint(Number.parseInt(token.slice(2), 16));
    if (token.startsWith('#')) return String.fromCodePoint(Number.parseInt(token.slice(1), 10));
    return entity;
  });
}

function tagValue(xml: string, tag: string): string | null {
  const match = xml.match(new RegExp('<' + tag + '>([\\s\\S]*?)</' + tag + '>'));
  return match?.[1] !== undefined ? decodeXml(match[1]) : null;
}

function parseVersionPage(xml: string, expectedKey: string): VersionPage {
  const versions: ObjectVersion[] = [];
  const entries = xml.match(/<(?:Version|DeleteMarker)>[\s\S]*?<\/(?:Version|DeleteMarker)>/g) ?? [];
  for (const entry of entries) {
    const key = tagValue(entry, 'Key');
    const versionId = tagValue(entry, 'VersionId');
    if (key === expectedKey && versionId !== null) versions.push({ key, versionId });
  }
  const truncated = tagValue(xml, 'IsTruncated') === 'true';
  return {
    versions,
    truncated,
    nextKeyMarker: tagValue(xml, 'NextKeyMarker'),
    nextVersionIdMarker: tagValue(xml, 'NextVersionIdMarker'),
  };
}

async function listAllVersions(
  env: Record<string, unknown>,
  account: B2StorageAccount,
  objectKey: string
): Promise<ObjectVersion[]> {
  const all: ObjectVersion[] = [];
  let keyMarker: string | null = null;
  let versionIdMarker: string | null = null;

  for (let pageNumber = 0; pageNumber < 100; pageNumber += 1) {
    const query: Record<string, string> = {
      versions: '',
      prefix: objectKey,
      'max-keys': '1000',
    };
    if (keyMarker !== null) query['key-marker'] = keyMarker;
    if (versionIdMarker !== null) query['version-id-marker'] = versionIdMarker;

    const response = await b2Request(
      env, account, 'GET', null, undefined, 'application/xml', query
    );
    if (!response.ok) throw new Error('B2 version listing failed.');
    const page = parseVersionPage(await response.text(), objectKey);
    all.push(...page.versions);

    if (!page.truncated) return all;
    if (!page.nextKeyMarker) throw new Error('B2 version listing returned an invalid pagination marker.');
    keyMarker = page.nextKeyMarker;
    versionIdMarker = page.nextVersionIdMarker;
  }
  throw new Error('B2 version listing exceeded the safety page limit.');
}

export async function hasAnyB2ObjectVersions(
  env: Record<string, unknown>,
  account: B2StorageAccount,
  objectKey: string
): Promise<boolean> {
  return (await listAllVersions(env, account, objectKey)).length > 0;
}

/**
 * Permanently removes every version and delete marker for one exact object key.
 * Capacity is released only after a fresh, complete version listing is empty.
 */
export async function deleteAllB2ObjectVersions(
  env: Record<string, unknown>,
  account: B2StorageAccount,
  objectKey: string
): Promise<void> {
  for (let pass = 0; pass < 5; pass += 1) {
    const versions = await listAllVersions(env, account, objectKey);
    if (versions.length === 0) return;

    for (const version of versions) {
      const deleted = await b2Request(
        env,
        account,
        'DELETE',
        objectKey,
        undefined,
        'application/octet-stream',
        { versionId: version.versionId }
      );
      if (!deleted.ok) throw new Error('B2 did not confirm deletion of every object version.');
    }
  }

  const remaining = await listAllVersions(env, account, objectKey);
  if (remaining.length !== 0) {
    throw new Error('B2 still reports object versions after deletion; storage remains reserved.');
  }
}
