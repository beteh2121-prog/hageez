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

## 4. Initial route baseline before PR #88

- src/app/(storefront)/books/[asin]/page.tsx has generateMetadata(), canonical metadata, Open Graph image, and buildBookSchema().
- src/app/(storefront)/downloads/[slug]/page.tsx has generateMetadata(), canonical metadata, and buildDigitalDocumentSchema().
- src/app/(storefront)/books/page.tsx, shop/page.tsx, ebooks/page.tsx, and downloads/page.tsx have static collection metadata.
- src/app/(storefront)/c/[slug]/page.tsx generates only a category title; its description and canonical behavior need improvement.
- src/lib/fourthwall/routes.ts constructs merchandise links as /{CURRENCY}/product/{slug}. The exact route file serving this path and its metadata/schema wiring must be located and inspected before changing merchandise SEO.
- The homepage currently relies on root layout defaults and does not have a page-specific metadata export in the inspected source.

## 5. Initial blog SEO gap — resolved by PR #88

- src/app/(storefront)/blog/[slug]/page.tsx exports generic static metadata (Blog | Ethiopian Orthodox Heritage) rather than article-specific generateMetadata().
- src/lib/blog/native.ts maps stored SEO title, description, canonical URL, and social image into the BlogPost model.
- src/components/admin/BlogPostEditor.tsx currently exposes SEO title and description. The save payload ties social_image_url to the featured image, and the canonical URL is not exposed in the inspected editor.
- Existing blog metadata fields should be connected safely to public output without disturbing draft/preview/published parity.

## 6. Audit closure — implementation prerequisites completed

1. **Completed:** located and traced the currency-aware merchandise detail route, its data loading, metadata, schema, canonical URL, and currency behavior.
2. **Completed:** confirmed the production SEO columns and aggregate coverage for merch, downloads, kdp_books, and blog_posts.
3. **Completed:** verified the existing MerchForm, DownloadForm, and BookForm SEO editor integration and the native Blog editor persistence path.
4. **Completed:** confirmed that sitemap/robots routes were absent from the baseline; PR #88 added both and configured the shared metadata base.
5. **Completed:** added unit tests for existing metadata helpers, structured data, canonical URL handling, and social-image validation.

No further prerequisite architecture audit is required before the next planned phase. The next work is an SEO health dashboard and editorial metadata completion, not another schema or CMS implementation.

## 7. Professional target

The upgrade should deliver unique metadata, stable canonical URLs, intentional indexability, accurate Open Graph/Twitter previews, validated schema.org data, quality image/alt handling, useful category metadata, internal linking, and deterministic editorial diagnostics. Product SEO and blog SEO should share reusable technical conventions but retain separate content-specific schema and validation rules.

The core must work without paid SEO APIs. Google Search Console or Merchant Center may be considered later as optional integrations after reviewing free access, permissions, privacy, and data terms. SEO scores are diagnostics, not ranking predictions or guarantees.


## 8. Detailed route and editor verification — 2026-12-28

The follow-up source audit located the exact Fourthwall merchandise detail route and confirmed the shared product SEO editor is already wired into all three product admin forms.

### Exact product route wiring

- Merchandise detail route: src/app/(storefront)/[currency]/product/[handle]/page.tsx.
  - It loads Fourthwall data and the matching active Supabase merch row.
  - It already exports generateMetadata() and uses buildMerchSeo().
  - Currency variants are intended to canonicalize to the default USD product path through productPath().
  - Before the SEO implementation PR, Open Graph output only included an image; it omitted explicit title, description, URL, site name, Twitter metadata, and the optional keyword field. The route used a localhost fallback for NEXT_PUBLIC_SITE_URL.
  - The public route also uses live Fourthwall variant prices and stock to render Product JSON-LD; a catalog-backed fallback is used when Fourthwall cannot be loaded.
