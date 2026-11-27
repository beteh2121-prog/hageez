/**
 * Reads which products belong to a named Fourthwall collection.
 * Used to mark digital products (ebooks / downloads) that are SOLD on Fourthwall
 * so they are kept out of the Merch shop.
 *
 * Returns null when the collection does not exist (404) so a missing
 * collection simply means "nothing in it", never a failed sync.
 */

const STOREFRONT_API_BASE = 'https://storefront-api.fourthwall.com/v1';

interface CollectionProduct {
  id: string;
}

interface PagedResponse {
  results?: CollectionProduct[];
  paging?: { hasNextPage?: boolean };
}

export async function fetchCollectionProductIds(slug: string): Promise<Set<string> | null> {
  const token = process.env.FOURTHWALL_STOREFRONT_TOKEN;
  if (!token) throw new Error('FOURTHWALL_STOREFRONT_TOKEN is not set.');

  const ids = new Set<string>();
  let page = 0;
  let hasNextPage = true;

  while (hasNextPage) {
    const url = `${STOREFRONT_API_BASE}/collections/${encodeURIComponent(slug)}/products?storefront_token=${token}&page=${page}&size=50`;
    const response = await fetch(url, { cache: 'no-store' });

    if (response.status === 404) return null;
    if (!response.ok) {
      throw new Error(`Fourthwall collection "${slug}" returned ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as PagedResponse;
    for (const product of data.results ?? []) ids.add(product.id);
    hasNextPage = data.paging?.hasNextPage ?? false;
    page += 1;
  }

  return ids;
}
