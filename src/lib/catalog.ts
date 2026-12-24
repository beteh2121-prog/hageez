import type { Category, Download, Merch } from '@/types';
import { descendantIds } from '@/lib/categories';

/**
 * One storefront item, whichever table it lives in. A Fourthwall product that
 * sits in the `merch` table can be filed under "Downloads", and a Gumroad
 * product from `downloads` can be filed under "Merch" — the category decides
 * where it appears, the table only decides how it links and what it looks like.
 */
export type CatalogItem =
  | { kind: 'merch'; key: string; title: string; category_id: string | null; price_cents: number; created_at: string; merch: Merch }
  | { kind: 'download'; key: string; title: string; category_id: string | null; price_cents: number; created_at: string; download: Download };

export function toCatalogItems(merch: Merch[], downloads: Download[]): CatalogItem[] {
  const items: CatalogItem[] = [
    ...merch.map((m): CatalogItem => ({
      kind: 'merch', key: `m-${m.id}`, title: m.title, category_id: m.category_id,
      price_cents: m.price_cents, created_at: m.created_at, merch: m,
    })),
    ...downloads.map((d): CatalogItem => ({
      kind: 'download', key: `d-${d.id}`, title: d.title, category_id: d.category_id,
      price_cents: d.price_cents, created_at: d.created_at, download: d,
    })),
  ];
  return items.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

/**
 * Items that belong to a section. Categorized items go where their category
 * says; items with no category fall back to `uncategorizedFallback`, so newly
 * synced products never disappear before the owner sorts them.
 */
export function sectionItems(
  items: CatalogItem[],
  categories: Category[],
  rootId: string | null,
  uncategorizedFallback: (item: CatalogItem) => boolean
): CatalogItem[] {
  const ids = rootId ? descendantIds(categories, rootId) : new Set<string>();
  return items.filter((item) => (item.category_id ? ids.has(item.category_id) : uncategorizedFallback(item)));
}

export const isMerchItem = (item: CatalogItem): boolean => item.kind === 'merch';
export const isPlainDownload = (item: CatalogItem): boolean =>
  item.kind === 'download' && item.download.kind !== 'ebook';
export const isEbook = (item: CatalogItem): boolean => item.kind === 'download' && item.download.kind === 'ebook';
