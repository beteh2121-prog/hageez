import type { BlogPost } from '@/types';
import { absoluteSeoImage, cleanSeoText, normalizeSiteUrl } from '@/lib/utils/buildSeoMetadata';

const SITE_NAME = 'Ethiopian Orthodox Heritage';

export interface BlogSeoMetadata {
  title: string;
  description: string;
  canonicalUrl: string;
  ogImage: string;
  ogImageAlt: string;
  keywords: string[];
}

function canonicalFromPost(value: string | null, fallback: string): string {
  if (value) {
    try {
      const parsed = new URL(value);
      if (
        (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        parsed.hostname !== 'localhost' &&
        parsed.hostname !== '127.0.0.1' &&
        !parsed.username &&
        !parsed.password
      ) {
        parsed.search = '';
        parsed.hash = '';
        return parsed.toString();
      }
    } catch {
      // Invalid custom canonicals safely fall back to the article URL.
    }
  }
  return fallback;
}

export function buildBlogSeo(post: BlogPost, siteUrl: string): BlogSeoMetadata {
  const origin = normalizeSiteUrl(siteUrl);
  const title = cleanSeoText(post.seoTitle) || `${cleanSeoText(post.title)} | ${SITE_NAME}`;
  const description =
    cleanSeoText(post.seoDescription) ||
    cleanSeoText(post.excerpt) ||
    `Read ${cleanSeoText(post.title)} on ${SITE_NAME}.`;
  const fallbackCanonical = new URL(`/blog/${encodeURIComponent(post.slug)}`, origin).toString();
  const customImage = absoluteSeoImage(post.ogImage);
  const coverImage = absoluteSeoImage(post.coverImage);

  return {
    title,
    description: description.slice(0, 160),
    canonicalUrl: canonicalFromPost(post.canonicalUrl, fallbackCanonical),
    ogImage: customImage || coverImage,
    ogImageAlt: customImage ? cleanSeoText(post.title) : cleanSeoText(post.coverImageAlt) || cleanSeoText(post.title),
    keywords: [...new Set(post.tags.map(cleanSeoText).filter(Boolean))],
  };
}

export function buildBlogPostingSchema(post: BlogPost, seo: BlogSeoMetadata): Record<string, unknown> {
  const publishedAt = Number.isNaN(Date.parse(post.publishedAt)) ? undefined : post.publishedAt;
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: cleanSeoText(post.title),
    description: seo.description,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': seo.canonicalUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
    },
  };

  if (publishedAt) schema.datePublished = publishedAt;
  if (seo.ogImage) schema.image = [seo.ogImage];
  if (post.author?.name) {
    schema.author = {
      '@type': 'Person',
      name: cleanSeoText(post.author.name),
    };
  }
  if (post.categories[0]?.title) schema.articleSection = cleanSeoText(post.categories[0].title);
  if (seo.keywords.length) schema.keywords = seo.keywords;

  return schema;
}
