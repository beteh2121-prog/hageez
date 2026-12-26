'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Eye, Send } from 'lucide-react';
import { asPortableTextBlocks, getPortableTextReadingTime } from '@/lib/blog/portableText';
import { createPortableTextComponents } from '@/features/blog/components/PortableTextComponents';
import { createClient } from '@/lib/supabase/client';
import BlogArticleSidebar, { type BlogSidebarPost } from '@/features/blog/components/BlogArticleSidebar';
import type { BlogPost, KdpBook } from '@/types';
import BlogArticleContent from '@/features/blog/components/BlogArticleContent';
import BlogProductAds from '@/features/blog/components/BlogProductAds';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ReadingProgress from '@/features/blog/components/ReadingProgress';
import { DEFAULT_SITE, DEFAULT_FOOTER, type SitePage, type SiteSettings, type FooterSettings } from '@/lib/supabase/settings';
import type { NavSection } from '@/lib/supabase/catalog';
import type { Category } from '@/types';
import { CORE_SECTION_SLUGS } from '@/lib/supabase/catalog';
import { childrenOf, descendantIds, publicCategories } from '@/lib/categories';

type Author = { name: string; image?: string | null; bio?: string | null };

type Props = {
  title: string;
  excerpt: string;
  slug: string;
  featuredImageUrl: string;
  featuredImageAlt: string;
  featuredImageCaption: string;
  content: unknown;
  author: Author | null;
  category: { name: string; slug: string } | null;
  tags: string[];
  publishedAt: string | null;
  isPublished: boolean;
  onBack: () => void;
  onPublish: () => void;
  publishing: boolean;
};

function getBodyImageUrl(block: Record<string, unknown>): string | null {
  const image = block.image as { url?: string; asset?: { url?: string } } | undefined;
  return (typeof block.url === 'string' ? block.url : null) ?? image?.url ?? image?.asset?.url ?? null;
}

