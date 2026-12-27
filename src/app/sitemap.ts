import type { MetadataRoute } from 'next';
import { CORE_SECTION_SLUGS, getCatalog, type CatalogData } from '@/lib/supabase/catalog';
import { getNativeBlogPosts } from '@/lib/blog/native';
import { buildBlogSeo } from '@/lib/blog/seo';
import { createStaticClient } from '@/lib/supabase/static';
import { descendantIds, publicCategories } from '@/lib/categories';
import { productPath } from '@/lib/fourthwall/routes';
import { normalizeSiteUrl } from '@/lib/utils/buildSeoMetadata';
import { parseSitemapLastModified } from '@/lib/seo/sitemap';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = normalizeSiteUrl();

  const catalogPromise: Promise<CatalogData> = getCatalog().catch(
    (): CatalogData => ({ categories: [], items: [] }),
  );
  const booksPromise: Promise<{ asin: string; updated_at: string | null }[]> = (async () => {
    try {
      const supabase = createStaticClient();
      const { data, error } = await supabase
        .from('kdp_books')
        .select('asin,updated_at')
        .eq('is_published', true);
      return error ? [] : (data ?? []) as { asin: string; updated_at: string | null }[];
    } catch {
      return [];
    }
  })();
  const postsPromise = getNativeBlogPosts().catch(() => []);
  const [catalog, books, posts] = await Promise.all([catalogPromise, booksPromise, postsPromise]);

  const entries = new Map<string, MetadataRoute.Sitemap[number]>();
  const addUrl = (
    url: string,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] = 'monthly',
    lastModified?: string | null,
  ) => {
    const date = parseSitemapLastModified(lastModified);
    entries.set(url, {
      url,
      priority,
      changeFrequency,
      ...(date ? { lastModified: date } : {}),
    });
  };
  const add = (
    path: string,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] = 'monthly',
    lastModified?: string | null,
  ) => {
    addUrl(new URL(path, siteUrl).toString(), priority, changeFrequency, lastModified);
  };

  add('/', 1, 'weekly');
  add('/shop', 0.8, 'weekly');
  add('/ebooks', 0.8, 'weekly');
  add('/downloads', 0.8, 'weekly');
  add('/books', 0.8, 'weekly');
  add('/blog', 0.8, 'daily');
  add('/about', 0.5, 'yearly');
  add('/contact', 0.4, 'yearly');

  const digitalProductIds = new Set(catalog.items
    .filter((item) => item.kind === 'download' && item.download.fourthwall_product_id)
    .map((item) => item.kind === 'download' ? item.download.fourthwall_product_id as string : ''));

  for (const item of catalog.items) {
    if (item.kind === 'merch') {
      if (!digitalProductIds.has(item.merch.fourthwall_id)) add(productPath(item.merch.slug), 0.7, 'weekly', item.merch.updated_at);
    } else {
      add(`/downloads/${encodeURIComponent(item.download.slug)}`, 0.7, 'monthly', item.download.updated_at);
    }
  }

  for (const book of books) {
    add(`/books/${encodeURIComponent(book.asin)}`, 0.7, 'monthly', book.updated_at);
  }

  for (const post of posts) {
    const seo = buildBlogSeo(post, siteUrl);
    if (new URL(seo.canonicalUrl).origin === siteUrl) {
      addUrl(seo.canonicalUrl, 0.7, 'weekly', post.updatedAt ?? post.publishedAt);
    }
  }

  for (const category of publicCategories(catalog.categories)) {
    if ((CORE_SECTION_SLUGS as readonly string[]).includes(category.slug)) continue;
    const categoryIds = descendantIds(catalog.categories, category.id);
    const hasPublicItems = catalog.items.some((item) => item.category_id && categoryIds.has(item.category_id));
    if (hasPublicItems) add(`/c/${encodeURIComponent(category.slug)}`, 0.6, 'weekly');
  }

  return [...entries.values()];
}
