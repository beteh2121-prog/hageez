import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SectionPage from '@/components/shared/SectionPage';
import { findBySlug, publicCategories } from '@/lib/categories';
import { getCatalog } from '@/lib/supabase/catalog';

export const revalidate = 600;

/** Any extra top-level category the owner creates gets its own page here. */
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const { categories } = await getCatalog();
  const category = findBySlug(publicCategories(categories), params.slug);
  return { title: category?.name ?? 'Category' };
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
