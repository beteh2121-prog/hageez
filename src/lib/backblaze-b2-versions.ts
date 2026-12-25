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
  // Reject malformed or unknown entities instead of silently changing a key.
  if (/&(?!(?:#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);)/i.test(value)) {
    throw new Error('B2 version listing contains malformed XML entities.');
  }

  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_entity, token: string) => {
    const normalized = token.toLowerCase();
    if (normalized === 'amp') return '&';
    if (normalized === 'lt') return '<';
    if (normalized === 'gt') return '>';
    if (normalized === 'quot') return '"';
    if (normalized === 'apos') return "'";
    const codePoint = normalized.startsWith('#x')
      ? Number.parseInt(normalized.slice(2), 16)
      : Number.parseInt(normalized.slice(1), 10);
    if (
      !Number.isInteger(codePoint) ||
      codePoint < 0 ||
      codePoint > 0x10ffff ||
      (codePoint >= 0xd800 && codePoint <= 0xdfff)
    ) {
      throw new Error('B2 version listing contains an invalid XML character reference.');
    }
    return String.fromCodePoint(codePoint);
  });
}

function tagValue(xml: string, tag: string): string | null {
  const matches = [...xml.matchAll(new RegExp('<' + tag + '>([\\s\\S]*?)</' + tag + '>', 'g'))];
  if (matches.length > 1) throw new Error('B2 version listing contains duplicate XML fields.');
  const value = matches[0]?.[1];
  return value !== undefined ? decodeXml(value) : null;
}

function parseVersionPage(xml: string, expectedKey: string): VersionPage {
  if (
    !/<ListVersionsResult(?:\\s[^>]*)?>/.test(xml) ||
    !/<\\/ListVersionsResult>/.test(xml)
  ) {
    throw new Error('B2 returned an invalid version-listing document.');
  }

  const truncatedValue = tagValue(xml, 'IsTruncated');
  if (truncatedValue !== 'true' && truncatedValue !== 'false') {
    throw new Error('B2 version listing omitted a valid IsTruncated field.');
  }

  const entries: ObjectVersion[] = [];
  const entryPattern = /<(Version|DeleteMarker)>([\\s\\S]*?)<\\/\\1>/g;
  const matches = [...xml.matchAll(entryPattern)];
  const openingTags = xml.match(/<(?:Version|DeleteMarker)>/g) ?? [];
  const closingTags = xml.match(/<\\/(?:Version|DeleteMarker)>/g) ?? [];
  if (openingTags.length !== matches.length || closingTags.length !== matches.length) {
    throw new Error('B2 version listing contains an incomplete version entry.');
  }

  for (const match of matches) {
    const entry = match[2];
    if (entry === undefined) throw new Error('B2 version listing contains an invalid version entry.');
    const key = tagValue(entry, 'Key');
    const versionId = tagValue(entry, 'VersionId');
    if (!key || !versionId) {
      throw new Error('B2 version listing contains a version without a key or version ID.');
    }
    if (key === expectedKey) entries.push({ key, versionId });
  }

  return {
    versions: entries,
    truncated: truncatedValue === 'true',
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
