import type { Metadata } from 'next';
import type { BlogPost, KdpBook } from '@/types';

export const revalidate = 600;

// Keep this route's initial module graph deliberately small. The storefront's
// minimal routes work in Workers; the previous article route failed before its
// static diagnostic branch could render. Load the CMS and renderer only after
// the diagnostic branch, and load optional subtrees only when requested.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams?: { __render?: string };
}): Promise<Metadata> {
  if (searchParams?.__render === 'static') {
    return { title: 'Blog route diagnostic' };
  }

  const { getNativeBlogPostBySlug } = await import('@/lib/blog/native');
  let post: BlogPost | null = null;
  try {
    post = await getNativeBlogPostBySlug(params.slug);
  } catch (error) {
    console.error('[blog] metadata lookup failed', error);
  }
  if (!post) return { title: 'Post not found' };

  return {
    title: post.seoTitle ?? post.title,
    description: post.seoDescription ?? post.excerpt ?? undefined,
    keywords: post.seoKeywords?.length ? post.seoKeywords : undefined,
    alternates: post.canonicalUrl ? { canonical: post.canonicalUrl } : undefined,
    robots: post.noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      title: post.seoTitle ?? post.title,
      description: post.seoDescription ?? post.excerpt ?? undefined,
      images: post.ogImage ? [post.ogImage] : post.coverImage ? [post.coverImage] : undefined,
    },
  };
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
  // This must remain ahead of every blog, Supabase, and renderer import.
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
  // The featured image is rendered once as the article hero, never again in the body.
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
      if (error) {
        console.error('[blog] KDP embed lookup failed:', error.message);
      } else {
        bookMap = Object.fromEntries((books ?? []).map((book) => [book.asin, book as KdpBook]));
      }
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

  const [
    { default: Link },
    { ArrowLeft },
    { default: ReadingProgress },
    { default: BlogArticleContent },
    { default: BlogArticleSidebar },
  ] = await Promise.all([
    import('next/link'),
    import('lucide-react'),
    import('@/features/blog/components/ReadingProgress'),
    import('@/features/blog/components/BlogArticleContent'),
    import('@/features/blog/components/BlogArticleSidebar'),
  ]);

  return (
    <>
      <ReadingProgress />
      <article className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
        <Link
          href="/blog"
          className="mb-8 inline-flex items-center gap-1 text-sm text-charcoal/50 transition-colors hover:text-brown"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Blog
        </Link>
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,760px)_260px] lg:justify-center xl:gap-12">
          <BlogArticleContent post={post} blocks={blocks} components={components} />
          <BlogArticleSidebar posts={sidebarPosts} initialQuery={searchParams?.q ?? ''} />
        </div>
      </article>
    </>
  );
}
