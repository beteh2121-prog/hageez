# SEO & AI-Search Blogging Assistant — Phase 0 Architecture Audit

**Audit date:** 2026-12-28  
**Status:** Complete — read-only discovery  
**Repository:** https://github.com/beteh2121-prog/hageez  
**Audited default-branch commit:** `a3d6862a4d79cba49131c25c8cb09fc273c7a5d4`  
**Supabase target:** HaGeez project `ppyvxclxdyyvtrmeklqq`  
**Scope:** Existing CMS/editor, content model, SEO metadata, public rendering, database/RLS, tests, CI, Cloudflare deployment. No application or database writes were made.

## 1. Executive conclusion

HaGeez already has a native Supabase-backed Blog CMS and partial SEO infrastructure. The correct strategy is to extend these systems—not create a second CMS, second editor, or duplicate article store.

The biggest immediate gap is not a lack of AI writing UI. It is the incomplete connection between existing article SEO fields and the public page metadata. The editor currently supports a basic SEO title and description, but the public article route exports generic static metadata instead of generating metadata from the published article. Several existing database fields are also not exposed in the blog editor.

**Recommendation:** implement a small, deterministic technical-SEO foundation in the existing CMS first. Then build the research and AI-search assistant as an integrated workflow using the existing editor and article data.

## 2. Verified application architecture

| Area | Verified implementation |
|---|---|
| Framework | Next.js 14.2.35, React 18.3.1, TypeScript 5.5.4 |
| Database/client | Supabase JS 2.x and `@supabase/ssr` |
| CMS | Native `blog_posts` and related editorial tables |
| Article content | Portable-Text-compatible JSON in `blog_posts.content` |
| Admin editor | `src/components/admin/BlogPostEditor.tsx` |
| Content editor | `src/components/admin/BlogContentEditor.tsx` |
| Article preview | `src/components/admin/BlogPostPreview.tsx` |
| Public data access | `src/lib/blog/native.ts` |
| Public article route | `src/app/(storefront)/blog/[slug]/page.tsx` |
| Public listing | `src/app/(storefront)/blog/page.tsx` |
| Hosting | Cloudflare Workers through OpenNext/Wrangler |
| Tests | Vitest plus isolated PostgreSQL CMS/RLS tests in GitHub Actions |

Relevant package versions and scripts were read from `package.json`. Cloudflare configuration was read from `wrangler.jsonc`; deployment is not configured for Vercel.

## 3. Existing CMS and live database

The connected Supabase project was verified as `ACTIVE_HEALTHY`, running PostgreSQL 17.6. The audit used read-only project introspection and SELECT queries.

Live editorial tables include:

- `blog_posts`
- `blog_authors`
- `blog_categories`
- `blog_tags`
- `blog_post_tags`
- `blog_revisions`
- `blog_media`
- `blog_media_storage_accounts`

All of these tables were reported with RLS enabled. Live policy inspection confirmed that public readers can select published posts only, while editorial write/read policies use the `is_blog_editor()` helper. The repository also has isolated PostgreSQL policy tests in `supabase/tests/blog_cms_rls.sql`.

The live migration history contains:

- `20261224142457_native_blog_cms_initial_schema`
- `20261224153134_create_blog_media_storage_bucket`
- `20261225170526_blog_media_b2_multi_account`
- `20261225221304_blog_media_b2_deletion`
- `20261226133118_blog_featured_image_metadata`

This proves the old statement in `docs/native-blog-cms.md` that the initial schema had not been applied is stale. That documentation is being corrected in this PR.

### Live article and SEO-field coverage

An aggregate-only query found:

| Measure | Current count |
|---|---:|
| Total blog posts | 2 |
| Published posts | 2 |
| Draft posts | 0 |
| Scheduled posts | 0 |
| Posts with SEO title | 1 |
| Posts with SEO description | 1 |
| Posts with canonical URL | 0 |
| Posts with social image URL | 2 |
| Posts with non-empty content | 2 |

No article content or user records were read for this summary.

## 4. Existing SEO capabilities and gaps

### Already present

The `blog_posts` table has:

- `seo_title`
- `seo_description`
- `canonical_url`
- `social_image_url`
- `featured_image_url`
- `featured_image_alt`
- `featured_image_caption`

The `BlogPost` TypeScript model already has fields for SEO title, description, canonical URL, and social image. `src/lib/utils/buildSeoMetadata.ts` provides metadata helpers for merchandise, downloads, and books.

### Blog editor limitations

`BlogPostEditor.tsx` currently:

- Loads and saves `seo_title` and `seo_description`.
- Writes `social_image_url` from the featured image URL.
- Does not expose the existing `canonical_url` as an editable field.
- Does not provide a separate social-image field.
- Does not expose keyword/focus-keyword or no-index controls.

The generic `src/components/admin/SeoEditor.tsx` has fields for focus keyword, SEO title, description, keywords, Google category, and OG image. However, the blog editor does not import or use this component. It must not be assumed that blog posts already support those fields.

The private preview reuses the article layout, but it does not currently provide a search-result/social metadata preview.

### Public metadata gap — highest priority

`src/app/(storefront)/blog/[slug]/page.tsx` exports a fixed generic `metadata` object titled “Blog | Ethiopian Orthodox Heritage”. It does not currently implement article-specific `generateMetadata()`.

