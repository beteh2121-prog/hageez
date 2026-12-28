import { cache } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { notFound, permanentRedirect } from 'next/navigation';
import { createStaticClient } from '@/lib/supabase/static';
import { absoluteSeoImage, buildMerchSeo, cleanSeoText, normalizeSiteUrl } from '@/lib/utils/buildSeoMetadata';
import { buildProductSchema } from '@/lib/utils/buildSchemaOrg';
import { formatPrice, formatPriceWithCode } from '@/lib/utils/formatPrice';
import {
  fetchFourthwallProductBySlug,
  findFourthwallProduct,
  type FourthwallStorefrontProduct,
} from '@/lib/fourthwall/client';
import { buildFourthwallProductUrl } from '@/lib/fourthwall/checkout';
import { buildProductJsonLd, buildProductView } from '@/lib/fourthwall/product-view';
import { DEFAULT_CURRENCY, isKnownCurrency, isStoreCurrency, normalizeStoreCurrency, productPath } from '@/lib/fourthwall/routes';
import { getRelatedProducts } from '@/lib/fourthwall/related';
import { getCheckoutOrigin } from '@/lib/fourthwall/shop';
import SchemaScript from '@/components/shared/SchemaScript';
import MerchCard from '@/features/merch/components/MerchCard';
import ProductGallery from '@/features/merch/components/ProductGallery';
import ProductExperience from '@/features/merch/components/ProductExperience';
import RelatedProducts from '@/features/merch/components/RelatedProducts';
import type { Merch } from '@/types';

export const revalidate = 300;

// Render on first request (when the Worker's runtime secrets exist) instead
// of at build time, so a product page can never be frozen without variants.
export function generateStaticParams() {
  return [];
}

const SITE_URL = normalizeSiteUrl();
const SITE_NAME = 'Ethiopian Orthodox Heritage';

interface PageParams {
  currency: string;
  handle: string;
}

function isHtml(value: string): boolean {
  return /<[a-z][\s\S]*>/i.test(value);
}

async function withProductStage<T>(stage: string, operation: () => Promise<T> | T): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    const detail = error instanceof Error
      ? {
          name: error.name,
          message: error.message,
          digest: typeof (error as Error & { digest?: unknown }).digest === 'string'
            ? (error as Error & { digest: string }).digest
            : undefined,
        }
      : { name: 'UnknownError', message: String(error) };
    console.error('[product-route] stage failed', { stage, ...detail });
    throw error;
  }
}

/** Digital products sold on Fourthwall live in `downloads`; this finds them by Fourthwall product id. */
const loadDigitalIds = cache(async (): Promise<Map<string, string>> => {
  const map = new Map<string, string>();
  try {
    const { data } = await createStaticClient()
      .from('downloads')
      .select('slug, fourthwall_product_id')
      .not('fourthwall_product_id', 'is', null);
    for (const row of (data ?? []) as { slug: string; fourthwall_product_id: string | null }[]) {
      if (row.fourthwall_product_id) map.set(row.fourthwall_product_id, row.slug);
    }
  } catch {
    // Digital-product classification is optional; keep the merch fallback renderable.
  }
  return map;
});

