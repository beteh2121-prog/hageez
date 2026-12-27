'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Copy,
  Image as ImageIcon,
  Package,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdminProducts } from '@/hooks/useMerch';
import { useAdminDownloads } from '@/hooks/useDownloads';
import { useAdminBooks } from '@/hooks/useBooks';
import { createClient } from '@/lib/supabase/client';
import { productPath } from '@/lib/fourthwall/routes';
import {
  buildSeoAuditItems,
  summarizeSeoAudit,
  type SeoAuditInput,
  type SeoAuditItem,
  type SeoAuditKind,
} from '@/lib/seo/audit';

interface PublishedBlogSeoRow {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  seo_title: string | null;
  seo_description: string | null;
  canonical_url: string | null;
  social_image_url: string | null;
  featured_image_url: string | null;
}

type KindFilter = 'All content' | SeoAuditKind;

const KIND_FILTERS: KindFilter[] = ['All content', 'Merchandise', 'Download', 'Book', 'Blog article'];

function SeoAuditCard({ item }: { item: SeoAuditItem }) {
  const titleNeedsSuggestion = !item.seoTitle || item.seoTitle.length > 60 || item.duplicateTitle;
  const descriptionNeedsSuggestion = !item.seoDescription || item.seoDescription.length > 160 || item.duplicateDescription;

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied. Review it in the editor before saving.`);
    } catch {
      toast.error('Clipboard access is unavailable. Select the suggestion and copy it manually.');
    }
  }

  return (
    <article className="rounded-brand border border-charcoal/10 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-charcoal/45">{item.kind}</p>
          <h3 className="mt-1 break-words font-serif text-lg text-brown-dark">{item.title}</h3>
          <p className="mt-1 break-all text-xs text-charcoal/45">{item.publicPath}</p>
        </div>
        <span className={item.needsAttention
          ? 'inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800'
          : 'inline-flex items-center gap-1 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-800'}>
          {item.needsAttention ? <AlertCircle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
          {item.needsAttention ? 'Needs review' : 'Metadata complete'}
        </span>
      </div>

      {item.issues.length > 0 && (
        <ul className="mt-4 space-y-1.5">
          {item.issues.map((issue) => (
            <li key={issue} className="flex gap-2 text-xs leading-relaxed text-amber-800">
              <span aria-hidden="true">•</span>
              <span>{issue}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <section className="rounded-brand bg-cream p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-charcoal/65">SEO title</p>
            <span className="text-[11px] tabular-nums text-charcoal/45">{item.seoTitle.length || '—'}/60</span>
          </div>
          <p className="mt-2 break-words text-sm text-charcoal">{item.seoTitle || 'No custom SEO title saved.'}</p>
          {titleNeedsSuggestion && (
            <div className="mt-2 rounded border border-gold/20 bg-white p-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-charcoal/45">Suggested draft</p>
              <p className="mt-1 text-sm text-charcoal">{item.suggestedTitle}</p>
              <button
                type="button"
                onClick={() => copy(item.suggestedTitle, 'Suggested title')}
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brown hover:text-gold"
              >
                <Copy className="h-3.5 w-3.5" /> Copy suggestion
              </button>
            </div>
          )}
        </section>

        <section className="rounded-brand bg-cream p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-charcoal/65">SEO description</p>
            <span className="text-[11px] tabular-nums text-charcoal/45">{item.seoDescription.length || '—'}/160</span>
          </div>
          <p className="mt-2 break-words text-sm leading-relaxed text-charcoal">{item.seoDescription || 'No custom SEO description saved.'}</p>
          {descriptionNeedsSuggestion && (
            <div className="mt-2 rounded border border-gold/20 bg-white p-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-charcoal/45">Suggested draft</p>
              <p className="mt-1 text-sm leading-relaxed text-charcoal">{item.suggestedDescription}</p>
              {item.descriptionSuggestionIsGeneric && (
                <p className="mt-2 text-[11px] leading-relaxed text-amber-800">
                  Generic draft only: add accurate, product-specific details before using it.
                </p>
              )}
              <button
                type="button"
                onClick={() => copy(item.suggestedDescription, 'Suggested description')}
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brown hover:text-gold"
              >
                <Copy className="h-3.5 w-3.5" /> Copy suggestion
              </button>
            </div>
          )}
        </section>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-charcoal/10 pt-3">
        <p className="flex items-center gap-1.5 text-xs text-charcoal/55">
          <ImageIcon className="h-3.5 w-3.5" />
          Social image: {item.socialImageStatus}
        </p>
        {item.canonicalUrl && (
          <p className="max-w-full break-all text-xs text-charcoal/45">Canonical override: {item.canonicalUrl}</p>
        )}
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
          <Link href={item.publicPath} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-charcoal/60 hover:text-brown">
            View page <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link href={item.adminPath} className="inline-flex items-center gap-1 text-brown hover:text-gold">
            Open editor <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function SeoHealthDashboard() {
  const products = useAdminProducts();
  const downloads = useAdminDownloads();
  const books = useAdminBooks();
  const [blogPosts, setBlogPosts] = useState<PublishedBlogSeoRow[]>([]);
  const [blogLoading, setBlogLoading] = useState(true);
  const [blogError, setBlogError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<KindFilter>('All content');
  const [attentionOnly, setAttentionOnly] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    async function loadPublishedBlogPosts() {
      setBlogLoading(true);
      setBlogError(null);
      const { data, error } = await supabase
        .from('blog_posts')
        .select('id, title, slug, excerpt, seo_title, seo_description, canonical_url, social_image_url, featured_image_url')
        .eq('status', 'published')
        .lte('published_at', new Date().toISOString())
        .order('published_at', { ascending: false });

      if (cancelled) return;
      if (error) {
        setBlogError(error.message);
        setBlogPosts([]);
      } else {
        setBlogPosts((data ?? []) as PublishedBlogSeoRow[]);
      }
      setBlogLoading(false);
    }

    void loadPublishedBlogPosts();
    return () => { cancelled = true; };
  }, []);

  const inputs = useMemo<SeoAuditInput[]>(() => [
    ...(products.data ?? [])
      .filter((product) => product.status === 'active')
      .map((product) => ({
        id: product.id,
        kind: 'Merchandise' as const,
        title: product.title,
        publicPath: productPath(product.slug),
        adminPath: '/admin/products',
        seoTitle: product.seo_title,
        seoDescription: product.seo_description,
        socialImageUrl: product.og_image_url,
        fallbackImageUrl: product.images?.[0]?.url,
        sourceDescription: product.description,
      })),
    ...(downloads.data ?? []).map((download) => ({
      id: download.id,
      kind: 'Download' as const,
      title: download.title,
      publicPath: `/downloads/${encodeURIComponent(download.slug)}`,
      adminPath: '/admin/downloads',
      seoTitle: download.seo_title,
      seoDescription: download.seo_description,
      socialImageUrl: download.og_image_url,
      fallbackImageUrl: download.cover_path,
      sourceDescription: download.description,
    })),
    ...(books.data ?? [])
      .filter((book) => book.is_published)
      .map((book) => ({
        id: book.id,
        kind: 'Book' as const,
        title: book.title,
        author: book.author,
        publicPath: `/books/${encodeURIComponent(book.asin)}`,
        adminPath: '/admin/books',
        seoTitle: book.seo_title,
        seoDescription: book.seo_description,
        socialImageUrl: book.og_image_url,
        fallbackImageUrl: book.cover_image_url,
        sourceDescription: book.custom_description || book.description,
      })),
    ...blogPosts.map((post) => ({
      id: post.id,
      kind: 'Blog article' as const,
      title: post.title,
      publicPath: `/blog/${encodeURIComponent(post.slug)}`,
      adminPath: '/admin/blog',
      seoTitle: post.seo_title,
      seoDescription: post.seo_description,
      socialImageUrl: post.social_image_url,
      fallbackImageUrl: post.featured_image_url,
      sourceDescription: post.excerpt,
      canonicalUrl: post.canonical_url,
    })),
  ], [products.data, downloads.data, books.data, blogPosts]);

  const items = useMemo(() => buildSeoAuditItems(inputs), [inputs]);
  const summary = useMemo(() => summarizeSeoAudit(items), [items]);
  const filteredItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return items
      .filter((item) => kindFilter === 'All content' || item.kind === kindFilter)
      .filter((item) => !attentionOnly || item.needsAttention)
      .filter((item) => !query || item.title.toLocaleLowerCase().includes(query) || item.publicPath.toLocaleLowerCase().includes(query))
      .sort((a, b) => Number(b.needsAttention) - Number(a.needsAttention) || a.title.localeCompare(b.title));
  }, [items, search, kindFilter, attentionOnly]);

  const loading = products.isLoading || downloads.isLoading || books.isLoading || blogLoading;
  const error = products.error || downloads.error || books.error;
  const errorMessage = error instanceof Error ? error.message : error ? String(error) : blogError;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Search visibility</p>
        <h1 className="mt-2 font-serif text-3xl text-brown-dark">SEO Health</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-charcoal/65">
          Review metadata completeness across public merchandise, downloads, books, and published articles.
          Suggestions are generated from existing content and are drafts only; nothing is saved or published automatically.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: 'Public pages checked', value: summary.total },
          { label: 'Missing custom titles', value: summary.missingTitle },
          { label: 'Missing custom descriptions', value: summary.missingDescription },
          { label: 'Missing social images', value: summary.missingImage },
          { label: 'Pages ready', value: summary.ready },
        ].map((metric) => (
          <div key={metric.label} className="rounded-brand border border-charcoal/10 bg-white p-4">
            <p className="text-xs text-charcoal/55">{metric.label}</p>
            <p className="mt-2 font-serif text-2xl tabular-nums text-brown-dark">{loading ? '—' : metric.value}</p>
          </div>
        ))}
      </div>

      {(summary.duplicateTitle > 0 || summary.duplicateDescription > 0) && (
        <div className="rounded-brand border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Duplicate metadata found: {summary.duplicateTitle} repeated titles and {summary.duplicateDescription} repeated descriptions.
          Review the affected pages below.
        </div>
      )}

      <div className="flex flex-col gap-3 rounded-brand border border-charcoal/10 bg-white p-4 md:flex-row md:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search titles or URLs…"
            className="filter-select w-full pl-9"
            aria-label="Search SEO audit items"
          />
        </div>
        <select
          value={kindFilter}
          onChange={(event) => setKindFilter(event.target.value as KindFilter)}
          className="filter-select"
          aria-label="Filter by content type"
        >
          {KIND_FILTERS.map((kind) => <option key={kind} value={kind}>{kind}</option>)}
        </select>
        <label className="inline-flex items-center gap-2 text-sm text-charcoal/70">
          <input type="checkbox" checked={attentionOnly} onChange={(event) => setAttentionOnly(event.target.checked)} />
          Needs review only
        </label>
      </div>

      {loading ? (
        <div className="rounded-brand border border-charcoal/10 bg-white p-10 text-center text-sm text-charcoal/55">Loading public SEO metadata…</div>
      ) : errorMessage ? (
        <div role="alert" className="rounded-brand border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          Unable to load the full SEO audit: {errorMessage}. Check the admin role&apos;s read permissions and refresh.
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-brand border border-charcoal/10 bg-white p-10 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-green-700" />
          <p className="mt-3 font-medium text-brown-dark">No matching pages</p>
          <p className="mt-1 text-sm text-charcoal/55">Change the filters to review other content.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-charcoal/50">Showing {filteredItems.length} of {items.length} public pages. This is a metadata completeness audit, not a ranking score.</p>
          {filteredItems.map((item) => <SeoAuditCard key={`${item.kind}-${item.id}`} item={item} />)}
        </div>
      )}

      <div className="flex items-start gap-3 rounded-brand border border-charcoal/10 bg-cream p-4 text-xs leading-relaxed text-charcoal/60">
        <Package className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Focus phrases, keyword volume, ranking position, and search performance are not inferred here.
          Review every suggestion for accuracy and uniqueness, then save it through the existing content editor.
        </p>
      </div>
    </div>
  );
}
