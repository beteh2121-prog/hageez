import type { Metadata } from 'next';
import SectionPage from '@/components/shared/SectionPage';
import { isPlainDownload } from '@/lib/catalog';
import { getCatalog } from '@/lib/supabase/catalog';

export const revalidate = 1800;
export const metadata: Metadata = {
  title: 'Downloads',
  description: 'Free and paid digital resources — prayers, guides, liturgical texts.',
};

export default async function DownloadsPage() {
  const data = await getCatalog();
  return (
    <SectionPage
      data={data}
      rootSlug="downloads"
      fallback={isPlainDownload}
      label="Digital Library"
      title="Free Resources & Downloads"
      subtitle="Prayers, liturgical guides, calendars, study materials and more — free and premium digital resources."
      searchPlaceholder="Search resources…"
      emptyMessage="No resources found"
    />
  );
}
