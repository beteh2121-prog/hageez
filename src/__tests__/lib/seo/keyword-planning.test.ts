import { describe, expect, it } from 'vitest';
import {
  assessContentTypeFit,
  clusterKeywords,
  type PlanningContentType,
  type PlanningIntent,
} from '@/lib/seo/keyword-planning';

const CONTENT_TYPES: PlanningContentType[] = [
  'blog_article',
  'merchandise',
  'book',
  'ebook',
  'digital_download',
  'collection_category',
];

describe('clusterKeywords', () => {
  it('returns no clusters for empty input or terms without searchable text', () => {
    expect(clusterKeywords([])).toEqual([]);
    expect(clusterKeywords([
      { term: '' },
      { term: '   ' },
      { term: '—!?', source: 'editor' },
    ])).toEqual([]);
  });

  it('removes normalized duplicates while preserving the first representative and provenance', () => {
    const result = clusterKeywords([
      { term: '  Ethiopian Orthodox Study Books!  ', source: 'editor' },
      { term: 'ethiopian orthodox study books', source: 'provider' },
      { term: 'Orthodox prayer book', source: 'editor' },
    ]);

    expect(result).toHaveLength(2);
    expect(result[0]?.primaryTerm).toBe('Ethiopian Orthodox Study Books!');
    expect(result[0]?.terms).toEqual([
      { term: 'Ethiopian Orthodox Study Books!', source: 'editor' },
    ]);
    expect(result[1]?.primaryTerm).toBe('Orthodox prayer book');
  });

  it('groups lexical variants without claiming shared SERP intent', () => {
    const result = clusterKeywords([
      { term: 'Ethiopian Orthodox study books', source: 'editor' },
      { term: 'Orthodox Ethiopian study book', source: 'provider' },
      { term: 'Ethiopian Orthodox prayer book', source: 'editor' },
    ]);

    expect(result).toHaveLength(2);
    expect(result[0]?.terms.map((item) => item.term)).toEqual([
      'Ethiopian Orthodox study books',
      'Orthodox Ethiopian study book',
    ]);
    expect(result[0]?.rationale).toContain('Confirm shared intent');
    expect(result[1]?.rationale).toContain('separate candidate');
  });

  it('uses bounded thresholds and stable input ordering', () => {
    const candidates = [
      { term: 'Ethiopian Orthodox study books' },
      { term: 'Orthodox Ethiopian study book' },
    ];

    expect(clusterKeywords(candidates, 1)).toHaveLength(2);
    expect(clusterKeywords(candidates, -1)).toHaveLength(1);
    expect(clusterKeywords(candidates, Number.NaN)).toHaveLength(1);
    expect(clusterKeywords(candidates, 0)[0]?.primaryTerm).toBe(candidates[0]?.term);
  });

  it('does not combine unrelated or one-token candidates on a weak match', () => {
    const result = clusterKeywords([
      { term: 'orthodox book' },
      { term: 'book' },
      { term: 'prayer calendar' },
    ]);
    expect(result).toHaveLength(3);
  });
});

describe('assessContentTypeFit', () => {
  it('applies the complete six-content-type fit matrix for supported intents', () => {
    const expected: Record<PlanningIntent, Record<PlanningContentType, string>> = {
      informational: {
        blog_article: 'aligned',
        merchandise: 'misaligned',
        book: 'conditional',
        ebook: 'conditional',
        digital_download: 'conditional',
        collection_category: 'conditional',
      },
      navigational: {
        blog_article: 'conditional',
        merchandise: 'conditional',
        book: 'conditional',
        ebook: 'conditional',
        digital_download: 'conditional',
        collection_category: 'conditional',
      },
      'commercial-investigation': {
        blog_article: 'aligned',
        merchandise: 'aligned',
        book: 'aligned',
        ebook: 'aligned',
        digital_download: 'aligned',
        collection_category: 'aligned',
      },
      transactional: {
        blog_article: 'misaligned',
        merchandise: 'aligned',
        book: 'aligned',
        ebook: 'aligned',
        digital_download: 'aligned',
        collection_category: 'conditional',
      },
      mixed: {
        blog_article: 'conditional',
        merchandise: 'conditional',
        book: 'conditional',
        ebook: 'conditional',
        digital_download: 'conditional',
        collection_category: 'conditional',
      },
      unclear: {
        blog_article: 'unclear',
        merchandise: 'unclear',
        book: 'unclear',
        ebook: 'unclear',
        digital_download: 'unclear',
        collection_category: 'unclear',
      },
    };

    for (const [intent, contentTypeFits] of Object.entries(expected) as [
      PlanningIntent,
      Record<PlanningContentType, string>,
    ][]) {
      for (const contentType of CONTENT_TYPES) {
        const assessment = assessContentTypeFit(intent, contentType);
        expect(assessment.fit).toBe(contentTypeFits[contentType]);
        expect(assessment.contentType).toBe(contentType);
        expect(assessment.intent).toBe(intent);
        expect(assessment.rationale.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('keeps mixed, navigational and unclear cases conditional or unclear for every catalog type', () => {
    for (const intent of ['mixed', 'navigational'] as const) {
      for (const contentType of CONTENT_TYPES) {
        expect(assessContentTypeFit(intent, contentType).fit).toBe('conditional');
      }
    }
    for (const contentType of CONTENT_TYPES) {
      expect(assessContentTypeFit('unclear', contentType).fit).toBe('unclear');
    }
  });
});
