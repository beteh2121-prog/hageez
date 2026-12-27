import { describe, expect, it } from 'vitest';
import { buildSeoAuditItems, summarizeSeoAudit, type SeoAuditInput } from '@/lib/seo/audit';

const baseInput: SeoAuditInput = {
  id: 'product-1',
  kind: 'Merchandise',
  title: 'Orthodox Heritage Shirt',
  publicPath: '/USD/product/orthodox-heritage-shirt',
  adminPath: '/admin/products',
  sourceDescription: '<p>A faith-inspired shirt for everyday wear.</p>',
  fallbackImageUrl: 'https://cdn.example/shirt.jpg',
};

describe('SEO health audit', () => {
  it('creates reviewable title and description suggestions without saving data', () => {
    const item = buildSeoAuditItems([baseInput])[0]!;

    expect(item.suggestedTitle).toContain('Orthodox Heritage Shirt');
    expect(item.suggestedTitle).toContain('Ethiopian Orthodox Heritage');
    expect(item.suggestedDescription).toBe('A faith-inspired shirt for everyday wear.');
    expect(item.descriptionSuggestionIsGeneric).toBe(false);
    expect(item.socialImageStatus).toBe('Fallback image');
    expect(item.issues).toContain('Custom SEO title missing; the site fallback is active.');
    expect(item.issues).toContain('Custom SEO description missing; the source-description fallback is active.');
  });

  it('flags generic description drafts when the source has no description', () => {
    const item = buildSeoAuditItems([{ ...baseInput, sourceDescription: null, fallbackImageUrl: null }])[0]!;

    expect(item.descriptionSuggestionIsGeneric).toBe(true);
    expect(item.suggestedDescription).toContain('Orthodox Heritage Shirt');
    expect(item.socialImageStatus).toBe('Missing image');
    expect(item.issues).toContain('No valid social image or image fallback is available.');
  });

  it('detects duplicate custom titles and descriptions across indexable pages', () => {
    const items = buildSeoAuditItems([
      { ...baseInput, id: 'one', seoTitle: 'Same title', seoDescription: 'Same description' },
      { ...baseInput, id: 'two', kind: 'Book', seoTitle: ' same title ', seoDescription: 'Same description' },
    ]);

    expect(items.every((item) => item.duplicateTitle)).toBe(true);
    expect(items.every((item) => item.duplicateDescription)).toBe(true);
    expect(items.every((item) => item.needsAttention)).toBe(true);
  });

  it('summarizes missing metadata without producing a ranking score', () => {
    const items = buildSeoAuditItems([
      baseInput,
      { ...baseInput, id: 'two', seoTitle: 'A unique title', seoDescription: 'A unique description.', socialImageUrl: 'https://cdn.example/custom.jpg' },
    ]);
    const summary = summarizeSeoAudit(items);

    expect(summary).toEqual({
      total: 2,
      missingTitle: 1,
      missingDescription: 1,
      missingImage: 0,
      duplicateTitle: 0,
      duplicateDescription: 0,
      ready: 1,
    });
    expect(summary).not.toHaveProperty('score');
  });

  it('warns when the available source description is too short for a useful snippet', () => {
    const item = buildSeoAuditItems([{ ...baseInput, sourceDescription: 'Short description.' }])[0]!;

    expect(item.issues).toContain(
      'Source description is very short; add accurate, page-specific detail before using it as a search snippet.',
    );
  });

  it('keeps generated descriptions within the search-snippet guide', () => {
    const item = buildSeoAuditItems([{ ...baseInput, sourceDescription: 'A detailed resource. '.repeat(30) }])[0]!;

    expect(item.suggestedDescription.length).toBeLessThanOrEqual(160);
  });
});
