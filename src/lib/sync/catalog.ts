import type { SupabaseClient } from '@supabase/supabase-js';
import { createServiceClient } from '../supabase/service';
import { slugify } from '../utils/slugify';
import { fetchAllFourthwallProducts, isSoldOut, lowestPriceCents } from '../fourthwall/client';
import { fetchCollectionProductIds } from '../fourthwall/collections';
import { normalizeStoreUrl } from '../fourthwall/checkout';
import { fetchAllGumroadProducts, getGumroadProductUrl, type GumroadProduct } from '../gumroad/client';
import { classifyDigital, type DigitalKind } from '../catalog/classify';

export type Source = 'fourthwall' | 'gumroad';

export interface SyncResult {
  source: Source;
  synced: number;
  errors: string[];
}

const CHUNK_SIZE = 200;

/**
 * Fourthwall collections that mark a product as digital.
 * Create these two collections in Fourthwall and add products to them.
 * Anything NOT in either collection is physical merch.
 */
const FOURTHWALL_EBOOK_COLLECTION = 'ebooks';
const FOURTHWALL_DOWNLOAD_COLLECTION = 'downloads';

function messageOf(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

async function upsertInChunks(
  supabase: SupabaseClient,
  table: 'merch' | 'downloads',
  rows: Record<string, unknown>[],
  onConflict: string
): Promise<void> {
  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    const { error } = await supabase.from(table).upsert(rows.slice(i, i + CHUNK_SIZE), { onConflict });
    if (error) throw new Error(`Saving ${table} failed: ${error.message}`);
  }
}

/** One SELECT, then unique slugs for every item (no per-item queries). */
async function resolveSlugs(
  supabase: SupabaseClient,
  table: 'merch' | 'downloads',
  idColumn: 'fourthwall_id' | 'fourthwall_product_id' | 'gumroad_product_id',
  items: { id: string; desired: string }[]
): Promise<Map<string, string>> {
  const { data, error } = await supabase.from(table).select(`slug, ${idColumn}`);
  if (error) throw new Error(`Could not read existing ${table}: ${error.message}`);

  const owner = new Map<string, string | null>();
  for (const row of (data ?? []) as unknown as Record<string, string | null>[]) {
    if (row.slug) owner.set(row.slug, row[idColumn] ?? null);
  }

  const result = new Map<string, string>();
  for (const { id, desired } of items) {
    const base = desired || 'item';
    let candidate = base;
    if (owner.has(candidate) && owner.get(candidate) !== id) {
      candidate = `${base}-${id.replace(/[^a-z0-9]/gi, '').slice(0, 6).toLowerCase()}`;
    }
    owner.set(candidate, id);
    result.set(id, candidate);
  }
  return result;
}

function fourthwallOrigin(): string {
  return normalizeStoreUrl(process.env.FOURTHWALL_STORE_URL ?? process.env.NEXT_PUBLIC_FOURTHWALL_STORE_URL ?? '');
}

