'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { PortableText } from '@portabletext/react';
import { ArrowLeft, Send, Eye } from 'lucide-react';
import { asPortableTextBlocks } from '@/lib/blog/portableText';
import { createPortableTextComponents } from '@/features/blog/components/PortableTextComponents';
import { createClient } from '@/lib/supabase/client';
import type { KdpBook } from '@/types';

type Props = {
  title: string;
  excerpt: string;
  featuredImageUrl: string;
  featuredImageAlt: string;
  featuredImageCaption: string;
  content: unknown;
  author: string;
  category: string;
  tags: string[];
  onBack: () => void;
  onPublish: () => void;
  publishing: boolean;
};

export default function BlogPostPreview({
  title, excerpt, featuredImageUrl, featuredImageAlt, featuredImageCaption, content, author, category, tags, onBack, onPublish, publishing,
}: Props) {
  const blocks = asPortableTextBlocks(content);
  const [bookMap, setBookMap] = useState<Record<string, KdpBook>>({});

  useEffect(() => {
    const previewBlocks = asPortableTextBlocks(content);
    const asins = [...new Set(previewBlocks
      .filter((block) => block._type === 'kdpBookEmbed' && typeof block.bookAsin === 'string')
      .map((block) => String(block.bookAsin)))];
    if (!asins.length) { setBookMap({}); return; }
    let active = true;
    const supabase = createClient();
    void supabase.from('kdp_books').select('*').in('asin', asins).then(({ data }) => {
      if (active) setBookMap(Object.fromEntries((data ?? []).map((book) => [book.asin, book as KdpBook])));
    });
    return () => { active = false; };
  }, [content]);

  const components = createPortableTextComponents(bookMap);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-brand-md border border-amber-300 bg-amber-50 p-4">
        <div className="flex items-start gap-3">
          <Eye className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
          <div>
            <p className="font-semibold text-amber-900">Private article preview</p>
            <p className="mt-1 text-sm text-amber-800">This is not live. Review the article below; publishing happens only when you choose Publish.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onBack} className="btn-secondary inline-flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" /> Back to editor
          </button>
          <button type="button" disabled={publishing} onClick={onPublish} className="btn-primary inline-flex items-center gap-2 disabled:opacity-50">
            <Send className="h-4 w-4" /> {publishing ? 'Publishing…' : 'Publish article'}
          </button>
        </div>
      </div>

      <article className="mx-auto max-w-6xl px-6 py-12">
        {category && <span className="mb-4 inline-block rounded-full border border-gold/30 px-3 py-1 text-xs text-brown">{category}</span>}
        <h1 className="font-serif text-3xl font-bold leading-tight text-brown md:text-5xl">{title || 'Untitled article'}</h1>
        {excerpt && <p className="mt-4 max-w-3xl text-lg leading-relaxed text-charcoal/70">{excerpt}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-charcoal/50">
          {author && <span>by {author}</span>}
          <span>Preview · not published</span>
        </div>
        {featuredImageUrl && <figure className="mt-8"><div className="overflow-hidden rounded-brand-md"><Image src={featuredImageUrl} alt={featuredImageAlt || title} width={1600} height={900} className="max-h-[560px] w-full object-cover" /></div>{featuredImageCaption && <figcaption className="mt-2 text-center text-sm text-charcoal/50">{featuredImageCaption}</figcaption>}</figure>}
        <div className="prose mt-10 max-w-none after:clear-both after:block after:content-['']">
          {blocks.length ? <PortableText value={blocks} components={components} /> : <p className="text-charcoal/50">No article content yet.</p>}
        </div>
        {tags.length > 0 && (
          <div className="mt-10 flex flex-wrap gap-2 border-t border-gold/15 pt-8">
            {tags.map((tag) => <span key={tag} className="rounded-full bg-cream-dark px-2.5 py-1 text-xs text-charcoal/60">{tag}</span>)}
          </div>
        )}
      </article>
    </div>
  );
}