export default function BlogPostPreview({
  title, excerpt, slug, featuredImageUrl, featuredImageAlt, featuredImageCaption, content, author, category, tags, publishedAt, isPublished, onBack, onPublish, publishing,
}: Props) {
  const blocks = useMemo(() => {
    const allBlocks = asPortableTextBlocks(content);
    return featuredImageUrl
      ? allBlocks.filter((block) => block._type !== 'imageBlock' || getBodyImageUrl(block as Record<string, unknown>) !== featuredImageUrl)
      : allBlocks;
  }, [content, featuredImageUrl]);
  const [bookMap, setBookMap] = useState<Record<string, KdpBook>>({});
  const [latestPosts, setLatestPosts] = useState<BlogSidebarPost[]>([]);
  const [productImages, setProductImages] = useState<{ merch?: string[]; books?: string[]; downloads?: string[]; ebooks?: string[] }>({});
  const [siteShell, setSiteShell] = useState<{
    site: SiteSettings;
    footer: FooterSettings;
    pages: SitePage[];
    sections: NavSection[];
    categories: Category[];
  }>({ site: DEFAULT_SITE, footer: DEFAULT_FOOTER, pages: [], sections: [], categories: [] });

  // Load the same public site settings and navigation data used by the
  // storefront layout so the preview includes the real site chrome.
  useEffect(() => {
    let active = true;
    const supabase = createClient();
    void Promise.all([
      supabase.from('site_settings').select('key,value'),
      supabase.from('site_pages').select('*').eq('published', true).order('sort_order', { ascending: true }),
      supabase.from('categories').select('*').order('sort_order', { ascending: true }).order('name', { ascending: true }),
    ]).then(([settingsResult, pagesResult, categoriesResult]) => {
      if (!active) return;
      const values = Object.fromEntries((settingsResult.data ?? []).map((row) => [row.key, row.value]));
      const categories = (categoriesResult.data ?? []) as Category[];
      setSiteShell({
        site: { ...DEFAULT_SITE, ...((values.site ?? {}) as Partial<SiteSettings>) },
        footer: { ...DEFAULT_FOOTER, ...((values.footer ?? {}) as Partial<FooterSettings>) },
        pages: (pagesResult.data ?? []) as SitePage[],
        sections: childrenOf(publicCategories(categories), null)
          .filter((item) => !(CORE_SECTION_SLUGS as readonly string[]).includes(item.slug))
          .map((item) => ({ slug: item.slug, name: item.name })),
        categories,
      });
    }).catch(() => {
      // Keep the public defaults if optional navigation/settings data is unavailable.
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!siteShell.categories.length) return;
    let active = true;
    const supabase = createClient();
    void Promise.all([
      supabase.from('merch').select('title,category_id,images,featured,created_at').eq('status', 'active').order('featured', { ascending: false }).order('created_at', { ascending: false }),
      supabase.from('kdp_books').select('cover_image_url').eq('is_published', true).order('sort_order', { ascending: true }),
      supabase.from('downloads').select('title,category_id,preview_url,cover_path,kind,created_at').order('created_at', { ascending: false }),
    ]).then(([merchResult, booksResult, downloadsResult]) => {
      if (!active) return;
      const categories = siteShell.categories;
      const merchRoot = categories.find((category) => category.slug === 'merch');
      const ebookRoot = categories.find((category) => category.slug === 'ebooks');
      const downloadRoot = categories.find((category) => category.slug === 'downloads');
      const merchIds = merchRoot ? descendantIds(categories, merchRoot.id) : new Set<string>();
      const ebookIds = ebookRoot ? descendantIds(categories, ebookRoot.id) : new Set<string>();
      const downloadIds = downloadRoot ? descendantIds(categories, downloadRoot.id) : new Set<string>();
      const merchRows = merchResult.data ?? [];
      const downloadRows = downloadsResult.data ?? [];
      const merchItems = merchRows.filter((item) => item.category_id && merchIds.has(item.category_id) && (item.images as { url?: string }[] | null)?.[0]?.url);
      const ebookMerch = merchRows.filter((item) => item.category_id && ebookIds.has(item.category_id) && (item.images as { url?: string }[] | null)?.[0]?.url);
      const ebookDownloads = downloadRows.filter((item) => item.category_id && ebookIds.has(item.category_id) && (item.preview_url || item.cover_path));
      const usableEbookMerch = ebookMerch.filter((item) => !/construction|spreadsheet|tracker|template|budget|calculator/i.test(item.title));
      const downloadItems = downloadRows.filter((item) => item.category_id && downloadIds.has(item.category_id) && item.kind !== 'ebook' && (item.preview_url || item.cover_path));
      setProductImages({
        merch: merchItems.map((item) => (item.images as { url?: string }[])[0]?.url).filter(Boolean) as string[],
        books: (booksResult.data ?? []).map((book) => book.cover_image_url).filter(Boolean) as string[],
        downloads: downloadItems.map((item) => item.preview_url || item.cover_path).filter(Boolean) as string[],
        ebooks: (usableEbookMerch.length ? usableEbookMerch : ebookMerch).map((item) => (item.images as { url?: string }[])[0]?.url)
          .concat(ebookDownloads.map((item) => item.preview_url || item.cover_path)).filter(Boolean) as string[],
      });
    });
    return () => { active = false; };
  }, [siteShell.categories]);

  useEffect(() => {
    const asins = [...new Set(blocks
      .filter((block) => block._type === 'kdpBookEmbed' && typeof block.bookAsin === 'string')
      .map((block) => String(block.bookAsin)))];
    if (!asins.length) { setBookMap({}); return; }
    let active = true;
    const supabase = createClient();
    void supabase.from('kdp_books').select('*').in('asin', asins).then(({ data }) => {
      if (active) setBookMap(Object.fromEntries((data ?? []).map((book) => [book.asin, book as KdpBook])));
    });
    return () => { active = false; };
  }, [blocks]);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    void supabase.from('blog_posts')
      .select('slug,title,excerpt,published_at,post_tags:blog_post_tags(tag:blog_tags(name))')
      .eq('status', 'published')
      .not('published_at', 'is', null)
      .lte('published_at', new Date().toISOString())
      .order('published_at', { ascending: false })
      .then(({ data }) => {
        if (!active) return;
        const posts = (data ?? []).filter((post) => post.slug !== slug).map((post) => ({
          slug: post.slug,
          title: post.title,
          excerpt: post.excerpt,
          publishedAt: post.published_at,
          tags: (post.post_tags ?? []).flatMap((relation) => relation.tag?.map((tag) => tag.name) ?? []).filter((tag): tag is string => Boolean(tag)),
        }));
        setLatestPosts(posts);
      });
    return () => { active = false; };
  }, [slug]);

  const components = createPortableTextComponents(bookMap);
  const readingTime = getPortableTextReadingTime(blocks);
  const previewPost: BlogPost = {
    _id: 'preview',
    title,
    subtitle: excerpt.trim() || null,
    slug,
    excerpt: excerpt.trim() || null,
    body: content,
    coverImage: featuredImageUrl || null,
    coverImageAlt: featuredImageAlt || title,
    coverImageCaption: featuredImageCaption || null,
    publishedAt: publishedAt ?? '',
    tags,
    featured: false,
    categories: category ? [{ _id: category.slug, title: category.name, slug: category.slug }] : [],
    author: author ? { _id: 'preview-author', name: author.name, image: author.image ?? null, bio: author.bio ?? null } : null,
    readingTime,
    seoTitle: null,
    seoDescription: null,
    seoKeywords: null,
    canonicalUrl: null,
    noIndex: false,
    ogImage: null,
    relatedPosts: [],
    tableOfContents: false,
  };

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-cream">
      <Navbar siteSettings={siteShell.site} extraPages={siteShell.pages} extraSections={siteShell.sections} />
      <ReadingProgress />
      <main className="flex min-h-screen flex-col pt-16">
        <article className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:py-12">
          <Link href="/blog" className="mb-8 inline-flex items-center gap-1 text-sm text-charcoal/50 transition-colors hover:text-brown">
            <ArrowLeft className="h-4 w-4" /> Back to Blog
          </Link>

          <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[280px_minmax(0,760px)_260px] xl:justify-center xl:gap-8 2xl:gap-10">
            <BlogProductAds categories={siteShell.categories} images={productImages} />
            <BlogArticleContent post={previewPost} blocks={blocks} components={components} preview />
            <BlogArticleSidebar posts={latestPosts} preview />
          </div>
        </article>
      </main>
      <Footer siteSettings={siteShell.site} footerSettings={siteShell.footer} extraPages={siteShell.pages} extraSections={siteShell.sections} />

      <div className="fixed inset-x-0 bottom-0 z-[110] flex min-h-16 flex-wrap items-center justify-between gap-3 border-t border-amber-300 bg-amber-50/95 px-4 py-2 shadow-lg backdrop-blur">
        <div className="flex items-start gap-3">
          <Eye className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
          <div>
            <p className="font-semibold text-amber-900">Private article preview</p>
            <p className="mt-1 text-sm text-amber-800">This preview uses the public article layout. It is not live until you publish.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onBack} className="btn-secondary inline-flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" /> Back to editor
          </button>
          <button type="button" disabled={publishing} onClick={onPublish} className="btn-primary inline-flex items-center gap-2 disabled:opacity-50">
            <Send className="h-4 w-4" /> {publishing ? (isPublished ? 'Saving…' : 'Publishing…') : (isPublished ? 'Save changes' : 'Publish article')}
          </button>
        </div>
      </div>
    </div>
  );
}
