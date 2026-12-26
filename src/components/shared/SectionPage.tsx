import SectionHeader from '@/components/shared/SectionHeader';
import SectionBrowser from '@/components/shared/SectionBrowser';
import ProductSidebar from '@/components/shared/ProductSidebar';
import { findBySlug, publicCategories } from '@/lib/categories';
import { sectionItems, type CatalogItem } from '@/lib/catalog';
import type { CatalogData } from '@/lib/supabase/catalog';

interface SectionPageProps {
  data: CatalogData;
  /** Slug of the section's top-level category. */
  rootSlug: string;
  /** Which uncategorized items belong here (keeps old pages working before anything is assigned). */
  fallback: (item: CatalogItem) => boolean;
  label: string;
  title: string;
  subtitle: string;
  searchPlaceholder: string;
  emptyMessage: string;
}

/** Shared server layout for /shop, /downloads, /ebooks and /c/[slug]. */
export default function SectionPage({ data, rootSlug, fallback, label, title, subtitle, searchPlaceholder, emptyMessage }: SectionPageProps) {
  const visible = publicCategories(data.categories);
  const root = findBySlug(visible, rootSlug) ?? null;
  const items = sectionItems(data.items, visible, root?.id ?? null, fallback);

  return (
    <div className="mx-auto max-w-7xl px-6 py-16">
      <SectionHeader label={label} title={title} subtitle={subtitle} className="mb-10" />
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <ProductSidebar categories={visible} />
        <div className="min-w-0 flex-1">
          <SectionBrowser
            items={items}
            categories={visible}
            rootId={root?.id ?? null}
            searchPlaceholder={searchPlaceholder}
            emptyMessage={emptyMessage}
          />
        </div>
      </div>
    </div>
  );
}
