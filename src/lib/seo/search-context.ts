import type { PlanningContentType } from './keyword-planning';

export type SearchDevice = 'all' | 'desktop' | 'mobile';

export type SearchResultFormat =
  | 'organic'
  | 'featured_snippet'
  | 'people_also_ask'
  | 'local_pack'
  | 'shopping'
  | 'image'
  | 'video'
  | 'knowledge_panel'
  | 'other';

export type SearchObservationSource =
  | { kind: 'manual'; actorId: string }
  | { kind: 'provider'; providerName: string; providerVersion: string };

/**
 * Explicit search context. Target market is intentionally separate from
 * locale, language and audience: those fields answer different questions.
 */
export interface SearchContext {
  query: string;
  locale: string;
  language: string;
  targetMarket: string;
  device: SearchDevice;
  contentType: PlanningContentType;
}

/**
 * A normalized, provenance-bearing observation about one result format.
 * This contract does not fetch SERPs, store raw page content or imply that a
 * provider has been selected. Provider adapters can map into it later.
 */
export interface SearchObservation {
  context: SearchContext;
  retrievedAt: string;
  sampleSize: number;
  resultFormat: SearchResultFormat;
  canonicalUrl: string;
  source: SearchObservationSource;
}

const CONTENT_TYPES: readonly PlanningContentType[] = [
  'blog_article',
  'merchandise',
  'book',
  'ebook',
  'digital_download',
  'collection_category',
];

const DEVICES: readonly SearchDevice[] = ['all', 'desktop', 'mobile'];

const RESULT_FORMATS: readonly SearchResultFormat[] = [
  'organic',
  'featured_snippet',
  'people_also_ask',
  'local_pack',
  'shopping',
  'image',
  'video',
  'knowledge_panel',
  'other',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasText(value: unknown, min: number, max: number): value is string {
  return typeof value === 'string' && value.trim().length >= min && value.length <= max;
}

function isValidLocale(value: string): boolean {
  try {
    return Intl.getCanonicalLocales(value).length === 1;
  } catch {
    return false;
  }
}

function isValidTimestamp(value: unknown): value is string {
  if (
    typeof value !== 'string'
    || !/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?(?:Z|[+-]\\d{2}:\\d{2})$/i.test(value)
    || !Number.isFinite(Date.parse(value))
  ) return false;

  const datePart = value.slice(0, 10);
  const parsedDate = new Date(`${datePart}T00:00:00.000Z`);
  return parsedDate.toISOString().slice(0, 10) === datePart;
}

function isSafeHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:')
      && Boolean(url.hostname)
      && !url.username
      && !url.password;
  } catch {
    return false;
  }
}

export function validateSearchContext(value: unknown): string[] {
  if (!isRecord(value)) return ['Search context must be an object.'];

  const errors: string[] = [];
  if (!hasText(value.query, 1, 500)) errors.push('Query must contain 1–500 characters.');
  if (!hasText(value.locale, 2, 35) || !isValidLocale(value.locale)) {
    errors.push('Locale must be a valid BCP-47-style language tag.');
  }
  if (!hasText(value.language, 2, 80)) errors.push('Language must contain 2–80 characters.');
  if (!hasText(value.targetMarket, 2, 120)) {
    errors.push('Target market must contain 2–120 characters and is separate from locale.');
  }
  if (typeof value.device !== 'string' || !DEVICES.includes(value.device as SearchDevice)) {
    errors.push('Device must be all, desktop or mobile.');
  }
  if (
    typeof value.contentType !== 'string'
    || !CONTENT_TYPES.includes(value.contentType as PlanningContentType)
  ) {
    errors.push('Content type is not supported by the HaGeez planning contract.');
  }
  return errors;
}

export function validateSearchObservation(value: unknown): string[] {
  if (!isRecord(value)) return ['Search observation must be an object.'];

  const errors = validateSearchContext(value.context).map((error) => `Context: ${error}`);
  if (!isValidTimestamp(value.retrievedAt)) {
    errors.push('Retrieval time must be a valid ISO timestamp with a real calendar date.');
  }
  if (!Number.isSafeInteger(value.sampleSize) || (value.sampleSize as number) < 1) {
    errors.push('Sample size must be a positive safe integer.');
  }
  if (
    typeof value.resultFormat !== 'string'
    || !RESULT_FORMATS.includes(value.resultFormat as SearchResultFormat)
  ) {
    errors.push('Search result format is not supported.');
  }
  if (!isSafeHttpUrl(value.canonicalUrl)) {
    errors.push('Canonical URL must be a valid HTTP(S) URL without embedded credentials.');
  }

  if (!isRecord(value.source)) {
    errors.push('Observation source provenance is required.');
  } else if (value.source.kind === 'manual') {
    if (!hasText(value.source.actorId, 1, 128)) {
      errors.push('Manual observations must identify the editor who captured them.');
    }
  } else if (value.source.kind === 'provider') {
    if (!hasText(value.source.providerName, 1, 120)) {
      errors.push('Provider observations must identify the provider.');
    }
    if (!hasText(value.source.providerVersion, 1, 80)) {
      errors.push('Provider observations must identify the adapter or API version.');
    }
  } else {
    errors.push('Observation source kind must be manual or provider.');
  }

  return errors;
}
