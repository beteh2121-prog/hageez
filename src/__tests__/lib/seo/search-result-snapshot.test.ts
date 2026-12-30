import { describe, expect, it } from 'vitest';
import type { SearchResultObservation } from '@/lib/seo/search-result-observation';
import {
  compareSearchResultSnapshots,
  summarizeSearchResultSnapshot,
  validateSearchResultSnapshot,
  type SearchResultSnapshot,
} from '@/lib/seo/search-result-snapshot';

const observation = (
  overrides: Partial<SearchResultObservation> = {},
): SearchResultObservation => ({
  query: 'Ethiopian Orthodox study books',
  locale: 'en-ET',
  market: 'ET',
  device: 'desktop',
  observedAt: '2026-12-30T09:02:00.000Z',
  sourceType: 'editor-entered',
  position: 1,
  resultType: 'organic',
  title: 'Orthodox study resources',
  resultUrl: 'https://example.org/study',
  domain: 'example.org',
  verificationStatus: 'unverified',
  ...overrides,
});

const snapshot = (
  id: string,
  capturedAt: string,
  observations: SearchResultObservation[],
  overrides: Partial<SearchResultSnapshot> = {},
): SearchResultSnapshot => ({
  id,
  query: 'Ethiopian Orthodox study books',
  locale: 'en-ET',
  market: 'ET',
  device: 'desktop',
  capturedAt,
  observations: observations.map((item) => item.observedAt === '2026-12-30T09:02:00.000Z'
    ? { ...item, observedAt: capturedAt }
    : item),
  ...overrides,
});

describe('validateSearchResultSnapshot', () => {
  it('accepts observations that share the declared capture context', () => {
    expect(validateSearchResultSnapshot(snapshot(
      'snapshot-1',
      '2026-12-30T09:00:00.000Z',
      [observation()],
    ))).toEqual([]);
  });

  it('rejects mismatched query, locale, market and device', () => {
    const errors = validateSearchResultSnapshot(snapshot(
      'snapshot-2',
      '2026-12-30T09:00:00.000Z',
      [observation({ query: 'different query', locale: 'am-ET', market: 'US', device: 'mobile' })],
    ));
    expect(errors).toContain('Observation 1: query does not match the snapshot.');
    expect(errors).toContain('Observation 1: locale does not match the snapshot.');
    expect(errors).toContain('Observation 1: market does not match the snapshot.');
    expect(errors).toContain('Observation 1: device does not match the snapshot.');
  });

  it('rejects stale/out-of-window observations and invalid capture limits', () => {
    const record = snapshot(
      'snapshot-3',
      '2026-12-30T09:00:00.000Z',
      [observation({ observedAt: '2026-12-30T08:00:00.000Z' })],
    );
    expect(validateSearchResultSnapshot(record)).toContain(
      'Observation 1: timestamp falls outside the snapshot capture window.',
    );
    expect(validateSearchResultSnapshot(record, -1)).toContain(
      'Maximum observation age must be a finite non-negative duration.',
    );
  });

  it('exposes stale observation validation in the snapshot summary', () => {
    const stale = snapshot(
      'stale-snapshot',
      '2026-12-30T09:00:00.000Z',
      [observation({ observedAt: '2026-12-30T08:00:00.000Z' })],
    );
    expect(summarizeSearchResultSnapshot(stale).validationErrors).toContain(
      'Observation 1: timestamp falls outside the snapshot capture window.',
    );
  });

  it('requires a bounded, non-empty observation set and valid ID', () => {
    expect(validateSearchResultSnapshot(snapshot(' ', 'bad', []))).toEqual(
      expect.arrayContaining([
        'Snapshot ID must contain 1–120 characters.',
        'Snapshot captured-at must be a valid ISO timestamp.',
        'Snapshot must contain 1–100 observations.',
      ]),
    );
  });
});

describe('summarizeSearchResultSnapshot', () => {
  it('retains evidence references, verification states and result-type counts', () => {
    const result = summarizeSearchResultSnapshot(snapshot(
      'snapshot-summary',
      '2026-12-30T09:00:00.000Z',
      [
        observation(),
        observation({
          position: 2,
          resultType: 'people-also-ask',
          title: 'Study questions',
          resultUrl: null,
          domain: null,
          verificationStatus: 'verified',
          verifiedBy: 'editor-1',
        }),
        observation({
          position: 3,
          resultType: 'organic',
          title: 'Rejected source',
          resultUrl: 'https://rejected.example.org',
          domain: 'rejected.example.org',
          verificationStatus: 'rejected',
        }),
      ],
    ));

    expect(result.observationCount).toBe(3);
    expect(result.verificationCounts).toEqual({ verified: 1, unverified: 1, rejected: 1 });
    expect(result.resultTypeCounts).toEqual({ organic: 2, 'people-also-ask': 1 });
    expect(result.observations.map((item) => item.observationIndex)).toEqual([0, 1, 2]);
    expect(result.limitations).toContain(
      'Unverified and rejected observations remain visible and are not treated as confirmed evidence.',
    );
  });
});