// Fourthwall: physical merch -> `merch`; products in the "ebooks"/"downloads"
// collections -> `downloads` (and are hidden from merch).
export async function syncFourthwall(): Promise<SyncResult> {
  const result: SyncResult = { source: 'fourthwall', synced: 0, errors: [] };
  try {
    const products = await fetchAllFourthwallProducts();
    if (products.length === 0) return result;

    const [ebookIds, downloadIds] = await Promise.all([
      fetchCollectionProductIds(FOURTHWALL_EBOOK_COLLECTION),
      fetchCollectionProductIds(FOURTHWALL_DOWNLOAD_COLLECTION),
    ]);

    const kindById = new Map<string, DigitalKind>();
    for (const id of downloadIds ?? []) kindById.set(id, 'download');
    // If a product is in both collections, "ebooks" wins only when classifier agrees; default: download.
    for (const id of ebookIds ?? []) if (!kindById.has(id)) kindById.set(id, 'ebook');

    const digital = products.filter((p) => kindById.has(p.id));
    const merchProducts = products.filter((p) => !kindById.has(p.id));

    const supabase = createServiceClient();

    // ── Merch (physical only) ──
    if (merchProducts.length > 0) {
      const slugs = await resolveSlugs(
        supabase,
        'merch',
        'fourthwall_id',
        merchProducts.map((p) => ({ id: p.id, desired: p.slug || slugify(p.name) }))
      );

      const rows = merchProducts.map((product) => ({
        fourthwall_id: product.id,
        source: 'fourthwall',
        title: product.name,
        slug: slugs.get(product.id) ?? slugify(product.name),
        description: product.description || null,
        price_cents: lowestPriceCents(product),
        images: (product.images ?? []).map((img) => ({
          url: img.transformedUrl || img.url,
          alt: product.name,
        })),
        status: isSoldOut(product) ? 'archived' : 'active',
        currency: 'USD',
      }));

      await upsertInChunks(supabase, 'merch', rows, 'fourthwall_id');
      result.synced += rows.length;
    }

    // ── Digital products sold on Fourthwall -> downloads ──
    const digitalIds = digital.map((p) => p.id);
    if (digital.length > 0) {
      const origin = fourthwallOrigin();
      if (!origin) {
        result.errors.push('FOURTHWALL_STORE_URL is not set, so digital items have no buy link.');
      }

      const slugs = await resolveSlugs(
        supabase,
        'downloads',
        'fourthwall_product_id',
        digital.map((p) => ({ id: p.id, desired: p.slug || slugify(p.name) }))
      );

      const rows = digital.map((product) => {
        const image = product.images?.[0];
        const productSlug = product.slug || slugify(product.name);
        return {
          fourthwall_product_id: product.id,
          source: 'fourthwall',
          kind: kindById.get(product.id) ?? 'download',
          title: product.name,
          slug: slugs.get(product.id) ?? slugify(product.name),
          description: product.description || null,
          price_cents: lowestPriceCents(product),
          cover_path: image?.transformedUrl || image?.url || null,
          external_url: origin ? `${origin}/products/${encodeURIComponent(productSlug)}` : null,
        };
      });

      await upsertInChunks(supabase, 'downloads', rows, 'fourthwall_product_id');
      result.synced += rows.length;

      // Hide the same products from the Merch shop.
      const { error: archiveError } = await supabase
        .from('merch')
        .update({ status: 'archived' })
        .in('fourthwall_id', digitalIds);
      if (archiveError) throw new Error(`Hiding digital items from merch failed: ${archiveError.message}`);
    }

    // Products removed from the digital collections stop appearing in downloads.
    const { data: existing, error: existingError } = await supabase
      .from('downloads')
      .select('id, fourthwall_product_id')
      .eq('source', 'fourthwall');
    if (existingError) throw new Error(`Could not read Fourthwall downloads: ${existingError.message}`);

    const keep = new Set(digitalIds);
    const staleIds = ((existing ?? []) as { id: string; fourthwall_product_id: string | null }[])
      .filter((row) => !row.fourthwall_product_id || !keep.has(row.fourthwall_product_id))
      .map((row) => row.id);
    if (staleIds.length > 0) {
      const { error: deleteError } = await supabase.from('downloads').delete().in('id', staleIds);
      if (deleteError) throw new Error(`Removing stale downloads failed: ${deleteError.message}`);
    }
  } catch (err) {
    result.errors.push(messageOf(err, 'Fourthwall sync failed'));
  }
  return result;
}

type GumroadProductWithTags = GumroadProduct & { tags?: string[] };

// Gumroad: digital products -> `downloads`, split into ebook / download by the classifier.
// Tip: tag a Gumroad product "ebook" or "download" to force its category.
export async function syncGumroad(): Promise<SyncResult> {
  const result: SyncResult = { source: 'gumroad', synced: 0, errors: [] };
  try {
    const products = (await fetchAllGumroadProducts()).filter((p) => p.published);
    if (products.length === 0) return result;

    const usable = products.flatMap((product) => {
      const url = getGumroadProductUrl(product);
      if (!url) {
        result.errors.push(`"${product.name}": Gumroad returned no usable product URL`);
        return [];
      }
      return [{ product: product as GumroadProductWithTags, url }];
    });
    if (usable.length === 0) return result;

    const supabase = createServiceClient();
    const slugs = await resolveSlugs(
      supabase,
      'downloads',
      'gumroad_product_id',
      usable.map(({ product }) => ({ id: product.id, desired: slugify(product.name) }))
    );

    const rows = usable.map(({ product, url }) => ({
      gumroad_product_id: product.id,
      source: 'gumroad',
      // Gumroad has no ebook/download flag, so tags -> name keywords decide; otherwise ebook.
      kind: classifyDigital({ name: product.name, tags: product.tags ?? [] }, 'ebook'),
      title: product.name,
      slug: slugs.get(product.id) ?? slugify(product.name),
      description: product.description || null,
      price_cents: product.price,
      cover_path: product.thumbnail_url,
      preview_url: product.preview_url,
      external_url: url,
    }));

    await upsertInChunks(supabase, 'downloads', rows, 'gumroad_product_id');
    result.synced = rows.length;
  } catch (err) {
    result.errors.push(messageOf(err, 'Gumroad sync failed'));
  }
  return result;
}
