'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { PortableText } from '@portabletext/react';
import { ArrowLeft, Clock, Eye, Search, Send, Tag } from 'lucide-react';
import { asPortableTextBlocks } from '@/lib/blog/portableText';
import { createPortableTextComponents } from '@/features/blog/components/PortableTextComponents';
import { createClient } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils/formatDate';
import type { KdpBook } from '@/types';

type LatestPost = { slug: string; title: string; excerpt: string | null; published_at: string | null };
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
  category: string;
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

function estimateReadingTime(blocks: ReturnType<typeof asPortableTextBlocks>): number {
  const words = blocks.flatMap((block) => {
    const children = (block as { children?: { text?: string }[] }).children;
    return Array.isArray(children) ? children.map((child) => child.text ?? '') : [];
  }).join(' ').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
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
  const [latestPosts, setLatestPosts] = useState<LatestPost[]>([]);
  const [query, setQuery] = useState('');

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
      .select('slug,title,excerpt,published_at')
      .eq('status', 'published')
      .not('published_at', 'is', null)
      .lte('published_at', new Date().toISOString())
      .order('published_at', { ascending: false })
      .limit(12)
      .then(({ data }) => {
        if (active) setLatestPosts((data ?? []).filter((post) => post.slug !== slug) as LatestPost[]);
      });
    return () => { active = false; };
  }, [slug]);

  const matchingPosts = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return latestPosts.filter((post) => !normalized || [post.title, post.excerpt ?? ''].join(' ').toLocaleLowerCase().includes(normalized)).slice(0, 6);
  }, [latestPosts, query]);

  const components = createPortableTextComponents(bookMap);
  const readingTime = estimateReadingTime(blocks);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-brand-md border border-amber-300 bg-amber-50 p-4">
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

      <article className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
        <Link href="/blog" className="mb-8 inline-flex items-center gap-1 text-sm text-charcoal/50 transition-colors hover:text-brown">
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
              <form onSubmit={(event) => event.preventDefault()} role="search" className="mt-3 flex gap-2">
                <label htmlFor="preview-post-search" className="sr-only">Search blog posts</label>
                <input id="preview-post-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search articles..." className="min-w-0 flex-1 rounded border border-gold/30 bg-cream px-3 py-2 text-sm text-charcoal outline-none focus:border-gold" />
                <button type="submit" aria-label="Search posts" className="rounded bg-brown px-3 text-cream transition-colors hover:bg-gold"><Search className="h-4 w-4" /></button>
              </form>
            </section>
            <section className="rounded-brand-md border border-gold/20 bg-white/70 p-4">
              <h2 className="font-serif text-lg font-semibold text-brown">{query ? 'Search results' : 'Latest posts'}</h2>
              {matchingPosts.length > 0 ? (
                <ul className="mt-3 space-y-3">
                  {matchingPosts.map((post) => (
                    <li key={post.slug} className="border-b border-gold/10 pb-3 last:border-0 last:pb-0">
                      <Link href={'/blog/' + post.slug} className="text-sm font-medium leading-snug text-brown transition-colors hover:text-gold">{post.title}</Link>
                      {post.published_at && <p className="mt-1 text-xs text-charcoal/45">{formatDate(post.published_at)}</p>}
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-3 text-sm text-charcoal/55">{query ? 'No posts matched your search.' : 'No other published posts yet.'}</p>}
            </section>
          </aside>

          <div className="order-1 min-w-0 lg:order-2">
            {tags[0] && <span className="mb-4 inline-block rounded-full bg-gold px-3 py-1 text-xs text-cream">{tags[0]}</span>}
            <h1 className="font-serif text-3xl font-bold leading-tight text-brown md:text-5xl">{title || 'Untitled article'}</h1>
            {excerpt.trim() && <p className="mt-3 max-w-3xl text-lg leading-relaxed text-charcoal/70">{excerpt}</p>}
            {category && (
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-gold/30 px-3 py-1 text-xs text-brown">{category}</span>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-charcoal/50">
              {author?.name && <span>by {author.name}</span>}
              <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{readingTime} min read</span>
              <span>{publishedAt ? formatDate(publishedAt) : 'Preview · not published'}</span>
            </div>

            {featuredImageUrl && (
              <div className="relative mt-8 aspect-video overflow-hidden rounded-brand-md">
                <Image src={featuredImageUrl} alt={featuredImageAlt || title} fill sizes="(max-width: 768px) 100vw, 760px" className="object-cover" />
              </div>
            )}
            {featuredImageUrl && featuredImageCaption && <p className="mt-2 text-center text-xs text-charcoal/50">{featuredImageCaption}</p>}

            <div className="prose mt-10 max-w-none after:clear-both after:block after:content-['']">
              {blocks.length ? <PortableText value={blocks} components={components} /> : <p className="text-charcoal/50">No article content yet.</p>}
            </div>

            {tags.length > 0 && (
              <div className="mt-10 flex flex-wrap gap-2 border-t border-gold/15 pt-8">
                {tags.map((tag) => <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-cream-dark px-2.5 py-1 text-xs text-charcoal/60"><Tag className="h-3 w-3" />{tag}</span>)}
              </div>
            )}

            {author && (
              <div className="mt-10 flex items-center gap-4 border-t border-gold/15 pt-8">
                {author.image && <Image src={author.image} alt={author.name} width={56} height={56} className="rounded-full" />}
                <div>
                  <p className="font-serif text-base text-brown">{author.name}</p>
                  {author.bio && <p className="text-sm text-charcoal/60">{author.bio}</p>}
                </div>
              </div>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
