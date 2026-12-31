import { describe, expect, it } from 'vitest';
import {
  validateSearchContext,
  validateSearchObservation,
  type SearchContext,
  type SearchObservation,
} from '@/lib/seo/search-context';

const context: SearchContext = {
  query: 'Ethiopian Orthodox study books',
  locale: 'en-US',
  language: 'English',
  targetMarket: 'United States',
  device: 'mobile',
  contentType: 'book',
};

const observation: SearchObservation = {
  context,
  retrievedAt: '2026-12-31T12:00:00.000Z',
  sampleSize: 10,
  resultFormat: 'organic',
  canonicalUrl: 'https://example.org/books',
  source: { kind: 'manual', actorId: 'editor-1' },
};

describe('validateSearchContext', () => {
  it('accepts a complete context and keeps target market distinct from locale', () => {
    expect(validateSearchContext(context)).toEqual([]);
    expect(context.targetMarket).not.toBe(context.locale);
  });

  it('rejects missing target market instead of treating locale or audience as a substitute', () => {
    expect(validateSearchContext({ ...context, targetMarket: ' ' }))
      .toContain('Target market must contain 2–120 characters and is separate from locale.');
  });

  it('rejects malformed locale, unsupported device and content type', () => {
    const errors = validateSearchContext({
      ...context,
      locale: 'English_USA',
      device: 'tablet',
      contentType: 'service',
    });
    expect(errors).toContain('Locale must be a valid BCP-47-style language tag.');
    expect(errors).toContain('Device must be all, desktop or mobile.');
    expect(errors).toContain('Content type is not supported by the HaGeez planning contract.');
  });

  it('accepts a valid extended BCP-47 locale tag', () => {
    expect(validateSearchContext({ ...context, locale: 'en-US-u-ca-gregory' })).toEqual([]);
  });

  it('accepts extended BCP-47 locale tags longer than the former short limit', () => {
    expect(validateSearchContext({
      ...context,
      locale: 'en-US-u-ca-gregory-nu-latn-hc-h23-fw-mon',
    })).toEqual([]);
  });

  it('rejects duplicate BCP-47 variants', () => {
    expect(validateSearchContext({ ...context, locale: 'en-US-abcde-abcde' }))
      .toContain('Locale must be a valid BCP-47-style language tag.');
  });

  it('rejects empty and overlong query/context values', () => {
    const errors = validateSearchContext({
      ...context,
      query: ' ',
      language: 'x',
      targetMarket: 'x'.repeat(121),
    });
    expect(errors).toContain('Query must contain 1–500 characters.');
    expect(errors).toContain('Language must contain 2–80 characters.');
    expect(errors).toContain('Target market must contain 2–120 characters and is separate from locale.');
  });

  it('handles non-object input without throwing', () => {
    expect(validateSearchContext(null)).toEqual(['Search context must be an object.']);
  });
});

describe('validateSearchObservation', () => {
  it('accepts a manual observation with editor provenance', () => {
    expect(validateSearchObservation(observation)).toEqual([]);
  });

  it('accepts provider provenance without requiring a selected provider in the application', () => {
    expect(validateSearchObservation({
      ...observation,
      source: { kind: 'provider', providerName: 'Example Provider', providerVersion: 'v1' },
    })).toEqual([]);
  });

  it('accepts large positive safe-integer sample sizes without imposing a provider-specific cap', () => {
    expect(validateSearchObservation({
      ...observation,
      sampleSize: Number.MAX_SAFE_INTEGER,
    })).toEqual([]);
  });

  it('rejects invalid timestamps, sample sizes, result formats and unsafe canonical URLs', () => {
    const errors = validateSearchObservation({
      ...observation,
      retrievedAt: '2026-02-30T12:00:00.000Z',
      sampleSize: 0,
      resultFormat: 'invented',
      canonicalUrl: 'https://user:secret@example.org/page',
    });
    expect(errors).toContain('Retrieval time must be a valid ISO timestamp with a real calendar date.');
    expect(errors).toContain('Sample size must be a positive safe integer.');
    expect(errors).toContain('Search result format is not supported.');
    expect(errors).toContain('Canonical URL must be a valid HTTP(S) URL without embedded credentials.');
  });

  it('rejects timestamps without an explicit timezone', () => {
    expect(validateSearchObservation({
      ...observation,
      retrievedAt: '2026-12-31T12:00:00.000',
    })).toContain('Retrieval time must be a valid ISO timestamp with a real calendar date.');
  });

  it('requires complete provenance for manual and provider observations', () => {
    const manualErrors = validateSearchObservation({
      ...observation,
      source: { kind: 'manual', actorId: ' ' },
    });
    const providerErrors = validateSearchObservation({
      ...observation,
      source: { kind: 'provider', providerName: '', providerVersion: '' },
    });
    expect(manualErrors).toContain('Manual observations must identify the editor who captured them.');
    expect(providerErrors).toContain('Provider observations must identify the provider.');
    expect(providerErrors).toContain('Provider observations must identify the adapter or API version.');
  });

  it('rejects missing context and unknown provenance kinds', () => {
    const errors = validateSearchObservation({
      ...observation,
      context: null,
      source: { kind: 'unknown' },
    });
    expect(errors).toContain('Context: Search context must be an object.');
    expect(errors).toContain('Observation source kind must be manual or provider.');
  });

  it('handles non-object input without throwing', () => {
    expect(validateSearchObservation(undefined)).toEqual(['Search observation must be an object.']);
  });
});