- Book detail route: src/app/(storefront)/books/[asin]/page.tsx. It already uses buildBookSeo() and Book schema. The previous schema incorrectly labelled an Amazon ASIN as an ISBN; this is corrected in the implementation PR. Public detail lookup now also filters to is_published=true.
- Digital download detail route: src/app/(storefront)/downloads/[slug]/page.tsx. It already uses buildDownloadSeo() and DigitalDocument schema, but before the implementation PR it omitted Open Graph/Twitter metadata and emitted raw file-type labels as encodingFormat.
- Collection pages /shop, /books, /ebooks, /downloads and /blog had static title/description only. Dynamic /c/[slug] metadata contained only a title. The home page relied on root defaults.
- The shared SEO editor is already rendered by BookForm, DownloadForm, and MerchForm. Existing Zod schemas already validate SEO title/description lengths and social image URLs; no new product editor or product SEO database columns are needed.

### Live aggregate SEO coverage (read-only)

Supabase project ppyvxclxdyyvtrmeklqq, aggregate counts only; no product or article content was read.

| Content type | Total | SEO title | SEO description | Social image | Focus keyword |
|---|---:|---:|---:|---:|---:|
| merch | 13 | 0 | 0 | 0 | 0 |
| downloads | 2 | 0 | 0 | 0 | 0 |
| kdp_books | 2 | 0 | 0 | 0 | 0 |
| blog_posts | 2 | 1 | 1 | 2 | not a blog_posts column |

The blog_posts table has canonical_url and social_image_url fields. No noindex field exists in the current native CMS model. The current public blog query returns published posts only; unpublished/draft posts are excluded from public detail lookup and sitemap generation.

### Implementation PR #88 — merged and deployed

- PR #88: https://github.com/beteh2121-prog/hageez/pull/88
- Merge commit: ce73a448ac518ab91fdeb3ec503ecac4cec7f48a
- The final PR CI run passed all five jobs: lint/TypeScript, Blog CMS RLS, isolated B2 diagnostic Worker build, 140 unit tests across 23 files, and production/Cloudflare Worker build verification.
- Cloudflare production deployment run #156 completed successfully.
- The deployment workflow's published-article route check returned HTTP 200. Static, plain, article, and sidebar diagnostic modes also returned HTTP 200; middleware and Worker health checks passed.
- The implementation reuses existing SEO columns and admin forms. No database migration, production content update, secrets change, or paid provider integration was required.

### 9. Production implementation and remaining verification

The following capabilities are now deployed:
- Shared site metadata base and safe production-origin fallback; canonical URL normalization and absolute HTTP(S) social image validation.
- Merchandise detail metadata and Open Graph/Twitter previews, with currency variants canonicalized to the default USD URL.
- Book and digital-download metadata, Open Graph/Twitter previews, and content-accurate Book/DigitalDocument structured data.
- Blog article-specific metadata, canonical handling, independent social image controls, live search preview, and BlogPosting structured data.
- Unique metadata for homepage, collection pages, visible category pages, About, and Contact.
- Sitemap generation for active merchandise, public downloads, published KDP books, published blog articles, non-empty visible categories, and public collection pages; robots rules exclude admin/API/cart/auth routes.
- Structured data avoids treating ASIN as ISBN, avoids unsupported inventory claims, and omits empty product offers. Legacy meta-keywords tags are not emitted.

**Verification limitation:** the deployment workflow verified the published blog route and diagnostic modes, but the external web inspection connection could not independently retrieve the Worker-hosted sitemap.xml or robots.txt. Do not claim direct HTTP verification of those two endpoints. Add dedicated deployment smoke assertions for sitemap and robots in a follow-up workflow improvement.

### 10. Remaining editorial SEO work

The production aggregate coverage recorded in Section 8 remains the baseline:
- 13 merchandise records, 2 downloads, and 2 KDP books have no custom SEO title, description, social image, or focus keyword.
- Of 2 published blog posts, one has a custom SEO title/description, both have social images, and neither has a canonical override.

The deployed technical layer supplies safe metadata fallbacks, but it does not automatically create genuinely unique editorial copy for every item. The read-only authenticated SEO health dashboard is now implemented in PR #90 and deployed at /admin/seo. It checks missing custom titles/descriptions, duplicate and overlong metadata, missing social images, and short source descriptions. It generates local draft suggestions from existing content and provides copy actions; it does not write to the database or publish anything. Editors must review and save approved metadata through the existing product/blog editors.


### 11. SEO health dashboard — PR #90 merged and deployed

