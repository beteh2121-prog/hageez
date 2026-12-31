import { describe, expect, it } from 'vitest';
import { analyzeSearchIntent } from '@/lib/seo/intent';

describe('analyzeSearchIntent', () => {
  it('returns an explicit unclear result for empty or punctuation-only queries', () => {
    for (const query of ['', '   ', '—!?']) {
      const result = analyzeSearchIntent({ query });
      expect(result.primaryIntent).toBe('unclear');
      expect(result.secondaryIntent).toBeNull();
      expect(result.confidence).toBe('none');
      expect(result.signals).toEqual([]);
    }
  });

  it('classifies each supported English intent from explicit phrase signals', () => {
    const cases = [
      { query: 'what is Timkat', intent: 'informational' },
      { query: 'best Ethiopian Orthodox study books', intent: 'commercial-investigation' },
      { query: 'buy an Ethiopian Orthodox study book', intent: 'transactional' },
      { query: 'official website for HaGeez', intent: 'navigational' },
    ] as const;

    for (const item of cases) {
      const result = analyzeSearchIntent({ query: item.query });
      expect(result.primaryIntent).toBe(item.intent);
      expect(result.confidence).toBe('moderate');
      expect(result.signals.length).toBeGreaterThan(0);
      expect(result.explanation).toContain('heuristic');
    }
  });

  it('marks competing intent signals as mixed instead of forcing one intent', () => {
    const result = analyzeSearchIntent({ query: 'how to buy an Orthodox study book' });
    expect(result.primaryIntent).toBe('mixed');
    expect(result.secondaryIntent).not.toBeNull();
    expect(result.confidence).toBe('low');
    expect(result.explanation).toContain('mixed');
  });

  it('uses whole-phrase boundaries and does not infer intent from substrings', () => {
    const result = analyzeSearchIntent({ query: 'bestness and websitebuilder' });
    expect(result.primaryIntent).toBe('unclear');
    expect(result.signals).toEqual([]);
  });

  it('uses only an explicitly supplied matching brand for a navigational signal', () => {
    const withoutBrand = analyzeSearchIntent({
      query: 'HaGeez',
      brandName: null,
    });
    const withBrand = analyzeSearchIntent({
      query: 'HaGeez',
      brandName: 'HaGeez',
    });

    expect(withoutBrand.primaryIntent).toBe('unclear');
    expect(withBrand.primaryIntent).toBe('navigational');
    expect(withBrand.signals).toContainEqual({
      intent: 'navigational',
      phrase: 'HaGeez',
      weight: 3,
    });
  });

  it('normalizes compatibility characters and punctuation without changing the original query', () => {
    const result = analyzeSearchIntent({
      query: '  ＢＥＳＴ — Orthodox study-book  ',
      locale: 'en_US',
    });

    expect(result.query).toBe('ＢＥＳＴ — Orthodox study-book');
    expect(result.normalizedQuery).toBe('best orthodox study book');
    expect(result.locale).toBe('en-US');
    expect(result.primaryIntent).toBe('commercial-investigation');
  });

  it('keeps unsupported locales explicitly unclear and never fabricates metrics', () => {
    for (const locale of ['am-ET', 'fr-FR', 'ar']) {
      const result = analyzeSearchIntent({
        query: 'best study book',
        locale,
      });
      expect(result.primaryIntent).toBe('unclear');
      expect(result.confidence).toBe('none');
      expect(result.signals).toEqual([]);
      expect(result.explanation).toContain('does not yet support locale');
    }

    const supported = analyzeSearchIntent({ query: 'best study book' });
    expect(supported.limitations.join(' ')).toContain('No search-volume');
    expect(supported.limitations.join(' ')).toContain('keyword-difficulty');
    expect(supported.limitations.join(' ')).toContain('ranking');
  });
});
