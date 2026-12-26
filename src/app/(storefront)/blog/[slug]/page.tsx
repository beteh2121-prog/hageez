import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { ArrowLeft, Clock, Tag, Search } from 'lucide-react';
import { PortableText } from '@portabletext/react';
import { getNativeBlogPostBySlug, getNativeBlogPosts } from '@/lib/blog/native';
import { createStaticClient } from '@/lib/supabase/static';
import { asPortableTextBlocks } from '@/lib/blog/portableText';
import { createPortableTextComponents } from '@/features/blog/components/PortableTextComponents';
import ReadingProgress from '@/features/blog/components/ReadingProgress';
import TableOfContents from '@/features/blog/components/TableOfContents';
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
  const matchingPosts = (query
    ? latestPosts.filter((item) => [item.title, item.excerpt ?? '', ...item.tags].join(' ').toLocaleLowerCase().includes(query))
    : latestPosts).slice(0, 6);
  const asins = blocks
    .filter((block) => block._type === 'kdpBookEmbed' && typeof block.bookAsin === 'string')
    .map((block) => block.bookAsin as string);

  let bookMap: Record<string, KdpBook> = {};

  if (asins.length > 0) {
    const supabase = createStaticClient();
    const { data: books } = await supabase.from('kdp_books').select('*').in('asin', asins);
    bookMap = Object.fromEntries((books ?? []).map((book) => [book.asin, book as KdpBook]));
  }

  const components = createPortableTextComponents(bookMap);
  const headingBlocks = blocks.filter((block) => block._type === 'block');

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

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[260px_minmax(0,760px)] lg:justify-center xl:gap-12">
          <aside className="order-2 space-y-6 lg:order-1 lg:sticky lg:top-8">
            <section className="rounded-brand-md border border-gold/20 bg-white/70 p-4">
              <h2 className="font-serif text-lg font-semibold text-brown">Advertisement</h2>
              <div className="mt-3 flex min-h-[250px] items-center justify-center rounded border border-dashed border-gold/30 bg-cream-dark/40 px-4 text-center text-xs text-charcoal/45">
                Google Ads placement
              </div>
            </section>
            <section className="rounded-brand-md border border-gold/20 bg-white/70 p-4">
              <h2 className="font-serif text-lg font-semibold text-brown">Search posts</h2>
              <form action="" method="get" role="search" className="mt-3 flex gap-2">
                <label htmlFor="blog-post-search" className="sr-only">Search blog posts</label>
                <input id="blog-post-search" type="search" name="q" defaultValue={searchParams?.q ?? ''} placeholder="Search articles..." className="min-w-0 flex-1 rounded border border-gold/30 bg-cream px-3 py-2 text-sm text-charcoal outline-none focus:border-gold" />
                <button type="submit" aria-label="Search posts" className="rounded bg-brown px-3 text-cream transition-colors hover:bg-gold"><Search className="h-4 w-4" /></button>
              </form>
            </section>
            <section className="rounded-brand-md border border-gold/20 bg-white/70 p-4">
              <h2 className="font-serif text-lg font-semibold text-brown">{query ? 'Search results' : 'Latest posts'}</h2>
              {matchingPosts.length > 0 ? (
                <ul className="mt-3 space-y-3">
                  {matchingPosts.map((item) => (
                    <li key={item.slug} className="border-b border-gold/10 pb-3 last:border-0 last:pb-0">
                      <Link href={'/blog/' + item.slug} className="text-sm font-medium leading-snug text-brown transition-colors hover:text-gold">{item.title}</Link>
                      <p className="mt-1 text-xs text-charcoal/45">{formatDate(item.publishedAt)}</p>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-3 text-sm text-charcoal/55">{query ? 'No posts matched your search.' : 'No other published posts yet.'}</p>}
            </section>
          </aside>
          <div className="order-1 min-w-0 lg:order-2">
            {post.tags?.[0] && (
              <span className="mb-4 inline-block rounded-full bg-gold px-3 py-1 text-xs text-cream">
                {post.tags[0]}
              </span>
            )}
            <h1 className="font-serif text-3xl font-bold leading-tight text-brown md:text-5xl">{post.title}</h1>
            {post.subtitle && <p className="mt-3 max-w-3xl text-lg leading-relaxed text-charcoal/70">{post.subtitle}</p>}
            {post.categories?.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {post.categories.map((category) => (
                  <span key={category._id} className="rounded-full border border-gold/30 px-3 py-1 text-xs text-brown">
                    {category.title}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-charcoal/50">
              {post.author?.name && <span>by {post.author.name}</span>}
              {post.readingTime && (
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {post.readingTime} min read
                </span>
              )}
              <span>{formatDate(post.publishedAt)}</span>
            </div>

            {post.coverImage && (
              <div className="relative mt-8 aspect-video overflow-hidden rounded-brand-md">
                <Image src={post.coverImage} alt={post.coverImageAlt || post.title} fill className="object-cover" />
              </div>
            )}
            {post.coverImage && post.coverImageCaption && (
              <p className="mt-2 text-center text-xs text-charcoal/50">{post.coverImageCaption}</p>
            )}

            {post.tableOfContents && (
              <div className="mt-6 lg:hidden">
                <TableOfContents blocks={headingBlocks} />
              </div>
            )}

            <div className="prose mt-10 max-w-none after:clear-both after:block after:content-['']">
              <PortableText value={blocks} components={components} />
            </div>

            {post.tags && post.tags.length > 0 && (
              <div className="mt-10 flex flex-wrap gap-2 border-t border-gold/15 pt-8">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full bg-cream-dark px-2.5 py-1 text-xs text-charcoal/60"
                  >
                    <Tag className="h-3 w-3" />
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {post.author && (
              <div className="mt-10 flex items-center gap-4 border-t border-gold/15 pt-8">
                {post.author.image && (
                  <Image
                    src={post.author.image}
                    alt={post.author.name}
                    width={56}
                    height={56}
                    className="rounded-full"
                  />
                )}
                <div>
                  <p className="font-serif text-base text-brown">{post.author.name}</p>
                  {post.author.bio && <p className="text-sm text-charcoal/60">{post.author.bio}</p>}
                </div>
              </div>
            )}

            {post.relatedPosts.length > 0 && (
              <div className="mt-10">
                <h2 className="font-serif text-2xl font-bold text-brown">Related Posts</h2>
                <ul className="mt-4 flex flex-col gap-2">
                  {post.relatedPosts.map((related) => (
                    <li key={related.slug}>
                      <Link href={`/blog/${related.slug}`} className="text-gold hover:underline">
                        {related.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {post.tableOfContents && (
            <div className="hidden lg:block">
              <TableOfContents blocks={headingBlocks} />
            </div>
          )}
          </div>
        </div>
      </article>
    </>
  );
}
