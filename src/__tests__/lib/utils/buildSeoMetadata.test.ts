import { describe, expect, it } from 'vitest';
import type { Download, KdpBook, Merch } from '@/types';
import {
  absoluteSeoImage,
  buildBookSeo,
  buildCollectionSeo,
  buildDownloadSeo,
  buildMerchSeo,
  cleanSeoText,
  normalizeSiteUrl,
} from '@/lib/utils/buildSeoMetadata';

describe('shared SEO metadata helpers', () => {
  it('never emits localhost as the canonical site origin', () => {
    expect(normalizeSiteUrl('http://localhost:3000')).toBe(
      'https://ethio-orthodox-store.beteh2121.workers.dev',
    );
    expect(normalizeSiteUrl('https://store.example/path/')).toBe('https://store.example');
  });

  it('cleans markup and whitespace from descriptions', () => {
    expect(cleanSeoText('<p>Faith &amp; history</p><script>alert(1)</script>')).toBe('Faith & history');
  });

  it('accepts only absolute HTTP(S) social image URLs', () => {
    expect(absoluteSeoImage('https://cdn.example/image.jpg')).toBe('https://cdn.example/image.jpg');
    expect(absoluteSeoImage('/private/storage/image.jpg')).toBe('');
    expect(absoluteSeoImage('javascript:alert(1)')).toBe('');
    expect(absoluteSeoImage('https://user:pass@cdn.example/image.jpg')).toBe('');
    expect(absoluteSeoImage('http://localhost:3000/image.jpg')).toBe('');
  });

  it('uses a non-empty fallback when custom merchandise SEO fields are blank', () => {
    const product = {
      title: 'Orthodox Study Shirt',
      slug: 'orthodox-study-shirt',
      description: '<p>Wear your faith.</p>',
      seo_title: ' ',
      seo_description: '',
      seo_keywords: [' Faith ', 'Faith', ''],
      og_image_url: '/relative/image.jpg',
      images: [{ url: 'https://cdn.example/shirt.jpg', alt: 'Shirt' }],
      tags: ['shirt'],
    } as unknown as Merch;

    const seo = buildMerchSeo(product, 'https://store.example');

    expect(seo.title).toBe('Orthodox Study Shirt | Ethiopian Orthodox Heritage');
    expect(seo.description).toBe('Wear your faith.');
    expect(seo.keywords).toEqual(['Faith']);
    expect(seo.ogImage).toBe('https://cdn.example/shirt.jpg');
    expect(seo.canonicalUrl).toBe('https://store.example/USD/product/orthodox-study-shirt');
  });

  it('does not treat a storage key as a public download social image', () => {
    const download = {
      title: 'Prayer Guide',
      slug: 'prayer-guide',
      description: 'A guide to daily prayer.',
      seo_title: null,
      seo_description: null,
      seo_keywords: [],
      og_image_url: null,
      cover_path: 'covers/prayer-guide.jpg',
    } as unknown as Download;

    const seo = buildDownloadSeo(download, 'https://store.example');

    expect(seo.description).toBe('A guide to daily prayer.');
    expect(seo.ogImage).toBe('');
    expect(seo.canonicalUrl).toBe('https://store.example/downloads/prayer-guide');
  });

  it('uses the visible custom book description and cover image fallback', () => {
    const book = {
      title: 'Lives of the Saints',
      author: 'Abba Example',
      asin: 'B012345678',
      description: 'Short description',
      custom_description: '<p>Expanded book description.</p>',
      seo_title: null,
      seo_description: null,
      seo_keywords: null,
      og_image_url: null,
      cover_image_url: 'https://cdn.example/book.jpg',
      tags: ['saints'],
      categories: ['Orthodox Books'],
    } as unknown as KdpBook;

    const seo = buildBookSeo(book, 'https://store.example');

    expect(seo.description).toBe('Expanded book description.');
    expect(seo.ogImage).toBe('https://cdn.example/book.jpg');
    expect(seo.keywords).toEqual(['saints', 'Orthodox Books']);
    expect(seo.canonicalUrl).toBe('https://store.example/books/B012345678');
  });
});


describe('collection page SEO', () => {
  it('provides stable canonical, Open Graph, and Twitter metadata', () => {
    const seo = buildCollectionSeo(
      'Orthodox Books',
      'Explore Ethiopian Orthodox books.',
      '/books',
      'https://store.example',
    );

    expect(seo).toMatchObject({
      title: 'Orthodox Books | Ethiopian Orthodox Heritage',
      description: 'Explore Ethiopian Orthodox books.',
      alternates: { canonical: 'https://store.example/books' },
      openGraph: {
        type: 'website',
        siteName: 'Ethiopian Orthodox Heritage',
        url: 'https://store.example/books',
      },
      twitter: { card: 'summary_large_image' },
    });
  });
});
