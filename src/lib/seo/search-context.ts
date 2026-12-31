import type { PlanningContentType } from './keyword-planning';

/**
 * Shared search scope for intent, keyword evidence and SERP observations.
 * Market is intentionally separate from locale and language. This context
 * complements search-result-observation.ts; it does not define a second
 * observation record or duplicate SERP result fields.
 */
export type SearchDevice = 'all' | 'desktop' | 'mobile' | 'tablet';

export interface SearchContext {
  query: string;
  locale: string;
  language: string;
  market: string;
  device: SearchDevice;
  contentType: PlanningContentType;
}

const CONTENT_TYPES: readonly PlanningContentType[] = [
  'blog_article',
  'merchandise',
  'book',
  'ebook',
  'digital_download',
  'collection_category',
];

const DEVICES: readonly SearchDevice[] = ['all', 'desktop', 'mobile', 'tablet'];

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

/** Validates the common query scope without inferring or enriching user input. */
export function validateSearchContext(value: unknown): string[] {
  if (!isRecord(value)) return ['Search context must be an object.'];

  const errors: string[] = [];
  if (!hasText(value.query, 1, 500)) errors.push('Query must contain 1–500 characters.');
  if (!hasText(value.locale, 2, 255) || !isValidLocale(value.locale)) {
    errors.push('Locale must be a valid BCP-47 language tag.');
  }
  if (!hasText(value.language, 2, 80)) errors.push('Language must contain 2–80 characters.');
  if (!hasText(value.market, 2, 120)) {
    errors.push('Target market must contain 2–120 characters and is separate from locale.');
  }
  if (typeof value.device !== 'string' || !DEVICES.includes(value.device as SearchDevice)) {
    errors.push('Device must be all, desktop, mobile or tablet.');
  }
  if (
    typeof value.contentType !== 'string'
    || !CONTENT_TYPES.includes(value.contentType as PlanningContentType)
  ) {
    errors.push('Content type is not supported by the HaGeez planning contract.');
  }
  return errors;
}
