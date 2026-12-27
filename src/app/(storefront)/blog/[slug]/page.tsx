import type { Metadata } from 'next';
import type { BlogPost, KdpBook } from '@/types';
import { descendantIds } from '@/lib/categories';
export const revalidate = 600;

export async function generateMetadata({ params, searchParams }: { params: { slug: string }; searchParams?: { __render?: string } }): Promise<Metadata> {
  if (searchParams?.__render === 'static') return { title: 'Blog route diagnostic' };

  try {
    const [{ getNativeBlogPostBySlug }, { buildBlogSeo }, { normalizeSiteUrl }] = await Promise.all([
      import('@/lib/blog/native'),
      import('@/lib/blog/seo'),
      import('@/lib/utils/buildSeoMetadata'),
    ]);
    const post = await getNativeBlogPostBySlug(params.slug);
    if (!post) {
      return {
        title: 'Article not found',
        robots: { index: false, follow: false },
      };
    }

    const seo = buildBlogSeo(post, normalizeSiteUrl());
    return {
      title: seo.title,
      description: seo.description,
      keywords: seo.keywords.length ? seo.keywords : undefined,
      alternates: { canonical: seo.canonicalUrl },
      openGraph: {
        type: 'article',
        siteName: 'Ethiopian Orthodox Heritage',
        title: seo.title,
        description: seo.description,
        url: seo.canonicalUrl,
        publishedTime: post.publishedAt,
        authors: post.author?.name ? [post.author.name] : undefined,
        images: seo.ogImage ? [{ url: seo.ogImage, alt: post.coverImageAlt || post.title }] : undefined,
      },
      twitter: {
        card: 'summary_large_image',
        title: seo.title,
        description: seo.description,
        images: seo.ogImage ? [seo.ogImage] : undefined,
      },
    };
  } catch {
    return {
      title: 'Article unavailable',
      robots: { index: false, follow: false },
    };
  }
}


function getBodyImageUrl(block: Record<string, unknown>): string | null {
  const image = block.image as { url?: string; asset?: { url?: string } } | undefined;
  return (typeof block.url === 'string' ? block.url : null) ?? image?.url ?? image?.asset?.url ?? null;
}

