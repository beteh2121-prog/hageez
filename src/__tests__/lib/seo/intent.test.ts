import { describe, expect, it } from 'vitest';
import { analyzeSearchIntent } from '@/lib/seo/intent';

describe('analyzeSearchIntent', () => {
  it('normalizes query whitespace and classifies informational modifiers', () => {
    const result = analyzeSearchIntent({ query: '  How   to   study   the Bible? ' });

    expect(result.normalizedQuery).toBe('how to study the bible');
    expect(result.primaryIntent).toBe('informational');
    expect(result.signals).toContainEqual({
      intent: 'informational',
      phrase: 'how to',
      weight: 2,
    });
    expect(result.explanation).toContain('heuristic hypothesis');
  });

  it('recognizes commercial-investigation and transactional signals separately', () => {
    expect(analyzeSearchIntent({ query: 'best Ethiopian Orthodox study books' }).primaryIntent)
      .toBe('commercial-investigation');
    expect(analyzeSearchIntent({ query: 'buy Ethiopian Orthodox study books' }).primaryIntent)
      .toBe('transactional');
  });

  it('returns mixed when two intent groups have similarly strong evidence', () => {
    const result = analyzeSearchIntent({ query: 'best price for a study book' });

    expect(result.primaryIntent).toBe('mixed');
    expect(result.secondaryIntent).not.toBeNull();
    expect(result.explanation).toContain('both');
  });

  it('uses an explicitly supplied brand name as navigational evidence', () => {
    const result = analyzeSearchIntent({
      query: 'HaGeez official website',
      brandName: 'HaGeez',
    });

    expect(result.primaryIntent).toBe('navigational');
    expect(result.signals.some((signal) => signal.phrase === 'HaGeez')).toBe(true);
  });

  it('does not infer intent when no supported signal exists', () => {
    const result = analyzeSearchIntent({ query: 'Ethiopian Orthodox heritage' });

    expect(result.primaryIntent).toBe('unclear');
    expect(result.confidence).toBe('none');
    expect(result.signals).toHaveLength(0);
  });

  it('does not apply English rules to unsupported locales', () => {
    const result = analyzeSearchIntent({
      query: 'how to pray',
      locale: 'am-ET',
    });

    expect(result.primaryIntent).toBe('unclear');
    expect(result.confidence).toBe('none');
    expect(result.explanation).toContain('does not yet support');
  });

  it('handles empty and punctuation-only queries safely', () => {
    for (const query of ['', '   ', '???']) {
      const result = analyzeSearchIntent({ query });
      expect(result.primaryIntent).toBe('unclear');
      expect(result.confidence).toBe('none');
    }
  });

  it('keeps limitations explicit and does not invent numeric metrics', () => {
    const result = analyzeSearchIntent({ query: 'best study resources' });

    expect(result.limitations).toHaveLength(3);
    expect(result).not.toHaveProperty('searchVolume');
    expect(result).not.toHaveProperty('keywordDifficulty');
  });
});
