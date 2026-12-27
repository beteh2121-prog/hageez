# Native HaGeez Blog CMS — verified architecture and rollout status

**Last verified:** 2026-12-28  
**Application repository:** https://github.com/beteh2121-prog/hageez  
**Authoritative Supabase project:** `ppyvxclxdyyvtrmeklqq`

## Purpose and architecture

HaGeez uses its native Supabase-backed editorial CMS. Public blog reads use the `blog_posts` data model; the admin editor is under `/admin/blog`. Article body content is stored as Portable-Text-compatible JSON so existing rich content blocks and the public renderer can be preserved.

The original `blog_cms_initial_schema.sql` is the initial schema definition, not a statement that the live database is still awaiting migration. The live project was inspected read-only on 2026-12-28 and contains the editorial tables and migrations listed below.

## Live tables verified

- `blog_posts` — article content, status, publication time, SEO title/description, canonical URL, social image, and featured-image metadata.
- `blog_categories`, `blog_tags`, `blog_post_tags` — editorial taxonomy.
- `blog_authors` — public-safe author display fields.
- `blog_revisions` — prior content snapshots.
- `blog_media` — media metadata and object references.
- `blog_media_storage_accounts` — configured B2 storage-account metadata.

All of these tables were reported with Row Level Security enabled during live schema introspection.

## Live migration history verified

The connected Supabase project reports these migrations:

1. `20261224142457_native_blog_cms_initial_schema`
2. `20261224153134_create_blog_media_storage_bucket`
3. `20261225170526_blog_media_b2_multi_account`
4. `20261225221304_blog_media_b2_deletion`
5. `20261226133118_blog_featured_image_metadata`

The production project status was `ACTIVE_HEALTHY` during the audit. No schema changes were made during that inspection.

## Security model

- Public readers can read published posts only.
- Draft/revision/media/editorial write operations are protected by editorial RLS policies.
- Editorial policies use `public.is_blog_editor()`, which checks the authenticated profile role.
- The function is SECURITY DEFINER because profile RLS limits ordinary profile reads; it has a fixed search path and is granted to authenticated users for policy evaluation.

The 2026-12-28 Supabase advisor inspection reports a warning because authenticated users can also invoke `is_blog_editor()` through the exposed public RPC surface, plus multiple-permissive-policy performance warnings on blog tables. These should be reviewed separately; do not change the helper or policies casually because they are part of the current CMS authorization model.

The broader Supabase project also has two critical SECURITY DEFINER view findings (`public.affiliate_stats` and `public.featured_content`). They are outside the blog CMS and SEO assistant scope and require a separate security review.

## Current live data snapshot

Aggregate-only read query on 2026-12-28:

| Measure | Count |
|---|---:|
| Blog posts | 2 |
| Published | 2 |
| Draft | 0 |
| Scheduled | 0 |
| Posts with SEO title | 1 |
| Posts with SEO description | 1 |
| Posts with canonical URL | 0 |
| Posts with social image URL | 2 |

No article body or personal user records were read for this snapshot.

## Current application integration

- Admin editor: `src/components/admin/BlogPostEditor.tsx`
- Rich content editor: `src/components/admin/BlogContentEditor.tsx`
- Private article preview: `src/components/admin/BlogPostPreview.tsx`
- Public data adapter: `src/lib/blog/native.ts`
- Public article route: `src/app/(storefront)/blog/[slug]/page.tsx`
- Public blog listing: `src/app/(storefront)/blog/page.tsx`
- Public renderer: `src/features/blog/components/BlogArticleContent.tsx`

The editor saves revision snapshots and uses the existing Portable Text renderer for preview and publication. Do not create a second article store, editor, content format, or publishing pipeline.

## Known SEO integration gaps (audited 2026-12-28)

- The blog editor exposes only SEO title and meta description.
- The editor currently assigns the featured image URL to `social_image_url`; there is no separate social-image editor control.
- `canonical_url` exists in the database but is not exposed by the blog editor.
- The public article route currently exports generic static metadata rather than article-specific `generateMetadata()`.
- The public data adapter maps canonical/social metadata but does not map keyword fields; the live `blog_posts` table does not currently contain focus-keyword or SEO-keyword columns.
- The generic `src/components/admin/SeoEditor.tsx` component exists, but `BlogPostEditor.tsx` does not import it.
- No dedicated `sitemap.ts` or `robots.ts` route/file was found in the repository tree audit.
- No dedicated SEO metadata tests were found; the existing blog unit test covers Portable Text reading time.

See [SEO & AI-Search Phase 0 Audit](seo-ai-search-phase-0-audit.md) for the full evidence-backed gap analysis and recommended implementation order.

## CI and production route verification

On 2026-12-27, main CI run #530 (ID `52168725398`) completed successfully, including Blog CMS RLS tests, lint/TypeScript, unit tests, Next.js production build, and Cloudflare Worker build.

Cloudflare deployment run #154 (ID `52168725282`) completed successfully on main commit `a3d6862a4d79cba49131c25c8cb09fc273c7a5d4`. The deployment workflow includes a published-article smoke check for `/blog/ghjjjlh-fhfj` and fails unless the route returns HTTP 200; the successful workflow therefore confirms that route check passed for that deployment.

This does not prove authenticated visual acceptance of the editor, full metadata correctness, or every B2 lifecycle operation.

## Media and rollout acceptance limits

The live schema and migration history confirm that B2-related CMS structures and lifecycle migrations are present. They do **not**, by themselves, prove that all live provider operations work.

Do not claim complete B2 acceptance until a controlled test verifies upload, public image delivery, exact-version deletion, and ledger reconciliation using a disposable object. Do not delete or modify real article media during testing. Provider-side account permissions and secret values must not be requested in chat or written to source control.

## Safe rollout rules

- Preserve existing Portable Text content and media references.
- Keep public article reads restricted to published and already-published posts.
- Keep draft/revision/media metadata protected by RLS.
- Do not weaken RLS to resolve an unrelated application error.
- Verify the exact Supabase project before any database operation.
- Review and test migrations before applying them to production.
- Keep publishing in the existing CMS flow.
- Validate preview/published parity, including images, video, tables, links, embeds, and mobile layout.
- A successful CI or deployment is not a substitute for testing the changed live behavior.

## Historical note

Older project notes stating that the native CMS schema was only proposed and had not been run are superseded by the live migration and table introspection recorded above. Older notes about incomplete B2 operational acceptance remain valid until the controlled provider-level tests described above are completed.
