/**
 * Fourthwall Storefront API client (read-only).
 * Verified against https://docs.fourthwall.com/storefront/products
 *
 * Auth: `storefront_token` query param. Products are identified by SLUG in
 * single-product lookups (GET /v1/products/{slug}), not by id.
 *
 * Checkout does NOT use this API at all — see ./checkout.ts. Fourthwall's
 * documented direct-checkout link only needs variant ids, which we already
 * get from product data here.
 */

const STOREFRONT_API_BASE = 'https://storefront-api.fourthwall.com/v1';

export interface FourthwallStorefrontMoney {
  value: number;
  currency: string;
}

export interface FourthwallStorefrontImage {
  id: string;
  url: string;
  width?: number;
  height?: number;
  transformedUrl?: string;
}

export interface FourthwallVariantAttributes {
  description?: string;
  color?: { name?: string; swatch?: string };
  size?: { name?: string };
}

export interface FourthwallStorefrontVariant {
  id: string;
  name: string;
  sku?: string;
  unitPrice: FourthwallStorefrontMoney;
  compareAtPrice?: FourthwallStorefrontMoney;
  attributes?: FourthwallVariantAttributes;
  images?: FourthwallStorefrontImage[];
  // UNLIMITED | LIMITED (with inStock)
  stock?: { type?: string; inStock?: number };
}

export interface FourthwallStorefrontProduct {
  id: string;
  name: string;
  slug: string;
  description?: string;
  // PRODUCT has variants; BUNDLE has no variants and carries a `price`.
  type?: 'PRODUCT' | 'BUNDLE' | string;
  // Real values per the docs: AVAILABLE | SOLD_OUT
  state?: { type?: string };
  images: FourthwallStorefrontImage[];
  variants?: FourthwallStorefrontVariant[];
  price?: FourthwallStorefrontMoney;
  createdAt?: string;
  updatedAt?: string;
}

interface PagedResponse<T> {
  results: T[];
  paging?: {
    pageNumber?: number;
    totalPages?: number;
    hasNextPage?: boolean;
  };
}

export class FourthwallApiError extends Error {}

function getStorefrontToken(): string {
  const token = process.env.FOURTHWALL_STOREFRONT_TOKEN;
  if (!token) {
    throw new FourthwallApiError(
      'FOURTHWALL_STOREFRONT_TOKEN is not set. Get one from Fourthwall → Settings → For Developers → Headless.'
    );
  }
  return token;
}

/**
 * Every product in the built-in "all" collection (paginated internally).
 * Pass `currency` to price them in that currency and `revalidate` to cache
 * (used for the storefront). With no options (the catalog sync) the request
 * is never cached, so it always sees fresh data.
 */
export async function fetchAllFourthwallProducts(
  options: { currency?: string; revalidate?: number } = {}
): Promise<FourthwallStorefrontProduct[]> {
  const token = getStorefrontToken();
  const products: FourthwallStorefrontProduct[] = [];
  let page = 0;
  let hasNextPage = true;

  while (hasNextPage) {
    const currencyParam = options.currency ? `&currency=${encodeURIComponent(options.currency)}` : '';
    const url = `${STOREFRONT_API_BASE}/collections/all/products?storefront_token=${token}&page=${page}&size=50${currencyParam}`;
    const response = await fetch(url, {
      ...(options.revalidate
        ? { next: { revalidate: options.revalidate, tags: ['fw-products'] } }
        : { cache: 'no-store' as const }),
      signal: AbortSignal.timeout(8_000),
    });

    if (!response.ok) {
      throw new FourthwallApiError(
        `Fourthwall Storefront API returned ${response.status} ${response.statusText}`
      );
    }

    const data = (await response.json()) as PagedResponse<FourthwallStorefrontProduct>;
    products.push(...(data.results ?? []));
    hasNextPage = data.paging?.hasNextPage ?? false;
    page += 1;
  }

  return products;
}

export async function fetchFourthwallProductBySlug(
  slug: string,
  currency: string = 'USD',
  options: { noStore?: boolean } = {},
): Promise<FourthwallStorefrontProduct | null> {
  const token = process.env.FOURTHWALL_STOREFRONT_TOKEN;
  if (!token || !slug) {
    console.error('[fourthwall] product-by-slug lookup skipped', { hasToken: Boolean(token), hasSlug: Boolean(slug) });
    return null;
  }
  const lookupStartedAt = Date.now();
  console.error('[fourthwall] product-by-slug lookup start', { slug, currency });
  try {
    const response = await fetch(
      `${STOREFRONT_API_BASE}/products/${encodeURIComponent(slug)}?storefront_token=${token}&currency=${encodeURIComponent(currency)}`,
      {
        ...(options.noStore
          ? { cache: 'no-store' as const }
          : { next: { revalidate: 300, tags: [`product-${slug}`, 'fw-products'] } }),
        signal: AbortSignal.timeout(5_000),
      }
    );
    if (!response.ok) {
      console.error('[fourthwall] product-by-slug lookup returned non-success', { status: response.status, elapsedMs: Date.now() - lookupStartedAt });
      return null;
    }
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== 'object') {
      console.error('[fourthwall] product-by-slug lookup returned invalid payload', { elapsedMs: Date.now() - lookupStartedAt });
      return null;
    }
    const candidate = payload as Partial<FourthwallStorefrontProduct>;
    if (typeof candidate.id !== 'string' || typeof candidate.slug !== 'string') {
      console.error('[fourthwall] product-by-slug lookup returned incomplete product', { elapsedMs: Date.now() - lookupStartedAt });
      return null;
    }
    console.error('[fourthwall] product-by-slug lookup complete', { found: true, elapsedMs: Date.now() - lookupStartedAt });
    return candidate as FourthwallStorefrontProduct;
  } catch (error) {
    console.error('[fourthwall] product-by-slug lookup threw', {
      name: error instanceof Error ? error.name : 'UnknownError',
      elapsedMs: Date.now() - lookupStartedAt,
    });
    return null;
  }
}

/**
 * Finds a product by Fourthwall slug first (one cheap request), then falls
 * back to scanning the full catalog by id. The fallback matters because rows
 * synced before this fix stored a title-derived slug that may not match
 * Fourthwall's real one.
 */
export async function findFourthwallProduct(
  params: { id: string; slug: string },
  options: { noStore?: boolean } = {},
): Promise<FourthwallStorefrontProduct | null> {
  const bySlug = await fetchFourthwallProductBySlug(params.slug, 'USD', options);
  if (bySlug && bySlug.id === params.id) return bySlug;

  try {
    const all = await fetchAllFourthwallProducts({ revalidate: 300 });
    return all.find((product) => product.id === params.id) ?? null;
  } catch {
    return null;
  }
}

/** Lowest variant price in cents; bundles (no variants) use their own price. */
export function lowestPriceCents(product: FourthwallStorefrontProduct): number {
  const variantPrices = (Array.isArray(product.variants) ? product.variants : [])
    .filter((variant) => Boolean(variant && typeof variant.unitPrice?.value === 'number' && Number.isFinite(variant.unitPrice.value)))
    .map((variant) => variant.unitPrice.value);
  if (variantPrices.length > 0) {
    return Math.round(Math.min(...variantPrices) * 100);
  }
  const bundlePrice = product.price?.value;
  return Math.round((typeof bundlePrice === 'number' && Number.isFinite(bundlePrice) ? bundlePrice : 0) * 100);
}

export function isSoldOut(product: FourthwallStorefrontProduct): boolean {
  return product.state?.type === 'SOLD_OUT';
}
