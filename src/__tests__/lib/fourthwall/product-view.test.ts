import { describe, expect, it } from 'vitest';
import { buildProductJsonLd, buildProductView, type ProductView } from '@/lib/fourthwall/product-view';
import { lowestPriceCents, type FourthwallStorefrontProduct } from '@/lib/fourthwall/client';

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

  it('falls back safely when the Fourthwall API returns incomplete image or variant data', () => {
    const malformed = {
      id: 'fw-product-2',
      slug: 'incomplete-product',
      name: 'Incomplete Product',
      images: null,
      variants: [
        { id: 'broken', name: 'Broken', unitPrice: null },
        { id: 'valid', name: 'Standard', unitPrice: { value: 19.99, currency: 'USD' }, images: null },
      ],
    } as unknown as FourthwallStorefrontProduct;

    const view = buildProductView(malformed);

    expect(view.name).toBe('Incomplete Product');
    expect(view.images).toEqual([]);
    expect(view.variants).toHaveLength(1);
    expect(view.variants[0]?.id).toBe('valid');
  });

  it('falls back to a valid bundle price when API variant prices are incomplete', () => {
    const malformed = {
      id: 'fw-bundle-1',
      slug: 'incomplete-bundle',
      name: 'Incomplete Bundle',
      images: [],
      variants: [{ id: 'broken', name: 'Broken', unitPrice: null }],
      price: { value: 17.5, currency: 'USD' },
    } as unknown as FourthwallStorefrontProduct;

    expect(lowestPriceCents(malformed)).toBe(1750);
  });

  it('omits invalid empty aggregate offers when a product has no variants', () => {
    const schema = buildProductJsonLd({ ...baseView, variants: [], images: [] }, 'https://store.example/product/bundle', '');

    expect(schema).not.toHaveProperty('offers');
    expect(schema).not.toHaveProperty('image');
    expect(schema.description).toBeUndefined();
  });
});
