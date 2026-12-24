/**
 * Single source of truth for "is this digital item an ebook or a download?".
 * Priority: explicit tag/collection from the source > file extension > name keywords > fallback.
 * Pure function: no network, easy to test.
 */

export type DigitalKind = 'ebook' | 'download';

export interface ClassifyInput {
  name?: string | null;
  /** Fourthwall collection slugs, Gumroad tags, etc. */
  tags?: readonly string[] | null;
  /** File names or URLs that carry an extension. */
  fileNames?: readonly (string | null | undefined)[] | null;
}

const EBOOK_TAGS = ['ebook', 'ebooks', 'e-book', 'e-books', 'book', 'books'];
const DOWNLOAD_TAGS = [
  'download', 'downloads', 'template', 'templates', 'spreadsheet', 'spreadsheets',
  'excel', 'worksheet', 'worksheets', 'printable', 'printables', 'resource', 'resources',
];

const EBOOK_EXTENSIONS = ['pdf', 'epub', 'mobi'];
const DOWNLOAD_EXTENSIONS = ['xlsx', 'xls', 'xlsm', 'csv', 'ods', 'docx', 'doc', 'pptx', 'ppt', 'zip'];

const DOWNLOAD_NAME_PATTERN = /\b(tracker|template|excel|xlsx|spreadsheet|worksheet|budget|checklist|planner|calculator)\b/i;
const EBOOK_NAME_PATTERN = /\b(e-?book|epub)\b/i;

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function extensionOf(fileName: string): string | null {
  const clean = fileName.split('?')[0]?.split('#')[0] ?? '';
  const dot = clean.lastIndexOf('.');
  return dot === -1 ? null : clean.slice(dot + 1).toLowerCase();
}

export function classifyDigital(input: ClassifyInput, fallback: DigitalKind = 'download'): DigitalKind {
  const tags = (input.tags ?? []).map(normalize);

  // 1. Explicit label from the source always wins. "download" beats "ebook" if both exist.
  if (tags.some((tag) => DOWNLOAD_TAGS.includes(tag))) return 'download';
  if (tags.some((tag) => EBOOK_TAGS.includes(tag))) return 'ebook';

  // 2. File extensions.
  const extensions = (input.fileNames ?? [])
    .filter((file): file is string => Boolean(file))
    .map(extensionOf)
    .filter((ext): ext is string => ext !== null);
  if (extensions.some((ext) => DOWNLOAD_EXTENSIONS.includes(ext))) return 'download';
  if (extensions.some((ext) => EBOOK_EXTENSIONS.includes(ext))) return 'ebook';

  // 3. Name keywords.
  const name = input.name ?? '';
  if (DOWNLOAD_NAME_PATTERN.test(name)) return 'download';
  if (EBOOK_NAME_PATTERN.test(name)) return 'ebook';

  // 4. Caller decides (default: download, so a spreadsheet never lands in Ebooks).
  return fallback;
}
