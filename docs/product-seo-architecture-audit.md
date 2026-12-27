# HaGeez Product SEO — Existing Architecture Audit and Upgrade Scope

**Audit date:** 2026-12-28  
**Repository:** https://github.com/beteh2121-prog/hageez  
**Audited application branch:** main  
**Scope:** Read-only inspection of product types, SEO helpers, structured-data helpers, catalog pages, and representative product detail routes. No application code, database, secrets, or production settings changed.

## 1. Executive conclusion

HaGeez already has meaningful product SEO foundations. The product models include SEO fields, reusable metadata builders exist for merchandise, downloads, and books, and individual book/download routes already use dynamic metadata and structured data. The next step is to verify every route and editor integration, then harden and complete the implementation rather than duplicate it.

The blog has a different gap: the public article route currently exports generic static metadata even though SEO values are stored on the native blog post. The blog work should restore article-specific metadata safely.

## 2. Verified product data model

The repository's src/types/index.ts defines three relevant product models:

| Product family | Data model | Existing SEO fields |
|---|---|---|
| Fourthwall merchandise | Merch / merch | seo_title, seo_description, seo_keywords, og_image_url, focus_keyword, google_category |
| Digital downloads/eBooks | Download / downloads | seo_title, seo_description, seo_keywords, og_image_url, focus_keyword, google_category |
| Amazon KDP books | KdpBook / kdp_books | seo_title, seo_description, seo_keywords, og_image_url, focus_keyword |

These are application type definitions; production schema and admin editor persistence must be rechecked before any migration or UI change.

## 3. Existing metadata and schema helpers

File: src/lib/utils/buildSeoMetadata.ts

- buildMerchSeo uses the product SEO title/description/keywords, Open Graph image fallback to the first product image, and a canonical URL built with productPath.
- buildDownloadSeo uses download SEO fields, a description fallback, a cover-image fallback, and /downloads/{slug} as canonical.
- buildBookSeo uses book SEO fields, title/author fallback, cover-image fallback, and /books/{asin} as canonical.
- All three helpers expose a focus keyword for diagnostics.
- Descriptions currently use simple truncation fallbacks. This should be reviewed for empty descriptions, sentence boundaries, HTML/entity cleanup, and useful page-specific copy.

File: src/lib/utils/buildSchemaOrg.ts

- Merchandise uses Schema.org Product with an Offer, product image URLs, SKU, brand, keywords, price, currency, and availability based on active status.
- KDP titles use Schema.org Book, with author, description, image, page count, language, publication date, ASIN, keywords, and an offer only when a price is present.
- Digital downloads use Schema.org DigitalDocument with name, description, encoding format, and offer.
- These schemas need validation against actual visible content and source data. Do not emit unsupported review/rating data or infer inventory values.

## 4. Verified route usage

- src/app/(storefront)/books/[asin]/page.tsx has generateMetadata(), canonical metadata, Open Graph image, and buildBookSchema().
- src/app/(storefront)/downloads/[slug]/page.tsx has generateMetadata(), canonical metadata, and buildDigitalDocumentSchema().
- src/app/(storefront)/books/page.tsx, shop/page.tsx, ebooks/page.tsx, and downloads/page.tsx have static collection metadata.
- src/app/(storefront)/c/[slug]/page.tsx generates only a category title; its description and canonical behavior need improvement.
- src/lib/fourthwall/routes.ts constructs merchandise links as /{CURRENCY}/product/{slug}. The exact route file serving this path and its metadata/schema wiring must be located and inspected before changing merchandise SEO.
- The homepage currently relies on root layout defaults and does not have a page-specific metadata export in the inspected source.

## 5. Blog gap confirmed alongside product audit

- src/app/(storefront)/blog/[slug]/page.tsx exports generic static metadata (Blog | Ethiopian Orthodox Heritage) rather than article-specific generateMetadata().
- src/lib/blog/native.ts maps stored SEO title, description, canonical URL, and social image into the BlogPost model.
- src/components/admin/BlogPostEditor.tsx currently exposes SEO title and description. The save payload ties social_image_url to the featured image, and the canonical URL is not exposed in the inspected editor.
- Existing blog metadata fields should be connected safely to public output without disturbing draft/preview/published parity.

## 6. Required next audit before code

1. Locate the exact currency-aware merchandise detail route and trace its data loading, metadata, schema, canonical URL, and currency behavior.
2. Inspect the production Supabase columns and constraints for merch, downloads, kdp_books, and blog_posts; do not infer database state solely from TypeScript.
3. Locate the actual admin editors/forms for merchandise, downloads/eBooks, and KDP books; verify which SEO fields are editable, saved, validated, and previewed.
4. Inspect current sitemap/robots files and root metadata configuration.
5. Add tests around existing helpers before changing their behavior.

## 7. Professional target

The upgrade should deliver unique metadata, stable canonical URLs, intentional indexability, accurate Open Graph/Twitter previews, validated schema.org data, quality image/alt handling, useful category metadata, internal linking, and deterministic editorial diagnostics. Product SEO and blog SEO should share reusable technical conventions but retain separate content-specific schema and validation rules.

The core must work without paid SEO APIs. Google Search Console or Merchant Center may be considered later as optional integrations after reviewing free access, permissions, privacy, and data terms. SEO scores are diagnostics, not ranking predictions or guarantees.
