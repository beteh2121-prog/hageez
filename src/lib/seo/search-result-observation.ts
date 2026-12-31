/**
 * Manual-first, provider-neutral search-result observation records.
 *
 * These records preserve supplied observations and their context. This module
 * does not fetch search results, crawl pages, infer rankings, or estimate metrics.
 */

export type SearchResultSourceType = 'editor-entered' | 'provider-result';
export type SearchResultVerificationStatus = 'unverified' | 'verified' | 'rejected';
export type SearchResultDevice = 'desktop' | 'mobile' | 'tablet';
export type SearchResultType =
  | 'organic'
  | 'sponsored'
  | 'local'
  | 'video'
  | 'image'
  | 'shopping'
  | 'featured-snippet'
  | 'people-also-ask'
  | 'knowledge-panel'
  | 'other';

export interface SearchResultObservation {
  query: string;
  locale: string;
  market: string;
  device: SearchResultDevice;
  observedAt: string;
  sourceType: SearchResultSourceType;
  providerName?: string | null;
  position: number;
  resultType: SearchResultType;
  title: string;
  resultUrl?: string | null;
  domain?: string | null;
  /** Short observation excerpt only; do not store copied page content here. */
  snippet?: string | null;
  verificationStatus: SearchResultVerificationStatus;
  verifiedBy?: string | null;
  editorialNote?: string | null;
}

function isNonEmpty(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidTimestamp(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value) || !Number.isFinite(Date.parse(value))) {
    return false;
  }
  const datePart = value.slice(0, 10);
  const parsedDate = new Date(`${datePart}T00:00:00.000Z`);
  return Number.isFinite(parsedDate.getTime())
    && parsedDate.toISOString().slice(0, 10) === datePart;
}

function isSafeHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === 'https:' || url.protocol === 'http:')
      && !url.username
      && !url.password;
  } catch {
    return false;
  }
}

/** Returns validation messages without changing or enriching the observation. */
export function validateSearchResultObservation(
  record: SearchResultObservation,
): string[] {
  const errors: string[] = [];

  if (!isNonEmpty(record.query) || record.query.trim().length > 500) {
    errors.push('Query must contain 1–500 characters.');
  }
  if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(record.locale)) {
    errors.push('Locale must be a valid-looking BCP-47 language tag.');
  }
  if (!isNonEmpty(record.market)) errors.push('Market scope is required.');
  if (!['desktop', 'mobile', 'tablet'].includes(record.device)) {
    errors.push('Observation device must be desktop, mobile or tablet.');
  }
  if (!['editor-entered', 'provider-result'].includes(record.sourceType)) {
    errors.push('Observation source type is not supported.');
  }
  if (![
    'organic', 'sponsored', 'local', 'video', 'image', 'shopping',
    'featured-snippet', 'people-also-ask', 'knowledge-panel', 'other',
  ].includes(record.resultType)) {
    errors.push('Observation result type is not supported.');
  }
  if (!['unverified', 'verified', 'rejected'].includes(record.verificationStatus)) {
    errors.push('Observation verification status is not supported.');
  }
  if (!isValidTimestamp(record.observedAt)) {
    errors.push('Observed-at must be a valid ISO timestamp.');
  }
  if (!Number.isInteger(record.position) || record.position < 1 || record.position > 100) {
    errors.push('Result position must be an integer from 1 to 100.');
  }
  if (!isNonEmpty(record.title) || record.title.trim().length > 300) {
    errors.push('Result title must contain 1–300 characters.');
  }
  if (record.resultUrl && !isSafeHttpUrl(record.resultUrl)) {
    errors.push('Result URL must be a valid HTTP(S) URL without embedded credentials.');
  }
  if (record.domain && (record.domain.trim().length > 253 || /[\s/@]/.test(record.domain))) {
    errors.push('Domain must be a hostname without a path, credentials or whitespace.');
  }
  if (record.snippet && record.snippet.length > 500) {
    errors.push('Observation snippet must not exceed 500 characters.');
  }
  if (record.sourceType === 'provider-result' && !isNonEmpty(record.providerName)) {
    errors.push('Provider-result observations must identify their provider.');
  }
  if (record.verificationStatus === 'verified' && !isNonEmpty(record.verifiedBy)) {
    errors.push('Verified observations must identify the reviewer.');
  }

  return errors;
}
