/**
 * Manual-first, provider-neutral keyword evidence and metric provenance.
 *
 * Records describe supplied evidence only. This module does not fetch URLs,
 * infer metrics, validate provider claims, or persist data.
 */

export type KeywordEvidenceSourceType =
  | 'editor-entered'
  | 'first-party'
  | 'provider-result'
  | 'model-discovered-candidate';

export type EvidenceVerificationStatus = 'unverified' | 'verified' | 'rejected';

export interface KeywordEvidenceRecord {
  keyword: string;
  sourceType: KeywordEvidenceSourceType;
  verificationStatus: EvidenceVerificationStatus;
  sourceUrl?: string | null;
  title?: string | null;
  domain?: string | null;
  retrievedAt?: string | null;
  publishedAt?: string | null;
  excerpt?: string | null;
  editorialNote?: string | null;
  providerName?: string | null;
  verifiedBy?: string | null;
}

export type KeywordMetricType =
  | 'search_volume'
  | 'keyword_difficulty'
  | 'cpc'
  | 'competition'
  | 'impressions'
  | 'clicks';

export type KeywordMetricStatus =
  | 'observed'
  | 'provider-reported'
  | 'estimated'
  | 'unavailable';

export type KeywordDevice = 'desktop' | 'mobile' | 'tablet' | 'all';

export interface KeywordMetricRecord {
  keyword: string;
  metricType: KeywordMetricType;
  /** Null is mandatory when status is unavailable; zero is a valid measured value. */
  value: number | null;
  unit: string;
  status: KeywordMetricStatus;
  capturedAt: string;
  locale: string;
  market: string;
  device: KeywordDevice;
  /** Stable reference to a separately recorded evidence item. */
  evidenceRef?: string | null;
  providerName?: string | null;
  methodology?: string | null;
  notes?: string | null;
}

function isNonEmpty(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidTimestamp(value: string | null | undefined): boolean {
  return typeof value === 'string'
    && /^\d{4}-\d{2}-\d{2}T/.test(value)
    && Number.isFinite(Date.parse(value));
}

function isValidDateOnly(value: string): boolean {
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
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

/** Returns actionable validation messages without modifying the supplied record. */
export function validateKeywordEvidenceRecord(
  record: KeywordEvidenceRecord,
): string[] {
  const errors: string[] = [];

  if (!isNonEmpty(record.keyword) || record.keyword.trim().length > 200) {
    errors.push('Keyword must contain 1–200 characters.');
  }
  if (record.sourceUrl && !isSafeHttpUrl(record.sourceUrl)) {
    errors.push('Source URL must be a valid HTTP(S) URL without embedded credentials.');
  }
  if (record.retrievedAt && !isValidTimestamp(record.retrievedAt)) {
    errors.push('Retrieved-at must be a valid ISO timestamp.');
  }
  if (record.publishedAt && !/^\d{4}-\d{2}-\d{2}$/.test(record.publishedAt)) {
    errors.push('Published-at must use YYYY-MM-DD format.');
  }
  if (record.sourceType === 'provider-result' && !isNonEmpty(record.providerName)) {
    errors.push('Provider-result evidence must identify its provider.');
  }
  if (record.verificationStatus === 'verified' && !isNonEmpty(record.verifiedBy)) {
    errors.push('Verified evidence must identify the reviewer.');
  }

  return errors;
}

/** Validates provenance and scope; it never supplies or estimates a metric value. */
export function validateKeywordMetricRecord(
  record: KeywordMetricRecord,
): string[] {
  const errors: string[] = [];

  if (!isNonEmpty(record.keyword) || record.keyword.trim().length > 200) {
    errors.push('Keyword must contain 1–200 characters.');
  }
  if (!isNonEmpty(record.unit)) errors.push('Metric unit is required.');
  if (!isValidTimestamp(record.capturedAt)) {
    errors.push('Captured-at must be a valid ISO timestamp.');
  }
  if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(record.locale)) {
    errors.push('Locale must be a valid-looking BCP-47 language tag.');
  }
  if (!isNonEmpty(record.market)) errors.push('Market scope is required.');

  if (record.status === 'unavailable') {
    if (record.value !== null) {
      errors.push('Unavailable metrics must have a null value, not a placeholder number.');
    }
  } else {
    if (typeof record.value !== 'number' || !Number.isFinite(record.value) || record.value < 0) {
      errors.push('Available metrics must contain a finite, non-negative numeric value.');
    }
    if (!isNonEmpty(record.evidenceRef)) {
      errors.push('Available metrics must reference a recorded evidence item.');
    }
  }

  if (record.status === 'provider-reported' && !isNonEmpty(record.providerName)) {
    errors.push('Provider-reported metrics must identify the provider.');
  }
  if (record.status === 'estimated' && !isNonEmpty(record.methodology)) {
    errors.push('Estimated metrics must disclose the estimation methodology.');
  }

  return errors;
}
