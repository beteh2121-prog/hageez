import { describe, expect, it } from 'vitest';
import {
  validateKeywordMetricSearchContext,
  validateSearchResultObservationSearchContext,
  validateSearchResultSnapshotSearchContext,
} from '@/lib/seo/search-evidence-context';
import type { SearchContext } from '@/lib/seo/search-context';
import type { KeywordMetricRecord } from '@/lib/seo/keyword-evidence';
import type { SearchResultObservation } from '@/lib/seo/search-result-observation';
import type { SearchResultSnapshot } from '@/lib/seo/search-result-snapshot';

const context: SearchContext = {
  query: 'Ethiopian Orthodox study books',
  locale: 'en-US',
  language: 'English',
  market: 'United States',
  device: 'mobile',
  contentType: 'book',
};

const metric: KeywordMetricRecord = {
  keyword: 'Orthodox study book',
  metricType: 'search_volume',
  value: null,
  unit: 'searches/month',
  status: 'unavailable',
  capturedAt: '2026-12-31T12:00:00.000Z',
  locale: 'en-US',
  market: 'United States',
  device: 'mobile',
};

const observation: SearchResultObservation = {
  query: 'Ethiopian Orthodox study books',
  locale: 'en-US',
  market: 'United States',
  device: 'mobile',
  observedAt: '2026-12-31T12:00:00.000Z',
  sourceType: 'editor-entered',
  position: 1,
  resultType: 'organic',
  title: 'Orthodox study resources',
  resultUrl: 'https://example.org/books',
  verificationStatus: 'unverified',
};

const snapshot: SearchResultSnapshot = {
  id: 'snapshot-1',
  query: 'Ethiopian Orthodox study books',
  locale: 'en-US',
  market: 'United States',
  device: 'mobile',
  capturedAt: '2026-12-31T12:00:00.000Z',
  observations: [observation],
};

describe('shared search context and keyword metric integration', () => {
  it('accepts an unavailable metric when its scope matches without inventing a value', () => {
    expect(validateKeywordMetricSearchContext(context, metric)).toEqual([]);
    expect(metric.value).toBeNull();
  });

  it('normalizes query whitespace and case while keeping market distinct', () => {
    expect(validateKeywordMetricSearchContext(
      context,
      { ...metric, keyword: 'Orthodox study book', market: ' united states ', },
    )).toEqual([]);
  });

  it('rejects a metric from another target market', () => {
    expect(validateKeywordMetricSearchContext(context, { ...metric, market: 'Ethiopia' }))
      .toContain('Keyword metric: Target market does not match the shared search context.');
  });

  it('allows a concrete metric device when the shared context is all devices', () => {
    expect(validateKeywordMetricSearchContext(
      { ...context, device: 'all' },
      metric,
    )).toEqual([]);
  });
});

describe('shared search context and SERP observation integration', () => {
  it('accepts an observation in the same query, locale, market and device scope', () => {
    expect(validateSearchResultObservationSearchContext(context, observation)).toEqual([]);
  });

  it('allows a concrete observation device when the shared context is all devices', () => {
    expect(validateSearchResultObservationSearchContext(
      { ...context, device: 'all' },
      observation,
    )).toEqual([]);
  });

  it('rejects observations with a different locale or device', () => {
    const errors = validateSearchResultObservationSearchContext(context, {
      ...observation,
      locale: 'fr-FR',
      device: 'desktop',
    });
    expect(errors).toContain('SERP observation: Locale does not match the shared search context.');
    expect(errors).toContain('SERP observation: Device does not match the shared search context.');
  });
});

describe('shared search context and SERP snapshot integration', () => {
  it('accepts a valid snapshot in the same search scope', () => {
    expect(validateSearchResultSnapshotSearchContext(context, snapshot)).toEqual([]);
  });

  it('allows a concrete snapshot device when the shared context is all devices', () => {
    expect(validateSearchResultSnapshotSearchContext(
      { ...context, device: 'all' },
      snapshot,
    )).toEqual([]);
  });

  it('rejects a snapshot from a different market', () => {
    expect(validateSearchResultSnapshotSearchContext(
      context,
      { ...snapshot, market: 'Ethiopia' },
    )).toContain('SERP snapshot: Target market does not match the shared search context.');
  });
});
