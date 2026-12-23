'use client';

import { useMemo, useState } from 'react';
import { PackageOpen, Search } from 'lucide-react';
import CategoryPills from '@/components/shared/CategoryPills';
import MerchCard from '@/features/merch/components/MerchCard';
import DownloadCard from '@/features/downloads/components/DownloadCard';
import EbookCard from '@/features/downloads/components/EbookCard';
import { useCategoryParam } from '@/hooks/useCategoryParam';
import { buildNavRows, descendantIds, findBySlug, subtreeCounts } from '@/lib/categories';
import type { CatalogItem } from '@/lib/catalog';
import type { Category } from '@/types';

interface SectionBrowserProps {
  /** Items already limited to this section (see sectionItems). */
  items: CatalogItem[];
  /** Visible categories only (see publicCategories). */
  categories: Category[];
  /** The section's top-level category, or null if it hasn't been created yet. */
  rootId: string | null;
  searchPlaceholder: string;
  emptyMessage: string;
}

export default function SectionBrowser({ items, categories, rootId, searchPlaceholder, emptyMessage }: SectionBrowserProps) {
  const [slug, setSlug] = useCategoryParam();
  const [search, setSearch] = useState('');
  const [freeOnly, setFreeOnly] = useState(false);

  // An unknown or out-of-section slug falls back to the whole section.
  const activeId = useMemo(() => {
    if (!rootId) return null;
    const match = slug ? findBySlug(categories, slug) : undefined;
    return match && descendantIds(categories, rootId).has(match.id) ? match.id : rootId;
  }, [slug, categories, rootId]);

  const counts = useMemo(
    () => subtreeCounts(categories, items.map((item) => item.category_id)),
    [categories, items]
  );
  const rows = useMemo(
    () => (rootId && activeId ? buildNavRows(categories, rootId, activeId, counts) : []),
    [categories, rootId, activeId, counts]
  );

  const filtered = useMemo(() => {
    const scope = activeId && activeId !== rootId ? descendantIds(categories, activeId) : null;
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      if (scope && (!item.category_id || !scope.has(item.category_id))) return false;
      if (query && !item.title.toLowerCase().includes(query)) return false;
      if (freeOnly && item.price_cents !== 0) return false;
      return true;
    });
  }, [items, categories, activeId, rootId, search, freeOnly]);

  const hasFree = items.some((item) => item.price_cents === 0);

  function select(id: string) {
    const category = categories.find((c) => c.id === id);
    setSlug(!category || id === rootId ? null : category.slug);
  }

  return (
    <div>
      <CategoryPills rows={rows} onSelect={select} />

      <div className="mb-8 flex flex-wrap gap-3">
        <div className="relative min-w-[200px] max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40" />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="filter-select w-full pl-9"
          />
        </div>
        {hasFree && (
          <button
            type="button"
            onClick={() => setFreeOnly((prev) => !prev)}
            className={freeOnly ? 'filter-pill active' : 'filter-pill'}
          >
            Free Only
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="py-24 text-center text-charcoal/40">
          <PackageOpen className="mx-auto mb-4 h-14 w-14 opacity-30" />
          <p className="font-serif text-lg">{emptyMessage}</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.map((item) => {
            if (item.kind === 'merch') return <MerchCard key={item.key} product={item.merch} />;
            if (item.download.kind === 'ebook') return <EbookCard key={item.key} ebook={item.download} />;
            return (
              <div key={item.key} className="col-span-full">
                <DownloadCard item={item.download} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
