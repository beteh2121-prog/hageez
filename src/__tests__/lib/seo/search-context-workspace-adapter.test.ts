import { describe, expect, it } from 'vitest';
import { assessResearchProjectSearchContext } from '@/lib/seo/search-context-workspace-adapter';

const project = {
  topic: 'Ethiopian Orthodox study books',
  primaryKeyword: 'Orthodox study book',
  locale: 'en-US',
  language: 'English',
  targetMarket: null,
  device: 'all' as const,
  contentType: 'book' as const,
};

describe('research project shared search-context adapter', () => {
  it('uses the primary keyword and maps only durable project scope', () => {
    const result = assessResearchProjectSearchContext(project);

    expect(result.context).toEqual({
      query: 'Orthodox study book',
      locale: 'en-US',
      language: 'English',
      market: '',
      device: 'all',
      contentType: 'book',
    });
    expect(result.ready).toBe(false);
    expect(result.errors).toContain(
      'Target market must contain 2–120 characters and is separate from locale.',
    );
  });

  it('falls back to the project topic when the primary keyword is empty', () => {
    const result = assessResearchProjectSearchContext({
      ...project,
      primaryKeyword: '   ',
    });

    expect(result.context.query).toBe('Ethiopian Orthodox study books');
  });

  it('does not infer a target market from locale or language', () => {
    const result = assessResearchProjectSearchContext(project);

    expect(result.context.market).toBe('');
    expect(result.ready).toBe(false);
    expect(result.errors.some((error) => error.toLowerCase().includes('target market'))).toBe(true);
  });

  it('reports invalid saved locale rather than silently normalizing it', () => {
    const result = assessResearchProjectSearchContext({
      ...project,
      locale: 'en_US',
    });

    expect(result.errors).toContain('Locale must be a valid BCP-47 language tag.');
  });
});
