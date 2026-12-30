import { describe, expect, it } from 'vitest';
import {
  validateKeywordEvidenceRecord,
  validateKeywordMetricRecord,
  type KeywordEvidenceRecord,
  type KeywordMetricRecord,
} from '@/lib/seo/keyword-evidence';

const validEvidence: KeywordEvidenceRecord = {
  keyword: 'Ethiopian Orthodox study book',
  sourceType: 'editor-entered',
  verificationStatus: 'unverified',
  sourceUrl: 'https://example.org/research',
  title: 'Research reference',
  retrievedAt: '2026-12-30T09:00:00.000Z',
  publishedAt: '2026-12-01',
};

const validMetric: KeywordMetricRecord = {
  keyword: 'Ethiopian Orthodox study book',
  metricType: 'search_volume',
  value: 0,
  unit: 'searches/month',
  status: 'provider-reported',
  capturedAt: '2026-12-30T09:00:00.000Z',
  locale: 'en-ET',
  market: 'ET',
  device: 'all',
  evidenceRef: 'evidence-001',
  providerName: 'Example provider',
};

describe('validateKeywordEvidenceRecord', () => {
  it('accepts complete manual evidence without requiring a provider', () => {
    expect(validateKeywordEvidenceRecord(validEvidence)).toEqual([]);
  });

  it('requires provider identity and reviewer identity when applicable', () => {
    expect(validateKeywordEvidenceRecord({
      ...validEvidence,
      sourceType: 'provider-result',
      providerName: ' ',
    })).toContain('Provider-result evidence must identify its provider.');

    expect(validateKeywordEvidenceRecord({
      ...validEvidence,
      verificationStatus: 'verified',
      verifiedBy: ' ',
    })).toContain('Verified evidence must identify the reviewer.');
  });

  it('rejects unsafe URL schemes and embedded URL credentials', () => {
    expect(validateKeywordEvidenceRecord({
      ...validEvidence,
      sourceUrl: 'javascript:alert(1)',
    })).toContain('Source URL must be a valid HTTP(S) URL without embedded credentials.');

    expect(validateKeywordEvidenceRecord({
      ...validEvidence,
      sourceUrl: 'https://user:pass@example.org/path',
    })).toContain('Source URL must be a valid HTTP(S) URL without embedded credentials.');
  });

  it('rejects malformed timestamps and publication dates', () => {
    const errors = validateKeywordEvidenceRecord({
      ...validEvidence,
      retrievedAt: 'yesterday',
      publishedAt: 'December 1, 2026',
    });

    expect(errors).toContain('Retrieved-at must be a valid ISO timestamp.');
    expect(errors).toContain('Published-at must use YYYY-MM-DD format.');
    expect(validateKeywordEvidenceRecord({
      ...validEvidence,
      publishedAt: '2026-02-30',
    })).toContain('Published-at must use YYYY-MM-DD format.');
  });
});

describe('validateKeywordMetricRecord', () => {
  it('accepts zero as a real value when provenance is present', () => {
    expect(validateKeywordMetricRecord(validMetric)).toEqual([]);
  });

  it('represents unavailable data with null rather than a fabricated number', () => {
    expect(validateKeywordMetricRecord({
      ...validMetric,
      status: 'unavailable',
      value: null,
      evidenceRef: null,
      providerName: null,
    })).toEqual([]);

    expect(validateKeywordMetricRecord({
      ...validMetric,
      status: 'unavailable',
      value: 0,
    })).toContain('Unavailable metrics must have a null value, not a placeholder number.');
  });

  it('requires evidence for available values and provider identity for provider metrics', () => {
    const errors = validateKeywordMetricRecord({
      ...validMetric,
      evidenceRef: null,
      providerName: null,
    });

    expect(errors).toContain('Available metrics must reference a recorded evidence item.');
    expect(errors).toContain('Provider-reported metrics must identify the provider.');
  });

  it('requires a disclosed method for estimates', () => {
    expect(validateKeywordMetricRecord({
      ...validMetric,
      status: 'estimated',
      methodology: ' ',
    })).toContain('Estimated metrics must disclose the estimation methodology.');
  });

  it('rejects negative, non-finite and malformed scoped values', () => {
    const errors = validateKeywordMetricRecord({
      ...validMetric,
      value: Number.NaN,
      locale: 'not a locale',
      market: ' ',
      capturedAt: 'not-a-date',
    });

    expect(errors).toContain('Available metrics must contain a finite, non-negative numeric value.');
    expect(errors).toContain('Locale must be a valid-looking BCP-47 language tag.');
    expect(errors).toContain('Market scope is required.');
    expect(errors).toContain('Captured-at must be a valid ISO timestamp.');
  });
});
