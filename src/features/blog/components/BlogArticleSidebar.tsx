'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { formatDate } from '@/lib/utils/formatDate';

export type BlogSidebarPost = {
  slug: string;
  title: string;
  excerpt?: string | null;
  publishedAt: string | null;
  tags: string[];
};

type Props = {
  posts: BlogSidebarPost[];
  initialQuery?: string;
  preview?: boolean;
};

export default function BlogArticleSidebar({ posts, initialQuery = '', preview = false }: Props) {
  const [query, setQuery] = useState(initialQuery);

  const matchingPosts = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return posts.filter((post) =>
      !normalized ||
      [post.title, post.excerpt ?? '', ...post.tags].join(' ').toLocaleLowerCase().includes(normalized)
    ).slice(0, 6);
  }, [posts, query]);

  return (
    <aside className="order-2 space-y-6 lg:order-2 lg:sticky lg:top-8">
      <section className="rounded-brand-md border border-gold/20 bg-white/70 p-4">
        <h2 className="font-serif text-lg font-semibold text-brown">Advertisement</h2>
        <div className="mt-3 flex min-h-[250px] items-center justify-center rounded border border-dashed border-gold/30 bg-cream-dark/40 px-4 text-center text-xs text-charcoal/45">
          Google Ads placement
        </div>
      </section>
      <section className="rounded-brand-md border border-gold/20 bg-white/70 p-4">
        <h2 className="font-serif text-lg font-semibold text-brown">Search posts</h2>
        <form
          action=""
          method={preview ? undefined : 'get'}
          onSubmit={preview ? (event) => event.preventDefault() : undefined}
          role="search"
          className="mt-3 flex gap-2"
        >
          <label htmlFor={preview ? 'preview-post-search' : 'blog-post-search'} className="sr-only">Search blog posts</label>
          <input
            id={preview ? 'preview-post-search' : 'blog-post-search'}
            type="search"
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search articles..."
            className="min-w-0 flex-1 rounded border border-gold/30 bg-cream px-3 py-2 text-sm text-charcoal outline-none focus:border-gold"
          />
          <button type="submit" aria-label="Search posts" className="rounded bg-brown px-3 text-cream transition-colors hover:bg-gold">
            <Search className="h-4 w-4" />
          </button>
        </form>
      </section>
      <section className="rounded-brand-md border border-gold/20 bg-white/70 p-4">
        <h2 className="font-serif text-lg font-semibold text-brown">{query ? 'Search results' : 'Latest posts'}</h2>
        {matchingPosts.length > 0 ? (
          <ul className="mt-3 space-y-3">
            {matchingPosts.map((post) => (
              <li key={post.slug} className="border-b border-gold/10 pb-3 last:border-0 last:pb-0">
                <Link href={'/blog/' + post.slug} className="text-sm font-medium leading-snug text-brown transition-colors hover:text-gold">{post.title}</Link>
                {post.publishedAt && <p className="mt-1 text-xs text-charcoal/45">{formatDate(post.publishedAt)}</p>}
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-sm text-charcoal/55">{query ? 'No posts matched your search.' : 'No other published posts yet.'}</p>}
      </section>
    </aside>
  );
}
