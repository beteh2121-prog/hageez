import type { Metadata } from 'next';
import { buildCollectionSeo } from '@/lib/utils/buildSeoMetadata';
import SectionPage from '@/components/shared/SectionPage';
import { isEbook } from '@/lib/catalog';
import { getCatalog } from '@/lib/supabase/catalog';

export const revalidate = 1800;
export const metadata: Metadata = buildCollectionSeo('eBooks', 'Digital Ethiopian Orthodox books and study resources available for instant access.', '/ebooks');

export default async function EbooksPage() {
  const data = await getCatalog();
  return (
    <SectionPage
      data={data}
      rootSlug="ebooks"
      fallback={isEbook}
      label="Digital Library"
      title="eBooks"
      subtitle="Download PDF and ePub editions. Free and premium titles available directly."
      searchPlaceholder="Search eBooks…"
      emptyMessage="No eBooks found"
    />
  );
}
