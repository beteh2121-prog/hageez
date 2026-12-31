import { describe, expect, it } from 'vitest';
import { validateSearchResultObservation } from '@/lib/seo/search-result-observation';
import type { SearchResultObservation } from '@/lib/seo/search-result-observation';

const validObservation: SearchResultObservation = {
  query: 'Ethiopian Orthodox study books',
  locale: 'en-ET',
  market: 'ET',
  device: 'desktop',
  observedAt: '2026-12-30T09:00:00.000Z',
  sourceType: 'editor-entered',
  position: 1,
  resultType: 'organic',
  title: 'Example study resource',
  resultUrl: 'https://example.org/study',
  domain: 'example.org',
  snippet: 'A short editor-entered observation.',
  verificationStatus: 'unverified',
};

describe('validateSearchResultObservation', () => {
  it('accepts a valid manual-first organic observation', () => {
    expect(validateSearchResultObservation(validObservation)).toEqual([]);
  });

  it('requires provider identity for provider-supplied observations', () => {
    expect(validateSearchResultObservation({
      ...validObservation,
      sourceType: 'provider-result',
    })).toContain('Provider-result observations must identify their provider.');
  });

  it('requires reviewer identity before an observation is marked verified', () => {
    expect(validateSearchResultObservation({
      ...validObservation,
      verificationStatus: 'verified',
    })).toContain('Verified observations must identify the reviewer.');
  });

  it('rejects unsupported runtime enum values even when TypeScript types are bypassed', () => {
    const errors = validateSearchResultObservation({
      ...validObservation,
      device: 'all' as never,
      sourceType: 'automated-crawl' as never,
      resultType: 'ranked-answer' as never,
      verificationStatus: 'approved' as never,
    });

    expect(errors).toContain('Observation device must be desktop, mobile or tablet.');
    expect(errors).toContain('Observation source type is not supported.');
    expect(errors).toContain('Observation result type is not supported.');
    expect(errors).toContain('Observation verification status is not supported.');
  });

  it('rejects unsafe URLs and embedded credentials', () => {
    for (const resultUrl of [
      'javascript:alert(1)',
      'https://user:password@example.org/path',
      'not-a-url',
    ]) {
      expect(validateSearchResultObservation({
        ...validObservation,
        resultUrl,
      })).toContain('Result URL must be a valid HTTP(S) URL without embedded credentials.');
    }
  });

  it('validates result position, query and title boundaries', () => {
    const errors = validateSearchResultObservation({
      ...validObservation,
      query: ' ',
      title: 'x'.repeat(301),
      position: 0,
    });

    expect(errors).toContain('Query must contain 1–500 characters.');
    expect(errors).toContain('Result title must contain 1–300 characters.');
    expect(errors).toContain('Result position must be an integer from 1 to 100.');
  });

  it('keeps locale and market scope explicit', () => {
    const errors = validateSearchResultObservation({
      ...validObservation,
      locale: 'english',
      market: ' ',
    });

    expect(errors).toContain('Locale must be a valid-looking BCP-47 language tag.');
    expect(errors).toContain('Market scope is required.');
  });

  it('limits snippets and rejects malformed hostnames', () => {
    const errors = validateSearchResultObservation({
      ...validObservation,
      snippet: 'x'.repeat(501),
      domain: 'example.org/path',
    });

    expect(errors).toContain('Observation snippet must not exceed 500 characters.');
    expect(errors).toContain('Domain must be a hostname without a path, credentials or whitespace.');
  });

  it('supports non-organic SERP feature types without requiring a URL', () => {
    expect(validateSearchResultObservation({
      ...validObservation,
      resultType: 'people-also-ask',
      resultUrl: null,
      domain: null,
    })).toEqual([]);
  });

  it('rejects invalid observation timestamps and impossible calendar dates', () => {
    for (const observedAt of ['not-a-date', '2026-02-30T09:00:00.000Z']) {
      expect(validateSearchResultObservation({
        ...validObservation,
        observedAt,
      })).toContain('Observed-at must be a valid ISO timestamp.');
    }
  });
});