/** One load per request, shared by generateMetadata and the page. */
const loadProduct = cache(async (handle: string, currency: string) => {
  // Fourthwall is the authoritative source for live product details. Supabase
  // enriches the page with HaGeez SEO/catalog fields, but must not prevent a
  // valid Fourthwall product from rendering when the optional DB client fails.
  let supabase: ReturnType<typeof createStaticClient> | null = null;
  try {
    supabase = await withProductStage('supabase-client-initialization', () => createStaticClient());
    console.error('[product-route] load-product-supabase-ready');
  } catch {
    console.error('[product-route] optional-supabase-unavailable');
  }

  const loadMerchBySlug = async (): Promise<Merch | null> => {
    if (!supabase) {
      console.error('[product-route] supabase-merch-lookup-skipped', { reason: 'client-unavailable' });
      return null;
    }
    const lookupStartedAt = Date.now();
    console.error('[product-route] supabase-merch-lookup-start', { handle });
    try {
      const { data, error } = await supabase.from('merch').select('*').eq('slug', handle).eq('status', 'active').maybeSingle();
      const elapsedMs = Date.now() - lookupStartedAt;
      if (error) {
        console.error('[product-route] supabase-merch-lookup-error', { code: error.code, message: error.message, elapsedMs });
        return null;
      }
      const merch = (data as Merch | null) ?? null;
      console.error('[product-route] supabase-merch-lookup-complete', { found: Boolean(merch), elapsedMs });
      return merch;
    } catch (error) {
      console.error('[product-route] supabase-merch-lookup-threw', {
        name: error instanceof Error ? error.name : 'UnknownError',
        elapsedMs: Date.now() - lookupStartedAt,
      });
      return null;
    }
  };

  console.error('[product-route] primary-product-data-load-start', { handle, currency });
  // Keep the two upstream reads sequential on the Cloudflare Worker. Both
  // providers succeed when probed independently, but the production route
  // fails while both requests are in flight together. Serializing these
  // optional reads avoids overlapping outbound fetches in the RSC render.
  const fwBySlug = await withProductStage(
    'fourthwall-product-by-slug',
    () => fetchFourthwallProductBySlug(handle, currency, { noStore: true }),
  );
  const merchBySlug = await withProductStage(
    'supabase-merch-lookup',
    () => loadMerchBySlug(),
  );
  console.error('[product-route] load-product-primary-data-ready', { hasFourthwallProduct: Boolean(fwBySlug), hasMerchRecord: Boolean(merchBySlug) });

  let fw: FourthwallStorefrontProduct | null = fwBySlug;
  let merch = merchBySlug;

  // Rows synced before the slug fix may carry a title-derived slug. Find the
  // product by id instead; the page then redirects to the real handle.
  if (!fw && merch) {
    const merchFourthwallId = merch.fourthwall_id;
    fw = await withProductStage(
      'fallback-fourthwall-product-lookup',
      () => findFourthwallProduct({ id: merchFourthwallId, slug: handle }, { noStore: true }),
    );
    console.error('[product-route] load-product-fallback-ready', { found: Boolean(fw) });
  }

  if (fw && !merch && supabase) {
    try {
      const byId = await supabase.from('merch').select('*').eq('fourthwall_id', fw.id).eq('status', 'active').maybeSingle();
      merch = (byId.data as Merch | null) ?? null;
      console.error('[product-route] load-product-by-id-ready', { found: Boolean(merch) });
    } catch {
      merch = null;
    }
  }

  console.error('[product-route] load-product-complete', { hasFourthwallProduct: Boolean(fw), hasMerchRecord: Boolean(merch) });
  return { fw, merch };
});

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  return withProductStage('metadata-generation', async () => {
  console.error('[product-route] metadata-start', { currency: params.currency, handle: params.handle });
  const { fw, merch } = await loadProduct(params.handle, normalizeStoreCurrency(params.currency));
  console.error('[product-route] metadata-data-loaded', { hasFourthwallProduct: Boolean(fw), hasMerchRecord: Boolean(merch) });
  if (!fw && !merch) return { title: 'Product not found', robots: { index: false, follow: false } };

  const handle = fw?.slug ?? params.handle;
  const canonical = `${SITE_URL}${productPath(handle)}`;

  if (merch) {
    const seo = buildMerchSeo(merch, SITE_URL, {
      title: fw?.name,
      description: fw?.description || merch.description,
    });
    const ogImage = seo.ogImage || absoluteSeoImage(fw?.images?.[0]?.transformedUrl || fw?.images?.[0]?.url);
    return {
      title: seo.title,
      description: seo.description,
      alternates: { canonical },
      openGraph: {
        type: 'website',
        siteName: SITE_NAME,
        title: seo.title,
        description: seo.description,
        url: canonical,
        images: ogImage ? [{ url: ogImage, alt: fw?.name ?? merch.title }] : undefined,
      },
      twitter: {
        card: 'summary_large_image',
        title: seo.title,
        description: seo.description,
        images: ogImage ? [ogImage] : undefined,
      },
    };
  }

  const image = absoluteSeoImage(fw?.images?.[0]?.transformedUrl || fw?.images?.[0]?.url);
  const title = `${cleanSeoText(fw?.name) || 'Product'} | ${SITE_NAME}`;
  const description = cleanSeoText(fw?.description).slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title,
      description,
      url: canonical,
      images: image ? [{ url: image, alt: fw?.name ?? 'Product' }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
  });
}