- PR #90: https://github.com/beteh2121-prog/hageez/pull/90
- Merge commit: 2b8d72c13fd4f9b98026292bfc4e5c573e3c4603
- The final PR CI passed all five jobs, including 146 unit tests across 24 files.
- Cloudflare deployment run #158 completed successfully. The published blog route and the existing static/plain/article/sidebar diagnostics returned HTTP 200.
- The authenticated admin route is /admin/seo. It audits active merchandise, public downloads, published KDP books, and published blog posts only. Drafts are excluded.
- Checks include missing custom titles/descriptions, duplicate and overlong metadata, missing social images, and short source descriptions. Suggestions are derived locally from existing content and are explicitly drafts. Copying suggestions does not save or publish them.
- No database migration, RLS policy change, production content write, secret change, or paid provider integration was required.
- Authenticated visual acceptance of the admin page is not independently verified because no authenticated browser session was available. The route compiled and was included in the successful Cloudflare deployment.
- The product SEO editorial gap remains: all 13 merch, 2 downloads, and 2 KDP book records still need unique, editor-approved custom SEO titles/descriptions and any missing images. The dashboard now makes this work visible and reviewable.


## 12. Merchandise HTTP 500 incident follow-up — 2026-12-28

The production merchandise detail route was restored by explicitly disabling ISR for the product detail segment. The page now uses `dynamic = 'force-dynamic'` and `revalidate = 0` because its product data and Fourthwall credentials are read at request time in the Cloudflare Worker. A route-specific `noStore` option is also used for the Fourthwall single-product fetch in the Server Component; other callers keep the existing Next data-cache behavior.

Verification after PR #112:
- Cloudflare deployment run `52307249714` succeeded.
- Main CI run `52307249581` passed all five jobs.
- Production SEO smoke run `52307749783` passed four executions. The exact merchandise URL returned HTTP 200 and its canonical/social metadata and Product structured data were verified in each execution.
- Blog, book, digital download, robots.txt, and sitemap.xml passed in those smoke executions.
- A successful Worker tail recorded Fourthwall and Supabase both found, one product image, one purchasable variant, a checkout origin, and entry into the product purchase component.

One of three immediate deployment warm-up requests returned HTTP 500 while the other two returned HTTP 200. Four subsequent full smoke executions passed. The route is restored and repeatedly verified, but the isolated warm-up anomaly remains a monitoring item. The exact Next.js production error digest was not exposed, so the effective ISR/runtime correction is documented without claiming an unobserved internal exception.

References:
- [PR #110](https://github.com/beteh2121-prog/hageez/pull/110)
- [PR #111](https://github.com/beteh2121-prog/hageez/pull/111)
- [PR #112](https://github.com/beteh2121-prog/hageez/pull/112)
- [Cloudflare deployment](https://github.com/beteh2121-prog/hageez/actions/runs/52307249714)
- [Main CI #622](https://github.com/beteh2121-prog/hageez/actions/runs/52307249581)
- [Production SEO smoke](https://github.com/beteh2121-prog/hageez/actions/runs/52307749783)


## 13. Latest production confirmation — 2026-12-28

After the merchandise route was corrected to request-time rendering (PR #112), a documentation-only follow-up merge triggered Cloudflare deployment #178. The deployment succeeded, and the dedicated authenticated provider diagnostics returned HTTP 200 for both Fourthwall and Supabase with outcome `found`. The subsequent production SEO smoke on the same latest-main commit passed:
- Merchandise exact URL HTTP 200; canonical/social metadata and Product structured data verified.
- Blog, KDP book, and digital download detail pages HTTP 200 with expected structured data.
- robots.txt and sitemap.xml returned HTTP 200 and passed expected content checks.

The Worker trace also recorded successful product-data completion, checkout origin availability, `canBuyHere=true`, and entry into the product purchase component with its image and variant. The initial deployment had one anomalous warm-up HTTP 500 among three requests, but all later full smoke executions passed. Keep monitoring for recurrence; do not describe the anomaly as impossible.

References:
- [Cloudflare deployment #178](https://github.com/beteh2121-prog/hageez/actions/runs/52308478278)
- [Main CI](https://github.com/beteh2121-prog/hageez/actions/runs/52308478334)
- [Latest production SEO smoke](https://github.com/beteh2121-prog/hageez/actions/runs/52308845806)
