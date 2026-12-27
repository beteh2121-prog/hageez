import { describe, expect, it } from 'vitest';
import type { KdpBook } from '@/types';
import { buildBookSchema } from '@/lib/utils/buildSchemaOrg';

describe('book structured data identifiers', () => {
  it('labels the Amazon ASIN as an ASIN rather than incorrectly treating it as an ISBN', () => {
    const book = {
      asin: 'B012345678',
      title: 'Lives of the Saints',
      author: 'Abba Example',
      description: 'A book description.',
      custom_description: null,
      cover_image_url: 'https://cdn.example/book.jpg',
      page_count: 120,
      language: 'English',
      published_date: '2020-01-01',
      seo_keywords: null,
      tags: [],
      categories: [],
      price_usd: null,
    } as unknown as KdpBook;

    const schema = buildBookSchema(book);

    expect(schema).toMatchObject({
      '@type': 'Book',
      identifier: { '@type': 'PropertyValue', propertyID: 'ASIN', value: 'B012345678' },
    });
    expect(schema).not.toHaveProperty('isbn');
  });
});