`src/lib/blog/native.ts` maps the database SEO title, description, canonical URL, and social image into the `BlogPost` model, but it sets `seoKeywords` to null and `noIndex` to false. The article route is therefore not using the available article SEO data to generate page metadata.

The root layout only supplies site-wide default title/description/Open Graph information. The blog listing has a static listing title and description.

A recursive repository tree inspection found no dedicated `sitemap.ts`, `robots.ts`, or sitemap/robots files. No dedicated blog SEO/metadata unit test was found; the existing blog-specific unit test covers Portable Text reading time.

## 5. Rendering, preview, and publishing integration

The existing public article renderer is `BlogArticleContent.tsx`; the editor preview also uses this renderer. The CMS preserves Portable Text content and uses revision snapshots before updates. The current publishing flow remains the authoritative publishing path.

The article route has `revalidate = 600` and currently contains temporary diagnostic render branches selected by query parameters. These are existing production-code diagnostics and should be reviewed separately before any cleanup; this audit did not change them.

The assistant must not create a parallel content format or publishing workflow. AI-generated content and edits should be inserted into the existing editor as reviewable suggestions, preserving the existing Portable Text blocks and media references.

## 6. Supabase security observations

- The connected project is the authoritative HaGeez project and was confirmed healthy.
- All inspected blog tables have RLS enabled.
- Live policies were inspected read-only; no policy or schema was changed.
- Supabase currently reports a warning because authenticated users can execute the `SECURITY DEFINER` helper `public.is_blog_editor()`. It is used by the blog RLS policies and returns a boolean, but its exposed RPC surface should be reviewed in a separate security-hardening task.
- Supabase also reports multiple-permissive-policy performance warnings on blog read policies.
- The broader project has two critical Supabase findings for SECURITY DEFINER views: `public.affiliate_stats` and `public.featured_content`. These are outside the SEO/blogging feature scope and were not modified. They deserve a separate security review.

Do not change any of these policies or functions as part of the SEO assistant without a separately scoped review and regression tests.

## 7. CI and deployment evidence

At audit time, the current `main` commit was `a3d6862a4d79cba49131c25c8cb09fc273c7a5d4`.

- Main CI run #530 (ID `52168725398`) completed successfully. Its five jobs passed: lint/TypeScript, unit tests, production build verification, isolated Cloudflare Worker build, and Blog CMS RLS tests.
- Cloudflare deployment run #154 (ID `52168725282`) completed successfully on that commit.
- The deploy workflow includes a production smoke check for `/blog/ghjjjlh-fhfj` and fails unless the published article route returns HTTP 200. The successful run therefore confirms that route-level HTTP check passed for that deployment.
- The available external page-inspection tool could not independently load the Worker URL, so rendered HTML metadata and visual browser behavior were not separately inspected in this audit.

PR #85 (mobile article media) and PR #84 (mobile article-first ordering) are both merged. Their responsive changes are part of the current main code.

## 8. Recommended implementation sequence

### Phase 1A — Complete technical SEO for existing blog posts

Use the existing CMS and database fields first:

1. Add article-specific `generateMetadata()` to the public article route, using SEO title/description with sensible title/excerpt fallbacks.
2. Emit canonical URL only when a valid canonical is supplied; otherwise use the current article URL.
3. Use the social image field with a featured-image fallback for Open Graph/Twitter metadata.
4. Add article structured data (Article/BlogPosting) only from verified article, author, publication, and image fields.
5. Add sitemap and robots handling based on published, indexable articles.
6. Add editor controls for canonical URL and a distinct social image, preserving current featured-image behavior.
7. Add unit tests for metadata fallback, canonical handling, image selection, and structured data.
8. Verify the public article route, preview parity, and Cloudflare build/deployment.

Do not add a database column for every diagnostic metric. Do not add keyword meta tags just to imitate legacy SEO plugins. If focus-keyword/keyword-cluster data is needed for scoring, first decide whether it belongs in a separate analysis record rather than treating it as a search-ranking signal.

### Phase 1B — Research-assistant foundation

After the technical SEO baseline is stable, add the minimal authenticated research workspace: project/topic input, explicit locale/language, saved research job states, editor-supplied sources, and a traceable content brief. Reuse the existing auth/RLS patterns.

### Later phases

Add SERP/competitor data only after a free-tier, API access, terms, privacy, rate-limit, and Cloudflare compatibility review. Build the evidence ledger, outline assistant, writing assistance, transparent scoring, internal-link suggestions, and Search Console reporting in separate reviewable phases.

The MVP must remain useful without paid SERP APIs. Manual inputs, first-party content, editor-provided sources, and deterministic diagnostics are the safe baseline.

## 9. Audit limitations and non-actions

- No source code, database schema, migration, RLS policy, secrets, Cloudflare settings, or production content was modified.
- No new provider was selected or connected.
- No AI/SEO assistant feature is implemented yet.
- The audit did not inspect private provider dashboards for third-party search APIs or Search Console.
- The audit did not independently inspect rendered production HTML or perform authenticated visual testing of the admin editor.
- The live database checks were read-only and aggregate-only, except for metadata/policy introspection.

## 10. Phase 0 acceptance

**Phase 0 is complete:** the existing architecture, editor, article model, SEO fields, RLS/migration history, CI/deployment workflow, and known gaps have been mapped with repository and live-project evidence. The next authorized implementation work can be planned without creating a duplicate CMS or guessing at the database design.
