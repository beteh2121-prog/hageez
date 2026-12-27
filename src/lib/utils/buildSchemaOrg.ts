import type { Download, KdpBook, Merch } from '@/types';
import { buildAffiliateUrl } from '@/lib/amazon/affiliate';
import { absoluteSeoImage, cleanSeoText } from '@/lib/utils/buildSeoMetadata';

const SITE_NAME = 'Ethiopian Orthodox Heritage';

export function buildProductSchema(
  product: Merch,
  url?: string,
  description?: string,
): Record<string, unknown> {
  const productImages = Array.isArray(product.images) ? product.images : [];
  const images = productImages
    .filter((image) => image && typeof image.url === 'string')
    .map((image) => absoluteSeoImage(image.url))
    .filter(Boolean);
  const tags = Array.isArray(product.tags) ? product.tags : [];
  const seoKeywords = Array.isArray(product.seo_keywords) ? product.seo_keywords : [];
  const availability = typeof product.stock_count !== 'number'
    ? undefined
    : product.stock_count > 0
      ? 'https://schema.org/InStock'
      : 'https://schema.org/OutOfStock';
  const offer: Record<string, unknown> = {
    '@type': 'Offer',
    price: (product.price_cents / 100).toFixed(2),
    priceCurrency: product.currency,
    url,
  };
  if (availability) offer.availability = availability;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: cleanSeoText(description ?? product.description) || undefined,
    image: images.length ? images : undefined,
    url,
    brand: { '@type': 'Brand', name: SITE_NAME },
    keywords: (seoKeywords.length ? seoKeywords : tags).join(', ') || undefined,
    offers: offer,
  };
}

export function buildBookSchema(book: KdpBook, url?: string): Record<string, unknown> {
  let offerUrl: string | undefined;
  try {
    offerUrl = buildAffiliateUrl(book.asin);
  } catch {
    offerUrl = undefined;
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: book.title,
    url,
    author: { '@type': 'Person', name: book.author },
    description: book.custom_description ?? book.description ?? undefined,
    image: absoluteSeoImage(book.og_image_url) || absoluteSeoImage(book.cover_image_url) || undefined,
    numberOfPages: book.page_count ?? undefined,
    inLanguage: book.language,
    datePublished: book.published_date ?? undefined,
    identifier: { '@type': 'PropertyValue', propertyID: 'ASIN', value: book.asin },
    keywords: (book.seo_keywords?.length ? book.seo_keywords : [...book.tags, ...book.categories]).join(', '),
    offers: book.price_usd
      ? {
          '@type': 'Offer',
          price: book.price_usd,
          priceCurrency: 'USD',
          url: offerUrl,
        }
      : undefined,
  };
}

export function buildDigitalDocumentSchema(download: Download, url?: string): Record<string, unknown> {
  const formats: Record<string, string> = {
    pdf: 'application/pdf',
    epub: 'application/epub+zip',
    mp3: 'audio/mpeg',
  };

  return {
    '@context': 'https://schema.org',
    '@type': 'DigitalDocument',
    name: download.title,
    description: cleanSeoText(download.description) || undefined,
    url,
    image: absoluteSeoImage(download.og_image_url) || absoluteSeoImage(download.cover_path) || undefined,
    encodingFormat: download.file_type ? formats[download.file_type] : undefined,
    offers: {
      '@type': 'Offer',
      price: (download.price_cents / 100).toFixed(2),
      priceCurrency: 'USD',
      url,
    },
  };
}
