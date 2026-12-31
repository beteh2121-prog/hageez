import { describe, expect, it } from 'vitest';
import { assessResearchProjectForPrewriting } from '@/lib/seo/prewriting-workspace-adapter';

const baseContext = {
  topic: 'Ethiopian Orthodox study books',
  primaryKeyword: 'best Ethiopian Orthodox study books',
  locale: 'en-US',
  contentType: 'book' as const,
  evidenceReadiness: 'adequate' as const,
};

describe('assessResearchProjectForPrewriting', () => {
  it('uses the primary keyword before the project topic', () => {
    const result = assessResearchProjectForPrewriting(baseContext);

    expect(result.query).toBe('best Ethiopian Orthodox study books');
    expect(result.intentAnalysis.normalizedQuery).toBe('best ethiopian orthodox study books');
    expect(result.intentAnalysis.primaryIntent).toBe('commercial-investigation');
  });

  it('falls back to the project topic when the primary keyword is empty', () => {
    const result = assessResearchProjectForPrewriting({
      ...baseContext,
      primaryKeyword: '   ',
    });

    expect(result.query).toBe('Ethiopian Orthodox study books');
    expect(result.intentAnalysis.query).toBe('Ethiopian Orthodox study books');
  });

  it('keeps heuristic confidence separate from editor-entered brief confidence', () => {
    const result = assessResearchProjectForPrewriting(baseContext);

    expect(result.intentAnalysis.confidence).toBe('moderate');
    expect(result).not.toHaveProperty('briefConfidence');
    expect(result).not.toHaveProperty('intent_confidence');
  });

  it('uses the existing content-type contract for all six catalog types', () => {
    const contentTypes = [
      'blog_article',
      'merchandise',
      'book',
      'ebook',
      'digital_download',
      'collection_category',
    ] as const;

    for (const contentType of contentTypes) {
      const result = assessResearchProjectForPrewriting({
        ...baseContext,
        contentType,
      });

      expect(result.contentTypeFit.contentType).toBe(contentType);
      expect(result.contentTypeFit.fit).toBe('aligned');
      expect(result.recommendation).toBe('proceed');
    }
  });

  it('does not infer evidence readiness from project fields', () => {
    const result = assessResearchProjectForPrewriting({
      ...baseContext,
      evidenceReadiness: 'not_reviewed',
    });

    expect(result.evidenceReadiness).toBe('not_reviewed');
    expect(result.recommendation).toBe('gather_more_evidence');
  });

  it('keeps unsupported locales explicitly unclear', () => {
    const result = assessResearchProjectForPrewriting({
      ...baseContext,
      locale: 'am-ET',
    });

    expect(result.intentAnalysis.primaryIntent).toBe('unclear');
    expect(result.intentAnalysis.confidence).toBe('none');
    expect(result.contentTypeFit.fit).toBe('unclear');
    expect(result.recommendation).toBe('gather_more_evidence');
    expect(result.intentAnalysis.explanation.includes('does not yet support locale')).toBe(true);
  });

  it('handles a project with no usable keyword or topic without inventing intent', () => {
    const result = assessResearchProjectForPrewriting({
      ...baseContext,
      primaryKeyword: null,
      topic: '  ',
    });

    expect(result.query).toBe('');
    expect(result.intentAnalysis.primaryIntent).toBe('unclear');
    expect(result.intentAnalysis.confidence).toBe('none');
    expect(result.recommendation).toBe('gather_more_evidence');
  });

  it('passes the editor-selected evidence readiness through unchanged', () => {
    for (const evidenceReadiness of ['insufficient', 'conflicting', 'adequate'] as const) {
      const result = assessResearchProjectForPrewriting({
        ...baseContext,
        evidenceReadiness,
      });

      expect(result.evidenceReadiness).toBe(evidenceReadiness);
    }
  });
});
