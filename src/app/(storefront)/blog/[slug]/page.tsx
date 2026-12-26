import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getNativeBlogPostBySlug, getNativeBlogPosts } from '@/lib/blog/native';
import { createStaticClient } from '@/lib/supabase/static';
import { asPortableTextBlocks } from '@/lib/blog/portableText';
import { createPortableTextComponents } from '@/features/blog/components/PortableTextComponents';
import ReadingProgress from '@/features/blog/components/ReadingProgress';
import BlogArticleContent from '@/features/blog/components/BlogArticleContent';\nimport BlogArticleSidebar from '@/features/blog/components/BlogArticleSidebar';
import { formatDate } from '@/lib/utils/formatDate';
import type { BlogPost, KdpBook } from '@/types';

export const revalidate = 600;

// Blog content is fetched at request time so builds do not depend on live CMS credentials.
// With dynamicParams enabled (the Next.js default), published slugs are rendered on demand.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  let post: BlogPost | null = null;
  try {
    post = await getNativeBlogPostBySlug(params.slug);
  } catch {
    post = null;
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

export default async function BlogPostPage({ params, searchParams }: { params: { slug: string }; searchParams?: { q?: string } }) {
  let post = null;
  try {
    post = await getNativeBlogPostBySlug(params.slug);
  } catch {
    post = null;
  }
  if (!post) notFound();

  const allBlocks = asPortableTextBlocks(post.body);
  // The featured image is rendered once as the article hero, never again in the body.
  const blocks = post.coverImage
    ? allBlocks.filter((block) => block._type !== 'imageBlock' || getBodyImageUrl(block as Record<string, unknown>) !== post.coverImage)
    : allBlocks;

  let latestPosts: BlogPost[] = [];
  try {
    latestPosts = (await getNativeBlogPosts()).filter((item) => item.slug !== post.slug);
  } catch {
    latestPosts = [];
  }
  const query = (searchParams?.q ?? '').trim().toLocaleLowerCase();
  const asins = blocks
    .filter((block) => block._type === 'kdpBookEmbed' && typeof block.bookAsin === 'string')
    .map((block) => block.bookAsin as string);

  let bookMap: Record<string, KdpBook> = {};

  if (asins.length > 0) {
    try {
      const supabase = createStaticClient();
      const { data: books, error } = await supabase.from('kdp_books').select('*').in('asin', asins);
      if (error) {
        // Book promotion data is optional; a failed lookup must not take down
        // the entire public article page.
        console.error('[blog] KDP embed lookup failed:', error.message);
      } else {
        bookMap = Object.fromEntries((books ?? []).map((book) => [book.asin, book as KdpBook]));
      }
    } catch (error) {
      // Keep the article readable even if the optional book lookup fails at runtime.
      console.error('[blog] KDP embed lookup threw:', error instanceof Error ? error.message : 'Unknown error');
      bookMap = {};
    }
  }

  const components = createPortableTextComponents(bookMap);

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
          <BlogArticleSidebar posts={latestPosts.map((item) => ({ slug: item.slug, title: item.title, excerpt: item.excerpt, publishedAt: item.publishedAt, tags: item.tags }))} initialQuery={searchParams?.q ?? ""} />\n          <BlogArticleContent post={post} blocks={blocks} components={components} />

        </div>
      </article>
    </>
  );
}
