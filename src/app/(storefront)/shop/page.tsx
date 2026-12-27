import type { Metadata } from 'next';
import { buildCollectionSeo } from '@/lib/utils/buildSeoMetadata';
import SectionPage from '@/components/shared/SectionPage';
import { isMerchItem } from '@/lib/catalog';
import { getCatalog } from '@/lib/supabase/catalog';

export const revalidate = 3600;
export const metadata: Metadata = buildCollectionSeo('Orthodox Merchandise', 'Faith-inspired Ethiopian Orthodox apparel and accessories, fulfilled by Fourthwall.', '/shop');

export default async function ShopPage() {
  const data = await getCatalog();
  return (
    <SectionPage
      data={data}
      rootSlug="merch"
      fallback={isMerchItem}
      label="Print on Demand via Fourthwall"
      title="Orthodox Merch"
      subtitle="Faith-inspired apparel and accessories. Each purchase is fulfilled and shipped by Fourthwall."
      searchPlaceholder="Search merch…"
      emptyMessage="No merch found"
    />
  );
}
