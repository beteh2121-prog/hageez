import type { Metadata } from 'next';
import SectionPage from '@/components/shared/SectionPage';
import { isEbook } from '@/lib/catalog';
import { getCatalog } from '@/lib/supabase/catalog';

export const revalidate = 1800;
export const metadata: Metadata = {
  title: 'Ebooks',
  description: 'Digital ebooks — instant delivery via Gumroad.',
};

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
