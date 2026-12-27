import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SectionPage from '@/components/shared/SectionPage';
import { findBySlug, publicCategories } from '@/lib/categories';
import { getCatalog } from '@/lib/supabase/catalog';
import { buildCollectionSeo } from '@/lib/utils/buildSeoMetadata';

export const revalidate = 600;

/** Any extra top-level category the owner creates gets its own page here. */
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { categories } = await getCatalog();
  const category = findBySlug(publicCategories(categories), params.slug);
  if (!category) return { title: 'Category not found', robots: { index: false, follow: false } };
  const description = category.description?.trim() || `Explore ${category.name} from Ethiopian Orthodox Heritage.`;
  return buildCollectionSeo(category.name, description, `/c/${encodeURIComponent(category.slug)}`);
}

export default async function CategoryPage({ params }: { params: { slug: string } }) {
  const data = await getCatalog();
  const category = findBySlug(publicCategories(data.categories), params.slug);
  if (!category) notFound();

  return (
    <SectionPage
      data={data}
      rootSlug={category.slug}
      fallback={() => false}
      label="Collection"
      title={category.name}
      subtitle={category.description ?? ''}
      searchPlaceholder={`Search ${category.name}…`}
      emptyMessage="Nothing here yet"
    />
  );
}
