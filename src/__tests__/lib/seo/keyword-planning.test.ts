import { describe, expect, it } from 'vitest';
import { assessContentTypeFit, clusterKeywords } from '@/lib/seo/keyword-planning';

describe('clusterKeywords', () => {
  it('groups close lexical variants while retaining input order and provenance', () => {
    const clusters = clusterKeywords([
      { term: 'Ethiopian Orthodox study book', source: 'editor' },
      { term: 'Ethiopian Orthodox study books', source: 'provider' },
      { term: 'Ge’ez language history', source: 'editor' },
    ]);

    expect(clusters).toHaveLength(2);
    expect(clusters[0]?.primaryTerm).toBe('Ethiopian Orthodox study book');
    expect(clusters[0]?.terms.map((item) => item.source)).toEqual(['editor', 'provider']);
    expect(clusters[0]?.rationale).toContain('Confirm shared intent');
  });

  it('normalizes whitespace, punctuation and case when removing duplicates', () => {
    const clusters = clusterKeywords([
      { term: '  Orthodox   Study BOOK ' },
      { term: 'orthodox-study book!' },
    ]);

    expect(clusters).toHaveLength(1);
    expect(clusters[0]?.terms).toHaveLength(1);
  });

  it('keeps unrelated and single-token terms separate', () => {
    const clusters = clusterKeywords([
      { term: 'Orthodox prayer book' },
      { term: 'Ethiopian coffee ceremony' },
      { term: 'book' },
      { term: 'books' },
    ]);

    expect(clusters).toHaveLength(4);
  });

  it('handles empty input, blank terms and invalid thresholds', () => {
    expect(clusterKeywords([])).toEqual([]);
    expect(clusterKeywords([{ term: ' ' }, { term: '' }])).toEqual([]);
    expect(clusterKeywords([
      { term: 'orthodox study guide' },
      { term: 'orthodox study book' },
    ], Number.NaN)).toHaveLength(1);
  });

  it('does not claim lexical clusters establish search intent', () => {
    const [cluster] = clusterKeywords([
      { term: 'best Ethiopian Orthodox book' },
      { term: 'Ethiopian Orthodox book review' },
    ]);

    expect(cluster?.rationale).toContain('Confirm shared intent');
    expect(cluster).not.toHaveProperty('searchVolume');
    expect(cluster).not.toHaveProperty('keywordDifficulty');
  });
  it('clamps similarity thresholds and still requires at least two shared tokens', () => {
    const candidates = [
      { term: 'Ethiopian Orthodox study book' },
      { term: 'Ethiopian Orthodox history' },
      { term: 'Ethiopian Orthodox' },
    ];

    expect(clusterKeywords(candidates, -1)).toHaveLength(1);
    expect(clusterKeywords(candidates, 2)).toHaveLength(3);
  });

  it('normalizes Unicode compatibility forms without stripping non-Latin letters', () => {
    const clusters = clusterKeywords([
      { term: 'Ge’ez ፊደል study' },
      { term: 'GE’EZ ፊደል STUDY' },
    ]);

    expect(clusters).toHaveLength(1);
    expect(clusters[0]?.terms).toHaveLength(1);
    expect(clusters[0]?.normalizedTerms[0]).toContain('ፊደል');
  });
  it('respects the configured Jaccard threshold boundary', () => {
    const candidates = [
      { term: 'Ethiopian Orthodox study book' },
      { term: 'Ethiopian Orthodox history' },
    ];

    expect(clusterKeywords(candidates, 0.4)).toHaveLength(1);
    expect(clusterKeywords(candidates, 0.41)).toHaveLength(2);
  });

});

describe('assessContentTypeFit', () => {
  it('aligns informational intent with an article and flags merchandise mismatch', () => {
    expect(assessContentTypeFit('informational', 'blog_article').fit).toBe('aligned');
    expect(assessContentTypeFit('informational', 'merchandise').fit).toBe('misaligned');
  });

  it('supports commercial investigation across all six HaGeez content types', () => {
    const types = [
      'blog_article',
      'merchandise',
      'book',
      'ebook',
      'digital_download',
      'collection_category',
    ] as const;

    for (const type of types) {
      expect(assessContentTypeFit('commercial-investigation', type).fit).toBe('aligned');
    }
  });

  it('aligns transactional intent with purchasable catalog items, not articles', () => {
    expect(assessContentTypeFit('transactional', 'merchandise').fit).toBe('aligned');
    expect(assessContentTypeFit('transactional', 'book').fit).toBe('aligned');
    expect(assessContentTypeFit('transactional', 'ebook').fit).toBe('aligned');
    expect(assessContentTypeFit('transactional', 'digital_download').fit).toBe('aligned');
    expect(assessContentTypeFit('transactional', 'blog_article').fit).toBe('misaligned');
    expect(assessContentTypeFit('transactional', 'collection_category').fit).toBe('conditional');
  });

  it('keeps mixed, navigational and unclear intent from becoming definitive', () => {
    expect(assessContentTypeFit('mixed', 'book').fit).toBe('conditional');
    expect(assessContentTypeFit('navigational', 'blog_article').fit).toBe('conditional');
    expect(assessContentTypeFit('unclear', 'blog_article').fit).toBe('unclear');
  });
});
