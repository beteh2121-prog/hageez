import { describe, expect, it } from 'vitest';
import type { BlogPost } from '@/types';
import { buildBlogPostingSchema, buildBlogSeo } from '@/lib/blog/seo';

const post = {
  title: 'The Ethiopian Orthodox Calendar',
  slug: 'ethiopian-orthodox-calendar',
  excerpt: 'An introduction to the liturgical calendar.',
  publishedAt: '2026-12-20T12:00:00.000Z',
  seoTitle: 'Understanding the Ethiopian Orthodox Calendar',
  seoDescription: 'Learn how the Ethiopian Orthodox liturgical calendar works.',
  canonicalUrl: null,
  ogImage: null,
  coverImage: 'https://cdn.example/calendar.jpg',
  tags: ['calendar', 'liturgy'],
  categories: [{ _id: 'category-1', title: 'Faith & Practice', slug: 'faith-practice' }],
  author: { _id: 'author-1', name: 'Abba Example', image: null, bio: null },
} as unknown as BlogPost;

describe('native blog SEO', () => {
  it('builds article-specific metadata and canonical URL fallbacks', () => {
    const seo = buildBlogSeo(post, 'https://store.example');

    expect(seo.title).toBe('Understanding the Ethiopian Orthodox Calendar');
    expect(seo.description).toBe('Learn how the Ethiopian Orthodox liturgical calendar works.');
    expect(seo.canonicalUrl).toBe('https://store.example/blog/ethiopian-orthodox-calendar');
    expect(seo.ogImage).toBe('https://cdn.example/calendar.jpg');
    expect(seo.ogImageAlt).toBe('The Ethiopian Orthodox Calendar');
    expect(seo.keywords).toEqual(['calendar', 'liturgy']);
  });

  it('rejects invalid custom canonical URLs', () => {
    const seo = buildBlogSeo({ ...post, canonicalUrl: 'javascript:alert(1)' } as BlogPost, 'https://store.example');
    expect(seo.canonicalUrl).toBe('https://store.example/blog/ethiopian-orthodox-calendar');
  });

  it('uses valid custom canonical URLs and emits fact-based BlogPosting schema', () => {
    const customPost = { ...post, canonicalUrl: 'https://publisher.example/original-article' } as BlogPost;
    const seo = buildBlogSeo(customPost, 'https://store.example');
    const schema = buildBlogPostingSchema(customPost, seo);

    expect(seo.canonicalUrl).toBe('https://publisher.example/original-article');
    expect(schema).toMatchObject({
      '@type': 'BlogPosting',
      headline: 'The Ethiopian Orthodox Calendar',
      datePublished: '2026-12-20T12:00:00.000Z',
      articleSection: 'Faith & Practice',
      keywords: ['calendar', 'liturgy'],
      author: { '@type': 'Person', name: 'Abba Example' },
    });
    expect(schema).not.toHaveProperty('dateModified');
    expect(schema).not.toHaveProperty('aggregateRating');
  });
});


  it('removes tracking query strings and fragments from canonical URLs', () => {
    const customPost = {
      ...post,
      canonicalUrl: 'https://publisher.example/original-article?utm_source=social#section',
    } as BlogPost;
    expect(buildBlogSeo(customPost, 'https://store.example').canonicalUrl).toBe(
      'https://publisher.example/original-article',
    );
  });