export default async function ProductPage({ params }: { params: PageParams }) {
  const { currency, handle } = params;

  // /eur/… → /EUR/…; a real currency the store doesn't offer → USD.
  if (!isKnownCurrency(currency)) notFound();
  const upper = currency.toUpperCase();
  if (!isStoreCurrency(upper)) permanentRedirect(productPath(handle, DEFAULT_CURRENCY));
  if (upper !== currency) permanentRedirect(productPath(handle, upper));

  console.error('[product-route] request-start', { currency: upper, handle });
  const { fw, merch } = await loadProduct(handle, upper);
  console.error('[product-route] page-data-loaded', { hasFourthwallProduct: Boolean(fw), hasMerchRecord: Boolean(merch) });
  if (!fw && !merch) notFound();

  // Ebooks / downloads sold on Fourthwall belong on their Downloads page, not under Merch.
  const digitalIds = await withProductStage('digital-product-classification', () => loadDigitalIds());
  console.error('[product-route] digital-ids-loaded', { count: digitalIds.size });
  const digitalId = fw?.id ?? merch?.fourthwall_id;
  const digitalSlug = digitalId ? digitalIds.get(digitalId) : undefined;
  if (digitalSlug) permanentRedirect(`/downloads/${digitalSlug}`);

  if (fw && fw.slug !== handle) permanentRedirect(productPath(fw.slug));

  let view: ReturnType<typeof buildProductView> | null = null;
  if (fw) {
    try {
      view = buildProductView(fw);
    } catch {
      // If Fourthwall sends an incomplete variant payload, render the synced Supabase product instead.
      view = null;
    }
  }
  const title = typeof fw?.name === 'string' && fw.name.trim()
    ? fw.name
    : merch?.title ?? 'Product';
  const description = typeof fw?.description === 'string' && fw.description.trim()
    ? fw.description
    : typeof merch?.description === 'string'
      ? merch.description
      : '';
  const canBuyHere = Boolean(view && view.variants.length > 0 && !view.soldOut);

  const checkoutOrigin = await withProductStage('checkout-origin-load', () => getCheckoutOrigin());
  console.error('[product-route] checkout-origin-loaded', { hasOrigin: Boolean(checkoutOrigin) });
  const fallbackUrl = buildFourthwallProductUrl(checkoutOrigin, fw?.slug ?? handle);

  // Same-tag products first (from your catalog), then the rest of the shop.
  let taggedRelated: Merch[] = [];
  const merchTags = Array.isArray(merch?.tags) ? merch.tags : [];
  if (merch && merchTags.length > 0) {
    try {
      const { data } = await createStaticClient()
        .from('merch')
        .select('*')
        .eq('status', 'active')
        .overlaps('tags', merchTags)
        .neq('id', merch.id)
        .limit(8);
      taggedRelated = (data as Merch[] | null) ?? [];
    } catch {
      taggedRelated = [];
    }
  }

  // Fetch extra, then drop digital items so "Related products" shows merch only.
  const relatedAll = await withProductStage('related-products-load', () => getRelatedProducts({
    currentId: fw?.id ?? merch?.fourthwall_id ?? '',
    currency: upper,
    preferIds: taggedRelated.map((item) => item.fourthwall_id),
    limit: 16,
  }));
  const relatedProducts = relatedAll.filter((product) => !digitalIds.has(product.id)).slice(0, 4);
  console.error('[product-route] related-products-loaded', { fetchedCount: relatedAll.length, displayedCount: relatedProducts.length });

  const merchPriceLabel = merch
    ? await withProductStage('merch-price-formatting', () => formatPrice(merch.price_cents, merch.currency))
    : null;
  const relatedPriceLabels = await withProductStage('related-product-price-formatting', () =>
    Object.fromEntries(relatedProducts.map((product) => [
      product.id,
      formatPriceWithCode(product.priceCents, product.currency),
    ]))
  );
  if (view) {
    await withProductStage('variant-price-formatting', () => {
      for (const variant of view!.variants) {
        formatPriceWithCode(Math.round(variant.price * 100), view!.currency);
      }
    });
  }

  const descriptionBlock = description ? (
    <div className="border-t border-gold/10 pt-4">
      {isHtml(description) ? (
        <div
          className="prose prose-sm max-w-none text-charcoal/70 [&_ul]:list-disc [&_ul]:pl-5 [&_p]:mb-2"
          dangerouslySetInnerHTML={{ __html: description }}
        />
      ) : (
        <p className="text-sm leading-relaxed text-charcoal/70">{description}</p>
      )}
    </div>
  ) : null;

  const plainDescription = description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const productSchema = await withProductStage('product-schema-generation', () =>
    view
      ? buildProductJsonLd(view, `${SITE_URL}${productPath(view.slug)}`, plainDescription)
      : merch
        ? buildProductSchema(merch, `${SITE_URL}${productPath(merch.slug)}`, plainDescription)
        : null
  );

  console.error('[product-route] render checkpoint', {
    stage: 'before-component-render',
    hasView: Boolean(view),
    canBuyHere,
    hasMerch: Boolean(merch),
    relatedCount: relatedProducts.length,
  });

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      {productSchema ? <SchemaScript schema={productSchema} /> : null}

      <nav className="mb-8 flex items-center gap-2 text-sm text-charcoal/50">
        <Link href="/" className="hover:text-gold">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-gold">Merch</Link>
        <span>/</span>
        <span className="text-charcoal/80">{title}</span>
      </nav>

      {view && canBuyHere ? (
        <ProductExperience view={view} description={descriptionBlock} />
      ) : (
        <div className="grid gap-10 lg:grid-cols-2">
          <ProductGallery
            images={
              view && view.images.length > 0
                ? view.images
                : (Array.isArray(merch?.images) ? merch.images : [])
                    .filter((image) => image && typeof image.url === 'string')
                    .map((image) => ({ url: image.url, alt: image.alt }))
            }
            title={title}
          />
          <div className="flex flex-col gap-5">
            <h1 className="font-serif text-3xl font-medium text-brown">{title}</h1>
            {merch && (
              <p className="font-serif text-3xl font-medium text-gold">
                {merchPriceLabel}
              </p>
            )}
            {view?.soldOut && <p className="text-sm text-crimson">Currently sold out.</p>}
            {fallbackUrl && (
              <a
                href={fallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary w-full gap-2"
              >
                View &amp; buy on Fourthwall <ExternalLink className="h-4 w-4" />
              </a>
            )}
            {descriptionBlock}
          </div>
        </div>
      )}

      {relatedProducts.length > 0 ? (
        <RelatedProducts products={relatedProducts} priceLabels={relatedPriceLabels} />
      ) : (
        // Fourthwall couldn't be reached: fall back to your own catalog (USD prices).
        taggedRelated.length > 0 && (
          <section className="mt-20">
            <h2 className="mb-6 font-serif text-2xl text-brown">Related products</h2>
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
              {taggedRelated.slice(0, 4).map((item) => (
                <MerchCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )
      )}
    </div>
  );
}
