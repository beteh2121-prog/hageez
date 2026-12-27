import { describe, expect, it } from 'vitest';
import type { Download, KdpBook, Merch } from '@/types';
import { buildBookSchema, buildDigitalDocumentSchema, buildProductSchema } from '@/lib/utils/buildSchemaOrg';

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

    const schema = buildBookSchema(book, 'https://store.example/books/B012345678');

    expect(schema).toMatchObject({
      '@type': 'Book',
      url: 'https://store.example/books/B012345678',
      image: 'https://cdn.example/book.jpg',
      identifier: { '@type': 'PropertyValue', propertyID: 'ASIN', value: 'B012345678' },
    });
    expect(schema).not.toHaveProperty('isbn');
  });
});


describe('merchandise and digital resource structured data', () => {
  it('does not invent stock availability when the inventory count is unknown', () => {
    const product = {
      title: 'Orthodox Shirt',
      description: '<p>Faith-inspired apparel.</p>',
      images: [{ url: 'https://cdn.example/shirt.jpg', alt: 'Orthodox shirt' }],
      seo_keywords: null,
      tags: ['apparel'],
      price_cents: 2500,
      currency: 'USD',
      stock_count: null,
    } as unknown as Merch;

    const schema = buildProductSchema(product, 'https://store.example/USD/product/orthodox-shirt');

    expect(schema).toMatchObject({
      '@type': 'Product',
      description: 'Faith-inspired apparel.',
      brand: { '@type': 'Brand', name: 'Ethiopian Orthodox Heritage' },
      offers: { '@type': 'Offer', price: '25.00', priceCurrency: 'USD' },
    });
    expect((schema.offers as Record<string, unknown>)).not.toHaveProperty('availability');
  });

  it('uses a supported MIME type for a PDF digital document', () => {
    const download = {
      title: 'Prayer Guide',
      description: 'A digital prayer resource.',
      file_type: 'pdf',
      og_image_url: 'https://cdn.example/prayer-guide.jpg',
      price_cents: 0,
    } as unknown as Download;

    const schema = buildDigitalDocumentSchema(download, 'https://store.example/downloads/prayer-guide');

    expect(schema).toMatchObject({
      '@type': 'DigitalDocument',
      url: 'https://store.example/downloads/prayer-guide',
      image: 'https://cdn.example/prayer-guide.jpg',
      encodingFormat: 'application/pdf',
      offers: { price: '0.00', priceCurrency: 'USD' },
    });
  });
});
