import type { Download, KdpBook, Merch } from '@/types';
import { productPath } from '@/lib/fourthwall/routes';

const SITE_NAME = 'Ethiopian Orthodox Heritage';
export const FALLBACK_SITE_URL = 'https://ethio-orthodox-store.beteh2121.workers.dev';

/**
 * Resolve the canonical site origin without ever allowing localhost to leak
 * into production metadata. NEXT_PUBLIC_SITE_URL remains the source of truth
 * when configured in the deployment environment.
 */
export function normalizeSiteUrl(value: string | undefined = process.env.NEXT_PUBLIC_SITE_URL): string {
  try {
    const parsed = new URL(value?.trim() || FALLBACK_SITE_URL);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return FALLBACK_SITE_URL;
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') return FALLBACK_SITE_URL;
    return parsed.origin;
  } catch {
    return FALLBACK_SITE_URL;
  }
}

/** Strip markup and normalize whitespace before text is emitted into metadata. */
export function cleanSeoText(value: string | null | undefined): string {
  if (typeof value !== 'string' || !value) return '';
  return value
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/** Only publish crawlable HTTP(S) image URLs; storage keys are not image URLs. */
export function absoluteSeoImage(value: string | null | undefined): string {
  if (typeof value !== 'string' || !value) return '';
  try {
    const parsed = new URL(value.trim());
    if (
      (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
      parsed.username ||
      parsed.password ||
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1'
    ) return '';
    return parsed.toString();
  } catch {
    return '';
  }
}

function resolveCanonical(path: string, siteUrl: string): string {
  return new URL(path, normalizeSiteUrl(siteUrl)).toString();
}

function chooseTitle(custom: string | null | undefined, fallback: string): string {
  return cleanSeoText(custom) || fallback;
}

function chooseDescription(custom: string | null | undefined, source: string | null | undefined, fallback: string): string {
  const explicit = cleanSeoText(custom);
  if (explicit) return explicit.slice(0, 160);
  const derived = cleanSeoText(source);
  return (derived || fallback).slice(0, 160);
}

function cleanKeywords(values: string[] | null | undefined): string[] {
  return [...new Set((values ?? []).map(cleanSeoText).filter(Boolean))].slice(0, 15);
}

export interface SeoMetadata {
  title: string;
  description: string;
  keywords: string[];
  ogImage: string;
  canonicalUrl: string;
  focusKeyword: string;
}

export function buildMerchSeo(
  product: Merch,
  siteUrl: string,
  overrides: { title?: string | null; description?: string | null } = {},
): SeoMetadata {
  const title = cleanSeoText(overrides.title) || product.title;
  return {
    title: chooseTitle(product.seo_title, `${title} | ${SITE_NAME}`),
    description: chooseDescription(
      product.seo_description,
      overrides.description ?? product.description,
      `Discover ${title} from ${SITE_NAME}.`,
    ),
    keywords: cleanKeywords(product.seo_keywords?.length ? product.seo_keywords : product.tags),
    ogImage: absoluteSeoImage(product.og_image_url) || absoluteSeoImage((Array.isArray(product.images) ? product.images : [])[0]?.url),
    canonicalUrl: resolveCanonical(productPath(product.slug), siteUrl),
    focusKeyword: cleanSeoText(product.focus_keyword),
  };
}

export function buildDownloadSeo(download: Download, siteUrl: string): SeoMetadata {
  return {
    title: chooseTitle(download.seo_title, `${cleanSeoText(download.title)} | ${SITE_NAME}`),
    description: chooseDescription(
      download.seo_description,
      download.description,
      `Explore ${download.title}, a digital resource from ${SITE_NAME}.`,
    ),
    keywords: cleanKeywords(download.seo_keywords),
    ogImage: absoluteSeoImage(download.og_image_url) || absoluteSeoImage(download.cover_path),
    canonicalUrl: resolveCanonical(`/downloads/${encodeURIComponent(download.slug)}`, siteUrl),
    focusKeyword: cleanSeoText(download.focus_keyword),
  };
}

export function buildBookSeo(book: KdpBook, siteUrl: string): SeoMetadata {
  const title = cleanSeoText(book.title);
  const description = book.custom_description || book.description;
  return {
    title: chooseTitle(book.seo_title, `${title} by ${cleanSeoText(book.author)} | ${SITE_NAME}`),
    description: chooseDescription(
      book.seo_description,
      description,
      `Explore ${title} by ${book.author} from ${SITE_NAME}.`,
    ),
    keywords: cleanKeywords(book.seo_keywords?.length ? book.seo_keywords : [...(Array.isArray(book.tags) ? book.tags : []), ...(Array.isArray(book.categories) ? book.categories : [])]),
    ogImage: absoluteSeoImage(book.og_image_url) || absoluteSeoImage(book.cover_image_url),
    canonicalUrl: resolveCanonical(`/books/${encodeURIComponent(book.asin)}`, siteUrl),
    focusKeyword: cleanSeoText(book.focus_keyword),
  };
}


/** Shared metadata for stable public collection and category landing pages. */
export function buildCollectionSeo(title: string, description: string, path: string, siteUrl?: string) {
  const canonicalUrl = resolveCanonical(path, siteUrl ?? normalizeSiteUrl());
  const pageTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  return {
    title: pageTitle,
    description: cleanSeoText(description).slice(0, 160),
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: 'website' as const,
      siteName: SITE_NAME,
      title: pageTitle,
      description: cleanSeoText(description).slice(0, 160),
      url: canonicalUrl,
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: pageTitle,
      description: cleanSeoText(description).slice(0, 160),
    },
  };
}
