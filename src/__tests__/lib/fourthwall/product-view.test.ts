import { describe, expect, it } from 'vitest';
import { buildProductJsonLd, type ProductView } from '@/lib/fourthwall/product-view';

const baseView: ProductView = {
  id: 'fw-product-1',
  slug: 'orthodox-shirt',
  name: 'Orthodox Shirt',
  currency: 'USD',
  images: [{ url: 'https://cdn.example/shirt.jpg', alt: 'Orthodox shirt' }],
  options: [],
  variants: [{
    id: 'variant-1',
    label: 'Medium',
    optionValues: { size: 'M' },
    price: 24.99,
    compareAtPrice: null,
    images: [],
    available: true,
    maxQuantity: 10,
    lowStock: null,
  }],
  soldOut: false,
};

describe('Fourthwall Product JSON-LD', () => {
  it('includes the brand and a real aggregate offer from available variants', () => {
    const schema = buildProductJsonLd(baseView, 'https://store.example/USD/product/orthodox-shirt', 'A faith-inspired shirt.');

    expect(schema).toMatchObject({
      '@type': 'Product',
      name: 'Orthodox Shirt',
      brand: { '@type': 'Brand', name: 'Ethiopian Orthodox Heritage' },
      offers: {
        '@type': 'AggregateOffer',
        priceCurrency: 'USD',
        lowPrice: 24.99,
        highPrice: 24.99,
        offerCount: 1,
        availability: 'https://schema.org/InStock',
      },
    });
  });

  it('omits invalid empty aggregate offers when a product has no variants', () => {
    const schema = buildProductJsonLd({ ...baseView, variants: [], images: [] }, 'https://store.example/product/bundle', '');

    expect(schema).not.toHaveProperty('offers');
    expect(schema).not.toHaveProperty('image');
    expect(schema.description).toBeUndefined();
  });
});