describe('compareSearchResultSnapshots', () => {
  it('compares compatible captures and reports observation deltas without causal claims', () => {
    const previous = snapshot('previous', '2026-12-30T09:00:00.000Z', [
      observation(),
      observation({
        position: 2,
        title: 'Old second result',
        resultUrl: 'https://old.example.org/page',
        domain: 'old.example.org',
      }),
    ]);
    const current = snapshot('current', '2026-12-30T10:00:00.000Z', [
      observation({ position: 3 }),
      observation({
        position: 1,
        title: 'New result',
        resultUrl: 'https://new.example.org/page',
        domain: 'new.example.org',
      }),
    ]);

    const result = compareSearchResultSnapshots(previous, current);
    expect(result.comparable).toBe(true);
    expect(result.matched).toHaveLength(1);
    expect(result.matched[0]?.observedPositionDelta).toBe(2);
    expect(result.newlyObserved.map((item) => item.domain)).toEqual(['new.example.org']);
    expect(result.notObservedInCurrent.map((item) => item.domain)).toEqual(['old.example.org']);
    expect(result.limitations[1]).toContain('do not establish ranking movement');
  });

  it('refuses to compare mismatched query, locale, market, device or providers', () => {
    const previous = snapshot('previous', '2026-12-30T09:00:00.000Z', [observation()]);
    const current = snapshot('current', '2026-12-30T10:00:00.000Z', [
      observation({ sourceType: 'provider-result', providerName: 'provider-a' }),
    ], { market: 'US' });

    const result = compareSearchResultSnapshots(previous, current);
    expect(result.comparable).toBe(false);
    expect(result.reasons).toContain('Markets do not match.');
    expect(result.reasons).toContain('Source/provider contexts do not match.');
    expect(result.newlyObserved).toEqual([]);
  });

  it('rejects snapshots with different source coverage proportions', () => {
    const previous = snapshot('previous', '2026-12-30T09:00:00.000Z', [
      observation(),
      observation({ position: 2, resultUrl: 'https://two.example.org', domain: 'two.example.org' }),
      observation({
        position: 3,
        sourceType: 'provider-result',
        providerName: 'provider-a',
        resultUrl: 'https://three.example.org',
        domain: 'three.example.org',
      }),
    ]);
    const current = snapshot('current', '2026-12-30T10:00:00.000Z', [
      observation(),
      observation({
        position: 2,
        sourceType: 'provider-result',
        providerName: 'provider-a',
        resultUrl: 'https://two.example.org',
        domain: 'two.example.org',
      }),
      observation({
        position: 3,
        sourceType: 'provider-result',
        providerName: 'provider-a',
        resultUrl: 'https://three.example.org',
        domain: 'three.example.org',
      }),
    ]);
    const result = compareSearchResultSnapshots(previous, current);
    expect(result.comparable).toBe(false);
    expect(result.reasons).toContain('Source/provider contexts do not match.');
  });

  it('rejects reuse of the same snapshot ID', () => {
    const previous = snapshot('same-id', '2026-12-30T09:00:00.000Z', [observation()]);
    const current = snapshot('same-id', '2026-12-30T10:00:00.000Z', [observation()]);
    expect(compareSearchResultSnapshots(previous, current).reasons).toContain(
      'Snapshot IDs must be different.',
    );
  });

  it('does not compare invalid snapshots or snapshots out of chronological order', () => {
    const later = snapshot('later', '2026-12-30T11:00:00.000Z', [observation()]);
    const earlier = snapshot('earlier', '2026-12-30T10:00:00.000Z', [observation()]);
    const result = compareSearchResultSnapshots(later, earlier);
    expect(result.comparable).toBe(false);
    expect(result.reasons).toContain('Current snapshot must be captured after the previous snapshot.');
  });

  it('matches URLs independent of URL fragments and trailing slash', () => {
    const previous = snapshot('previous', '2026-12-30T09:00:00.000Z', [
      observation({ resultUrl: 'https://example.org/study/#section' }),
    ]);
    const current = snapshot('current', '2026-12-30T10:00:00.000Z', [
      observation({ resultUrl: 'https://example.org/study' }),
    ]);
    expect(compareSearchResultSnapshots(previous, current).matched).toHaveLength(1);
  });
});