export default async function BlogPostPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams?: { q?: string; __render?: string };
}) {
  // This branch must render without loading any blog, Supabase, or UI modules.
  if (searchParams?.__render === 'static') {
    return <main><h1>Blog route diagnostic</h1><p>Static route render succeeded.</p></main>;
  }

  const { getNativeBlogPostBySlug } = await import('@/lib/blog/native');
  const { notFound } = await import('next/navigation');
  let post: BlogPost | null = null;
  try {
    post = await getNativeBlogPostBySlug(params.slug);
  } catch (error) {
    console.error('[blog] post lookup failed', error);
  }
  if (!post) return notFound();

  if (searchParams?.__render === 'plain') {
    return <article className="mx-auto w-full max-w-7xl px-4 py-8"><h1>{post.title}</h1></article>;
  }

  const { asPortableTextBlocks } = await import('@/lib/blog/portableText');
  const allBlocks = asPortableTextBlocks(post.body);
  const blocks = post.coverImage
    ? allBlocks.filter((block) => block._type !== 'imageBlock' || getBodyImageUrl(block as Record<string, unknown>) !== post.coverImage)
    : allBlocks;

  const asins = blocks
    .filter((block) => block._type === 'kdpBookEmbed' && typeof block.bookAsin === 'string')
    .map((block) => block.bookAsin as string);

  let bookMap: Record<string, KdpBook> = {};
  if (asins.length > 0) {
    try {
      const { createStaticClient } = await import('@/lib/supabase/static');
      const supabase = createStaticClient();
      const { data: books, error } = await supabase.from('kdp_books').select('*').in('asin', asins);
      if (error) console.error('[blog] KDP embed lookup failed:', error.message);
      else bookMap = Object.fromEntries((books ?? []).map((book) => [book.asin, book as KdpBook]));
    } catch (error) {
      console.error('[blog] KDP embed lookup threw:', error instanceof Error ? error.message : 'Unknown error');
      bookMap = {};
    }
  }

  const { createPortableTextComponents } = await import('@/features/blog/components/PortableTextComponents');
  const components = createPortableTextComponents(bookMap);

  if (searchParams?.__render === 'article') {
    const [{ default: ReadingProgress }, { default: BlogArticleContent }] = await Promise.all([
      import('@/features/blog/components/ReadingProgress'),
      import('@/features/blog/components/BlogArticleContent'),
    ]);
    return (
      <>
        <ReadingProgress />
        <article className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
          <BlogArticleContent post={post} blocks={blocks} components={components} />
        </article>
      </>
    );
  }

  let latestPosts: BlogPost[] = [];
  try {
    const { getNativeBlogPosts } = await import('@/lib/blog/native');
    latestPosts = (await getNativeBlogPosts()).filter((item) => item.slug !== post.slug);
  } catch (error) {
    console.error('[blog] latest posts lookup failed', error);
  }

  const sidebarPosts = latestPosts.map((item) => ({
    slug: item.slug,
    title: item.title,
    excerpt: item.excerpt,
    publishedAt: item.publishedAt,
    tags: item.tags,
  }));

  if (searchParams?.__render === 'sidebar') {
    const [{ default: ReadingProgress }, { default: BlogArticleSidebar }] = await Promise.all([
      import('@/features/blog/components/ReadingProgress'),
      import('@/features/blog/components/BlogArticleSidebar'),
    ]);
    return (
      <>
        <ReadingProgress />
        <article className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
          <BlogArticleSidebar posts={sidebarPosts} initialQuery={searchParams?.q ?? ''} />
        </article>
      </>
    );
  }

  let productCategories: import('@/types').Category[] = [];
  let productImages: { merch?: string[]; books?: string[]; downloads?: string[]; ebooks?: string[] } = {};
  try {
    const [{ getCatalog }, { createStaticClient }] = await Promise.all([
      import('@/lib/supabase/catalog'),
      import('@/lib/supabase/static'),
    ]);
    const [catalog, { data: books }] = await Promise.all([
      getCatalog(),
      createStaticClient().from('kdp_books').select('cover_image_url').eq('is_published', true).order('sort_order', { ascending: true }),
    ]);
    productCategories = catalog.categories;
    const merchRoot = catalog.categories.find((category) => category.slug === 'merch');
    const ebookRoot = catalog.categories.find((category) => category.slug === 'ebooks');
    const downloadRoot = catalog.categories.find((category) => category.slug === 'downloads');
    const merchIds = merchRoot ? descendantIds(catalog.categories, merchRoot.id) : new Set<string>();
    const ebookIds = ebookRoot ? descendantIds(catalog.categories, ebookRoot.id) : new Set<string>();
    const downloadIds = downloadRoot ? descendantIds(catalog.categories, downloadRoot.id) : new Set<string>();
    const merchItems = catalog.items.filter((item) =>
      item.kind === 'merch' && Boolean(item.category_id && merchIds.has(item.category_id)) &&
      Boolean(item.merch.images?.[0]?.url),
    );
    const ebookItems = catalog.items.filter((item) => Boolean(item.category_id && ebookIds.has(item.category_id)));
    const usableEbooks = ebookItems.filter((item) =>
      !/construction|spreadsheet|tracker|template|budget|calculator/i.test(item.title) &&
      (item.kind === 'merch' ? Boolean(item.merch.images?.[0]?.url) : Boolean(item.download.preview_url || item.download.cover_path)),
    );
    const ebookFallback = ebookItems.filter((item) =>
      item.kind === 'merch' ? Boolean(item.merch.images?.[0]?.url) : Boolean(item.download.preview_url || item.download.cover_path),
    );
    const downloadItems = catalog.items.filter((item) =>
      item.kind === 'download' && Boolean(item.category_id && downloadIds.has(item.category_id)) &&
      item.download.kind !== 'ebook' && Boolean(item.download.preview_url || item.download.cover_path),
    );
    productImages = {
      merch: merchItems.map((item) => item.kind === 'merch' ? item.merch.images[0]?.url : null).filter((url): url is string => Boolean(url)),
      books: (books ?? []).map((book) => book.cover_image_url).filter((url): url is string => Boolean(url)),
      downloads: downloadItems.map((item) => item.kind === 'download' ? item.download.preview_url || item.download.cover_path : null).filter((url): url is string => Boolean(url)),
      ebooks: (usableEbooks.length ? usableEbooks : ebookFallback).map((item) =>
        item.kind === 'merch' ? item.merch.images?.[0]?.url : item.download.preview_url || item.download.cover_path,
      ).filter((url): url is string => Boolean(url)),
    };
  } catch (error) {
    console.error('[blog] promotional category lookup failed', error);
  }

  const [
    { default: Link },
    { ArrowLeft },
    { default: ReadingProgress },
    { default: BlogArticleContent },
    { default: BlogArticleSidebar },
    { default: BlogProductAds },
    { default: SchemaScript },
    { buildBlogPostingSchema, buildBlogSeo },
    { normalizeSiteUrl },
  ] = await Promise.all([
    import('next/link'),
    import('lucide-react'),
    import('@/features/blog/components/ReadingProgress'),
    import('@/features/blog/components/BlogArticleContent'),
    import('@/features/blog/components/BlogArticleSidebar'),
    import('@/features/blog/components/BlogProductAds'),
    import('@/components/shared/SchemaScript'),
    import('@/lib/blog/seo'),
    import('@/lib/utils/buildSeoMetadata'),
  ]);

  const articleSeo = buildBlogSeo(post, normalizeSiteUrl());
  const articleSchema = buildBlogPostingSchema(post, articleSeo);

  return (
    <>
      <SchemaScript schema={articleSchema} />
      <ReadingProgress />
      <article className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:py-12">
        <Link
          href="/blog"
          className="mb-8 inline-flex items-center gap-1 text-sm text-charcoal/50 transition-colors hover:text-brown"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Blog
        </Link>
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[280px_minmax(0,760px)_260px] xl:justify-center xl:gap-8 2xl:gap-10">
          <BlogProductAds categories={productCategories} images={productImages} />
          <BlogArticleContent post={post} blocks={blocks} components={components} />
          <BlogArticleSidebar posts={sidebarPosts} initialQuery={searchParams?.q ?? ''} />
        </div>
      </article>
    </>
  );
}
