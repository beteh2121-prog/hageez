import { createStaticClient } from './static';
import { toCatalogItems, type CatalogItem } from '@/lib/catalog';
import { childrenOf, publicCategories } from '@/lib/categories';
import type { Category, Download, Merch } from '@/types';

/** Slugs of the three built-in sections that keep their classic URLs. */
export const CORE_SECTION_SLUGS = ['merch', 'downloads', 'ebooks'] as const;

export async function getAllCategories(): Promise<Category[]> {
  try {
    const { data } = await createStaticClient()
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });
    return (data ?? []) as Category[];
  } catch {
    return [];
  }
}

export interface CatalogData {
  categories: Category[];
  items: CatalogItem[];
}

/** Every active merch product and every download, plus the category tree. */
export async function getCatalog(): Promise<CatalogData> {
  const supabase = createStaticClient();
  const [categories, merch, downloads] = await Promise.all([
    getAllCategories(),
    supabase.from('merch').select('*').eq('status', 'active').order('created_at', { ascending: false }),
    supabase.from('downloads').select('*').order('created_at', { ascending: false }),
  ]);
  return {
    categories,
    items: toCatalogItems((merch.data ?? []) as Merch[], (downloads.data ?? []) as Download[]),
  };
}

export interface NavSection {
  slug: string;
  name: string;
}

/** Visible top-level categories beyond the built-in ones: shown in the navbar and footer. */
export async function getExtraSections(): Promise<NavSection[]> {
  const all = await getAllCategories();
  return childrenOf(publicCategories(all), null)
    .filter((c) => !(CORE_SECTION_SLUGS as readonly string[]).includes(c.slug))
    .map((c) => ({ slug: c.slug, name: c.name }));
}
