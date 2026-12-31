# Phase 1 Architecture Audit — SEO Research Assistant

**Status:** Read-only implementation audit completed; no application or database changes made.
**Date:** 2026-12-28
**Repository:** `beteh2121-prog/hageez`
**Scope:** Validate the existing CMS, admin authorization, Supabase schema/RLS, and Cloudflare-compatible boundaries before the first research-assistant implementation.

## Executive decision

Build one unified SEO and AI-search research assistant as an additive feature inside the existing authenticated HaGeez admin area. It must support the whole HaGeez content ecosystem: blog articles, physical merchandise, KDP books, eBooks, digital downloads, and public collections/categories. Reuse the existing product/blog SEO foundation, metadata and structured-data helpers, native Blog CMS, Supabase Auth/profile roles, and current admin design system. Do not replace existing editors, create a parallel publishing or catalog system, alter existing content records, or introduce a paid SERP/LLM dependency in the MVP.

The first useful release should be a **manual-first, content-type-neutral research workspace**: create a project for a selected content type and (where applicable) link it to an existing HaGeez content/product record; record topic/keyword and editorial context; save source references with provenance; and create an editable, content-type-appropriate brief. It must remain useful when no external provider is configured.

## Repository evidence inspected

- `src/app/admin/layout.tsx`: server-side defense-in-depth authorization calls Supabase `auth.getUser()`, then checks `profiles.role` for `admin` or `editor`.
- `src/middleware.ts`: existing admin route guard; keep it intact.
- `src/app/admin/blog/page.tsx`, `src/app/admin/blog/new/page.tsx`, and `src/app/admin/blog/[id]/page.tsx`: current native blog admin entry points.
- `src/components/admin/BlogPostEditor.tsx`: existing editor loads and saves native CMS records using the browser Supabase client; it preserves revisions before updating posts and handles SEO metadata, author, category, tags, featured media, and preview.
- `src/components/admin/BlogContentEditor.tsx`: custom contentEditable editor that serializes to the current Portable-Text-compatible JSON block model. It supports text formatting, links, tables, images, video and custom embeds. This is a high-regression-risk component and must not be replaced or modified for research-assistant MVP.
- `src/components/admin/BlogPostPreview.tsx`: existing preview path; preserve it.
- `src/components/admin/AdminSidebar.tsx`: admin navigation is centrally defined and already links to `/admin/blog` and `/admin/seo`.
- `src/app/admin/seo/page.tsx` and `src/components/admin/SeoHealthDashboard.tsx`: existing SEO health dashboard is a read-only audit with editor-reviewed copy suggestions, not a research workspace.
- `src/app/api/admin/blog/media/route.ts`: established server API pattern verifies request origin, Supabase user, and profile role; it uses service-role access only for the storage reservation workflow. This pattern is a reference, not a reason to use service role for ordinary research CRUD.
- `src/lib/supabase/client.ts`, `server.ts`, and `service.ts`: browser/server/service clients are separated. The service client bypasses RLS and must not be used for ordinary user-facing research reads/writes.
- `supabase/sql/blog_cms_initial_schema.sql` and `supabase/tests/blog_cms_rls.sql`: the native CMS has explicit grants and RLS tests. Existing blog tables include posts, authors, categories, tags, revisions, and media.

## Live Supabase baseline — read-only

The authoritative project `ppyvxclxdyyvtrmeklqq` was confirmed `ACTIVE_HEALTHY` on PostgreSQL 17.6. The live schema contains the native blog tables and all inspected blog tables have RLS enabled. Migration history includes the native blog CMS and subsequent media lifecycle migrations.

Supabase security/performance checks currently report pre-existing findings, including two **critical SECURITY DEFINER view** findings for `public.affiliate_stats` and `public.featured_content`, plus existing function-execution and RLS-performance warnings. These are not caused by this feature and were not changed. They should be handled as a separate security-hardening task with independent review and regression tests. Do not silently bundle unrelated fixes into the research-assistant work.

## Architecture decisions for Phase 1

1. **Keep publishing unchanged.** Research data is separate from `blog_posts`. An approved brief can later be used as a starting point for a normal native CMS draft, but the MVP must not publish or mutate an article automatically.
2. **No second editor.** The current Portable Text-compatible editor remains the only article editor. The research workspace stores briefs and structured notes, not a parallel article body format.
3. **Whole-catalog and content-type-aware.** Support blog articles, merchandise, KDP books, eBooks, digital downloads, and collections/categories through one project model. Use content-type-specific brief templates and optimization rules while sharing research, evidence, keyword context, and reporting. Link to existing content/product records where safe; never duplicate the catalog.
4. **Manual-first, provider-optional.** The MVP accepts a manually entered topic/keyword, locale, language, audience, content type, optional existing-record reference, search-intent notes, and source URLs. Do not display invented search volume, keyword difficulty, ranking, competitor, or AI-citation metrics.
5. **Source provenance is mandatory.** A source record should capture URL, title, publisher/domain, retrieval timestamp, optional publication date, short editor-entered evidence excerpt, notes, and a verification state. Clearly distinguish editor-entered material from machine-retrieved evidence in later phases.
6. **Do not fetch arbitrary URLs in the first release.** Store and validate source URLs only. Any later server-side crawler must have SSRF protections, DNS/IP validation, redirect limits, content-size/time limits, robots/terms review, and a strict allow/deny policy before it is enabled.
7. **Use the existing authorization model.** Only authenticated users with `profiles.role IN ('admin','editor')` can access research workspaces. Apply RLS to every new public-schema table. Keep service-role credentials out of client code and do not rely on client-side role checks.
8. **Keep records auditable.** Research projects and source/brief records should retain `created_by`, timestamps, and stable IDs. Validate input length and URL format server-side as well as in the UI.
9. **No background queue until there is real work to run.** Manual research capture is synchronous. Introduce durable job/run records only when a later provider-backed process genuinely needs asynchronous execution, retries, progress, or cancellation. This avoids a queue that merely stores manual form submissions.
10. **Cloudflare compatibility.** Use Web APIs and existing Next.js/Supabase patterns. Do not introduce Node-only crawling or file-system assumptions into Worker request paths.
11. **Free-first provider boundary.** Any future SERP or model provider must be behind a replaceable adapter and reviewed for free-tier limits, payment-method requirements, terms, privacy, rate limits, freshness, and Cloudflare compatibility before integration.

## Proposed Phase 1 data model (design only; not migrated)

After the first implementation PR is reviewed, add a small, additive schema for:

- `seo_research_projects`: title, primary keyword/topic, locale, language, device, audience, **content type**, optional reference to an existing HaGeez content/product/category record, editorial context, owner/editor audit fields, timestamps, and lifecycle status. Content type must cover blog article, merchandise, book, eBook, digital download, and collection/category at minimum.
- `seo_research_sources`: project reference, normalized URL, title, publisher/domain, publication/retrieval dates, short evidence excerpt, editorial notes, verification state, creator, and timestamps.
- `seo_content_briefs`: project reference, search-intent assessment and confidence, recommended format, editable outline JSON, unique-angle notes, status, creator/editor audit fields, and timestamps.

Use foreign keys and indexes for project lookups, uniqueness rules that prevent accidental duplicate source records within a project, check constraints for status values, and explicit RLS policies. Do not modify existing blog table policies or schemas. Confirm the actual deployed helper-function behavior and grants before referencing any existing helper in new policies. The migration must include isolated PostgreSQL RLS tests for anonymous, customer, editor, and admin behavior.

## Phase 1 delivery slices

### 1A — Research workspace foundation

- Add an admin entry point that is visible only within the existing protected admin shell.
- Add project create/list/detail flows for manually entered topic and keyword context.
- Add source capture with URL validation and provenance fields; no server-side URL retrieval.
- Add a basic editable brief with intent notes and outline sections.
- Add additive schema and RLS tests only after the migration has been locally/CI-tested.
- Keep all AI/provider functionality absent or explicitly disabled until a later phase.

### 1B — Research quality and UX

- Add robust empty/loading/error states, safe retry behavior, form validation, duplicate-source feedback, and accessible controls.
- Add unit and integration coverage for validation, ownership, CRUD, and malformed input.
- Verify existing blog editor, preview, publish flow, product routes, and checkout are unchanged.

### 1C — Phase acceptance

- Admin/editor can create, edit, list, and delete only permitted research records.
- Anonymous users and customer-role users cannot read or write research records.
- Source URLs are stored but never fetched by the MVP.
- Brief content can be copied or used as a deliberate starting point for a native CMS draft; no silent publishing or mutation.
- Existing blog draft/preview/published behavior and the production storefront remain healthy.
- Lint, TypeScript, unit tests, RLS tests, production build, Cloudflare Worker build, and production smoke checks pass.
- Documentation records exact PR, migration, CI, deployment, and verification evidence.

## Whole-catalog coverage requirements

- **Blog articles:** topic/intent, editorial angle, outline, evidence, internal links, and handoff to the existing Blog CMS.
- **Merchandise:** product intent, audience/use case, accurate product attributes, title/description, category and Product/Offer structured-data review against real catalog facts.
- **Books:** author/title/topic positioning, accurate bibliographic details, Book structured-data review, and discovery links.
- **eBooks and digital downloads:** format, audience, use case, file/delivery facts, landing-page copy, and DigitalDocument/Product schema review where applicable.
- **Collections/categories:** category intent, unique introductory content, canonical/indexability checks, and relevant product links.

Use type-specific fields only when the source record actually supports them. Do not invent prices, stock, ratings, authors, formats, or file details. Existing product/editor workflows remain authoritative for saving catalog changes.

## Explicit non-goals for this phase

No SERP scraping, competitor crawling, search-volume/KD estimates, AI model integrations, automatic article generation, automatic optimization, plagiarism claims, Google Search Console connection, auto-publishing, changes to the current blog editor's content model, or changes to merchandise/checkout.

## Current decision

Proceed with Phase 1A as an isolated, additive feature. Do not apply a production migration or deploy a new research UI until the implementation PR has passed review and the isolated RLS/security tests. The existing production website remains untouched by this audit. The architecture and next implementation slice are whole-catalog, not blog-only.


## Implementation progress — Phase 1A — 2026-12-28

The first implementation slice is in progress on [`feat/unified-seo-research-workspace-phase-1a`](https://github.com/beteh2121-prog/hageez/tree/feat/unified-seo-research-workspace-phase-1a).

- Added an additive SQL foundation for projects, source references, and one editable brief per project. The project content-type constraint covers blog article, merchandise, book, eBook, digital download, and collection/category.
- Added RLS policies for all three tables using the already-deployed `public.is_blog_editor()` helper. A read-only catalog inspection confirmed that helper is SECURITY DEFINER with `search_path=pg_catalog, public`, executable by `authenticated`, and not executable by `anon`. Its existing CMS role semantics are reused; no new privileged function is introduced.
- Added isolated SQL role tests for anonymous, customer, editor, and admin access and included them in the existing Blog CMS RLS test entry point.
- Added the authenticated admin workspace UI at `/admin/seo-research` for project creation/listing, manual source capture, and brief editing. Source URLs are stored only; no network fetch occurs.
- The automated CI gate is complete. The feature is not yet accepted: authenticated UI/runtime acceptance must be performed against a non-production schema, and the SQL must be converted into a reviewed Supabase migration through the CLI workflow before any production schema change. No production migration or deployment has occurred.

- Verification finding: the first CI run caught a malformed `normalized_url` CHECK expression in the new schema SQL. This was corrected on the implementation branch. Other jobs in that run (lint/TypeScript, unit tests, app build, and Worker build) passed; RLS must be rerun against the corrected head before merge.


## CI finding and correction — 2026-12-28 (second run)

The second PR #118 CI run isolated the remaining failure to the SQL test setup. The source table's `normalized_url` CHECK expression had been truncated, and stale SQL fragments had remained after the transaction terminator. PostgreSQL reported a syntax error at `unverified` because the preceding CHECK expression was unterminated. The SQL file has now been reduced to one complete transaction and the URL expression is restored to `and normalized_url ~* '^https?://[^[:space:]]+$'`. The file was re-read from the branch and verified to contain exactly one `seo_research_sources` table definition and one transaction terminator. CI run [#52338879926](https://github.com/beteh2121-prog/hageez/actions/runs/52338879926) subsequently passed all five jobs, including the integrated PostgreSQL RLS suite. PR #118 remains unmerged pending code review and UI/runtime acceptance; no production migration/deployment has occurred.


## Corrected SQL CI verification — 2026-12-28

The corrected branch passed all five jobs in [CI run #52338879926](https://github.com/beteh2121-prog/hageez/actions/runs/52338879926): lint/TypeScript, unit tests, integrated PostgreSQL RLS tests, application build, and Cloudflare Worker build. This validates the isolated SQL test harness, not a production Supabase migration or deployed admin route. Continue with a full diff review, UX acceptance (including project/source lifecycle controls), and migration preparation before production use.


## Lifecycle and RLS review — 2026-12-28

The implementation adds project edit/delete and source edit/delete operations to the authenticated research workspace. Database inspection confirms both seo_research_sources.project_id and seo_content_briefs.project_id reference the project with ON DELETE CASCADE, matching the explicit confirmation shown in the UI. Project updates write updated_at and updated_by; source updates write updated_at. The source editor follows the same URL protocol validation and normalization as source creation.

The isolated RLS tests assert editor source update/delete and project deletion cascade behavior. The earlier test-commit discrepancy was corrected in commit `b922e7e`. Fresh CI run [#52345990184](https://github.com/beteh2121-prog/hageez/actions/runs/52345990184), against the latest documentation-updated head, completed successfully across all five jobs: RLS/lifecycle tests, isolated Worker build, lint/TypeScript, unit tests, and application/Cloudflare build verification.

Production remains unchanged: no Supabase migration, application deployment, or data mutation has been performed. Supabase CLI configuration/baseline preparation and authenticated UI acceptance are still outstanding.


## Supabase CLI baseline findings — 2026-12-28

A read-only check of the authoritative Supabase migration history returned exactly five recorded migrations:

- 20261224142457 — native_blog_cms_initial_schema
- 20261224153134 — create_blog_media_storage_bucket
- 20261225170526 — blog_media_b2_multi_account
- 20261225221304 — blog_media_b2_deletion
- 20261226133118 — blog_featured_image_metadata

The repository branch still has no supabase/config.toml (or config.jsonc) and no supabase/migrations directory. The current feature SQL is intentionally under supabase/sql and is only included by the isolated PostgreSQL CI harness. It must not be copied into production or represented as a CLI migration without first establishing the existing remote schema baseline.

The current Supabase CLI documentation for moving an existing hosted project to local development specifies: initialize the repo with supabase init; authenticate with supabase login; link the correct project ref; then run supabase db pull --remote to generate a baseline migration. The CLI asks whether to record that baseline as already applied in remote migration history; inspect the generated SQL and the effect before accepting. The initial pull can capture the entire remote schema, so it requires a full review and must preserve the five existing migration records. No CLI executable, Docker-compatible local stack, repository working tree, or Supabase access token is available in this GitHub connector session to perform that local baseline safely. No remote DDL or migration-history mutation was attempted.

Reference: [Supabase local development workflow](https://supabase.com/docs/guides/local-development/cli-workflows).


## Lifecycle test coverage correction — 2026-12-28

The previous review documentation overstated the lifecycle coverage present in `supabase/tests/seo_research_rls.sql`. Direct inspection showed the claimed source update/delete and project cascade assertions were absent. The test file was corrected in [commit `b922e7e`](https://github.com/beteh2121-prog/hageez/commit/b922e7e94a957520d09f46b1639d80c901dc3d8a): it now attempts editor source update, source deletion, project deletion, and verifies cascade removal of dependent sources and the content brief. The previously observed CI run #52342049953 predates this test correction; a fresh run on the corrected head must pass before this coverage is accepted. No production migration or deployment has occurred.


## Corrected lifecycle-test CI verification — 2026-12-28

CI run [#52343080375](https://github.com/beteh2121-prog/hageez/actions/runs/52343080375) completed successfully on the corrected branch head. All five jobs passed: PostgreSQL RLS/lifecycle tests, isolated B2 diagnostic Worker build, lint/TypeScript, unit tests, and combined application/Cloudflare build. This confirms the corrected source update/delete and project deletion cascade assertions in isolated CI. It does not verify the authenticated UI against a live Supabase schema. The remaining gates are authenticated UI/runtime acceptance and preparation/review of the Supabase CLI baseline and migration. No production migration or deployment has occurred; PR #118 remains open.


## Read-only Supabase readiness findings — 2026-12-28

The linked Supabase database was checked without making changes. It is healthy and reports five recorded migrations, latest `20261226133118` (`blog_featured_image_metadata`). The existing `public.is_blog_editor()` helper is present, while all three Phase 1A research tables are absent. Therefore, the research SQL remains unapplied to production. No DDL or data writes were performed. A proper CLI configuration/baseline, reviewed migration, and authenticated acceptance against a non-production schema remain required. Unrelated pre-existing Supabase security-linter findings were noted but not modified within this feature scope.


## Latest verification update — 2026-12-28

Fresh CI run [#52347631113](https://github.com/beteh2121-prog/hageez/actions/runs/52347631113) completed successfully on the documentation-updated branch commit. All five jobs passed: isolated B2 Worker build, PostgreSQL RLS/lifecycle tests, lint/TypeScript, unit tests, and application/Cloudflare build verification. This supersedes earlier notes saying the corrected lifecycle assertions were awaiting CI; those assertions passed in this run. PR #118 remains open and unmerged. Authenticated admin UI acceptance against a non-production schema and reviewed Supabase CLI baseline/migration preparation remain outstanding. No production migration, DDL, or deployment has occurred.


## Latest verification reconciliation — 2026-12-28

- Fresh GitHub Actions run [#52348925947](https://github.com/beteh2121-prog/hageez/actions/runs/52348925947) completed successfully against commit `e85ca5b3b27a27a46b691b0dc6f2c49234412fab`. All five jobs passed: PostgreSQL RLS/lifecycle tests, isolated B2 diagnostic Worker build, lint/TypeScript, unit tests, and application plus Cloudflare Worker build verification.
- This run supersedes earlier CI references in this document. Any earlier statement that corrected lifecycle assertions are awaiting CI is historical and no longer current; those assertions passed in this run.
- The automated CI gate is green. Authenticated admin UI/runtime acceptance against a non-production schema, Supabase CLI baseline/reconciliation, and reviewed tracked migration preparation remain open. The live Supabase database has not been changed; no production migration, merge, or deployment has occurred.
- PR #118 remains open and unmerged. Existing blog, merchandise, book, download, publishing, storefront, and checkout workflows remain outside the feature's change scope.


## Follow-up code review — brief status consistency — 2026-12-28

A focused review of the Phase 1A workspace found that saving a content brief updated the project status to `brief_ready` but ignored a possible database error from that second update, while still showing the new status locally. The brief-save path now reports that partial outcome accurately and only updates the displayed project status when the status write succeeds. This is a narrow additive fix in `SeoResearchWorkspace.tsx`; it does not change existing editors or publishing flows. Commit: `6b15de27466296890cbed642a00777269936cf48`. Fresh CI for this commit is still required; the in-progress run #52349886346 was started on the preceding documentation-only commit and does not validate this fix. Do not treat it as evidence for the new head.

## PR #118 follow-up RLS coverage review — 2026-12-28

- Both current CI runs were checked after completion: [#52350057698](https://github.com/beteh2121-prog/hageez/actions/runs/52350057698) validates the brief-status error-handling fix, and [#52350110922](https://github.com/beteh2121-prog/hageez/actions/runs/52350110922) validates the latest documentation-updated branch head. All five jobs passed in each run.
- A further focused review found that the customer-role RLS test explicitly checked project read/insert behavior but did not exercise read/insert denial for the source and brief tables. The test now checks customer SELECT visibility across all three research tables and verifies that customer INSERT attempts against projects, sources, and briefs are rejected.
- This is test-only hardening; no application behavior, existing editor, catalog, storefront, checkout, database, or deployment was changed. The new assertion commit is `f972773d1a7707dd4c24c3bfa07dce6c0a4d9e62` and requires a fresh CI run against its exact head.
- PR #118 remains open and unmerged. Production Supabase remains unchanged. Authenticated UI acceptance against a non-production schema and proper Supabase CLI baseline/reconciliation plus reviewed migration preparation remain outstanding.

## Customer RLS test delimiter correction — 2026-12-28

- CI run [#52351257790](https://github.com/beteh2121-prog/hageez/actions/runs/52351257790) completed with four of five jobs passing. The PostgreSQL RLS job failed immediately in the newly expanded customer-role test block because its dollar-quote delimiters had been reduced to a single `$` during the GitHub file update. PostgreSQL reported a syntax error at the opening `DO $` statement; this was a test-file syntax issue, not an application or policy failure.
- Corrected both delimiters to PostgreSQL `$$` in commit [76319e7](https://github.com/beteh2121-prog/hageez/commit/76319e7423fbc867b79a8f8141c73625dce37e7e). No application code, production database, existing editor, catalog, storefront, checkout, or deployment was changed.
- A fresh CI run against the corrected exact head is required. Do not count the failed RLS job as a successful security verification.
- PR #118 remains open and unmerged. Authenticated UI acceptance on a non-production schema and proper Supabase CLI baseline/reconciliation plus reviewed migration preparation remain outstanding. No production migration or deployment has occurred.

## RLS customer-block delimiter follow-up — 2026-12-28

- Fresh CI run [#52352541147](https://github.com/beteh2121-prog/hageez/actions/runs/52352541147) completed with four of five jobs passing. The PostgreSQL job reached `supabase/tests/seo_research_rls.sql` and failed at line 33 because the customer-role `DO` block still used a single-dollar delimiter (`DO $`). The remaining four jobs—lint/TypeScript, unit tests, isolated Worker build, and application/Cloudflare build—passed.
- The earlier correction note was not sufficient: inspection of the exact PR branch file showed the customer block still had the single-dollar opener and closer. Replaced that block's delimiters with the explicit PostgreSQL tag `$customer_rls$` in commit [1b0c90c](https://github.com/beteh2121-prog/hageez/commit/1b0c90c1c02737844a67871d2fb3f3ef64089b5a), avoiding ambiguity in the GitHub file-update path. This is test-only; no application code, production database, migration, merge, or deployment changed.
- A fresh CI run against the updated exact branch head is required. Do not count the failed RLS job as a successful RLS verification. PR #118 remains open and unmerged; non-production authenticated UI acceptance and reviewed Supabase CLI baseline/migration preparation remain outstanding.

## Customer RLS delimiter fix — successful exact-head CI — 2026-12-28

- Fresh CI run [#52353817172](https://github.com/beteh2121-prog/hageez/actions/runs/52353817172) completed successfully against branch head `0a2e6195fec57b4dffbe312eef83fbbb4212a1ed`. All five jobs passed: PostgreSQL RLS/lifecycle tests, isolated B2 diagnostic Worker build, lint/TypeScript, unit tests, and application plus Cloudflare Worker build.
- The PostgreSQL suite now parses and passes with the customer-role `DO` block using the explicit `$customer_rls$` delimiter introduced in commit [1b0c90c](https://github.com/beteh2121-prog/hageez/commit/1b0c90c1c02737844a67871d2fb3f3ef64089b5a). This confirms the automated RLS test suite and lifecycle assertions passed in the isolated CI database; it is not a substitute for authenticated UI acceptance against a prepared non-production Supabase schema.
- No production database writes/DDL, migration, merge, or deployment occurred. PR #118 remains open and unmerged. Authenticated non-production UI acceptance and reviewed Supabase CLI baseline/migration preparation remain outstanding.


## Latest PR #118 verification and focused review — 2026-12-28

- Documentation-updated branch head `6b51d0151ca9ffb43f452e5722a22f258173dcb9` passed all five jobs in [GitHub Actions run #52355190000](https://github.com/beteh2121-prog/hageez/actions/runs/52355190000): lint/TypeScript, isolated B2 diagnostic Worker build, PostgreSQL RLS/lifecycle tests, unit tests, and application plus Cloudflare Worker build verification.
- A focused source review re-read the research foundation SQL, the integrated RLS test entry point, the dedicated SEO RLS/lifecycle test, the workspace Supabase operations, the admin layout, and the existing `public.is_blog_editor()` helper. No confirmed defect requiring an immediate untested patch was identified. The helper is the existing SECURITY DEFINER function with restricted search_path and authenticated-only execution; the workspace uses the browser Supabase client rather than the service-role client.
- Review scope confirmed the workspace's project/source/brief operations correspond to the additive table relationships and constraints; source URL handling is HTTP/HTTPS-only and does not fetch remote URLs; project deletion explicitly confirms cascading removal of dependent research records. This is source-level review plus isolated CI, not authenticated UI acceptance against a non-production Supabase schema.
- Remaining acceptance gates are unchanged: (1) authenticated UI/runtime acceptance against a prepared non-production schema; (2) Supabase CLI initialization and remote schema baseline/reconciliation, followed by review and preparation of a tracked migration; (3) full PR review and separately authorized production migration/deployment. The repository still lacks the CLI configuration and migrations baseline needed to do this safely.
- PR #118 remains open, unmerged, and undeployed. No production DDL, data mutation, migration, or deployment was performed. Existing blog editing, publishing, catalog, merchandise, checkout, and storefront flows remain outside this feature change.


## Read-only Supabase baseline and CI confirmation — 2026-12-28

- GitHub Actions run [#52356329586](https://github.com/beteh2121-prog/hageez/actions/runs/52356329586) completed successfully against commit `f7fafa5eab86e66ed3c842fbd4129bedf3938655`. All five workflow jobs passed, including lint, TypeScript, PostgreSQL RLS tests, isolated B2 diagnostic Worker build, unit tests, and application/Cloudflare build verification.
- Read-only inspection of the connected HaGeez Supabase project `ppyvxclxdyyvtrmeklqq` found five recorded remote migrations, ending at `20261226133118` (`blog_featured_image_metadata`). The database reports PostgreSQL 17.6.1.121. The three Phase 1A tables (`seo_research_projects`, `seo_research_sources`, and `seo_content_briefs`) are not present in the inspected public schema; the feature foundation SQL remains isolated CI SQL and has not been applied to the connected database.
- The repository tree at this head contains `supabase/sql/` and `supabase/tests/`, but no `supabase/config.toml`, `supabase/config.jsonc`, or `supabase/migrations/`. The connected Supabase account currently exposes no development branches. These facts mean there is not yet a verified non-production database target for authenticated UI acceptance or migration rehearsal.
- No database writes, DDL, migration, project/branch creation, merge, or deployment were performed. Do not treat the five remote migration records as a complete schema baseline: the live schema contains existing application tables beyond those migration names, so baseline reconciliation must account for the full existing schema and migration history rather than converting legacy SQL scripts blindly.
- Next safe gate: establish a separately verified non-production Supabase target (including its free-tier/cost implications and access), then validate the CLI version/configuration and reconcile the existing remote schema before generating any tracked migration. Production remains unchanged; PR #118 stays open and unmerged.


## Documentation-head CI and staging-cost gate — 2026-12-28

- GitHub Actions run [#52357539876](https://github.com/beteh2121-prog/hageez/actions/runs/52357539876) completed successfully against exact branch head `27c54fd6d2e48d5888a960bfd03c227e9abf5b62`. All five jobs passed: PostgreSQL RLS tests, lint, TypeScript, unit tests, application/Cloudflare build verification, and isolated B2 diagnostic Worker build (the workflow reports five jobs, with the build-verification job covering the application and Cloudflare build steps).
- PR #118 remains open and unmerged; GitHub reported it mergeable at this check. The successful CI run validates this documentation-updated head but does not replace authenticated UI acceptance.
- The connected Supabase organization is `Hageez Main` (`xltexhusafciutvfjnfd`); the production project `ppyvxclxdyyvtrmeklqq` is healthy in `us-east-1`. The account currently lists no development branches.
- A read-only-safe attempt to provision a dedicated development branch was stopped by Supabase's cost-confirmation gate. No branch or project was created. Creating the branch requires obtaining a quoted cost for the selected organization and the user's explicit agreement before confirmation. Do not assume this is free or proceed without that approval. No production database changes were made.
- Until a no-cost or explicitly approved non-production target is available, keep the authenticated workspace acceptance and migration rehearsal blocked. Do not substitute production for staging, do not create migrations from legacy SQL files by guesswork, and do not merge/deploy PR #118 solely on CI success.


## Latest exact-head CI and continued Phase 1A audit — 2026-12-28

- GitHub Actions run [#52359268365](https://github.com/beteh2121-prog/hageez/actions/runs/52359268365) completed successfully against exact PR head `891581b292ebf80ee044bd5eeafd8dc548646265`. All five jobs passed: lint/TypeScript, unit tests, Blog CMS RLS tests (including the integrated SEO research RLS/lifecycle suite), isolated B2 diagnostic Worker build, and application plus Cloudflare Worker build verification.
- PR #118 remains open and unmerged. This exact-head CI result closes the current automated CI gate only; it does not establish authenticated browser/UI acceptance against a database containing the new schema.
- Continued source review rechecked the additive three-table foundation SQL, anonymous/customer/editor/admin RLS tests, admin route protection, and the workspace's project/source/brief CRUD. The six content types remain blog article, merchandise, KDP book, eBook, digital download, and collection/category. Source links are stored with HTTP/HTTPS validation and are not fetched. The workspace uses the browser Supabase client; existing editors, publishing, catalog, storefront, and checkout flows remain outside the change scope. No new defect requiring an immediate patch was confirmed in this review.
- Repository inspection still finds legacy SQL under `supabase/sql/` and isolated tests under `supabase/tests/`, but no Supabase CLI config (`config.toml` or `config.jsonc`) and no `supabase/migrations/` directory. The five remote migration records must not be mistaken for a complete schema baseline; the existing live schema needs full reconciliation.
- Cost policy: do not create a paid Supabase branch, paid compute, or other cost-incurring resource. If authenticated acceptance or migration rehearsal requires another database, wait for the owner to provide a separate project and connection details; assess free-tier limits before using it. Do not use production as staging.
- No production SQL/DDL, data writes, migration, branch/project creation, merge, or deployment occurred. Keep PR #118 open until a non-production schema is available, authenticated UI acceptance is complete, the CLI baseline is reconciled and a tracked migration is reviewed, and the PR receives full review.


## PR #118 latest automated verification — 2026-12-28

- The focused no-selection loading-state correction is in commit [87e7b3b](https://github.com/beteh2121-prog/hageez/commit/87e7b3b165c7e401fd1b3fe8344f11a004249728). When no research project is selected, detail loading is explicitly reset to false.
- Exact-head CI run [#52362444602](https://github.com/beteh2121-prog/hageez/actions/runs/52362444602) passed all five jobs: PostgreSQL Blog CMS/SEO RLS tests, isolated B2 diagnostic Worker build, lint/TypeScript, unit tests, and application/Cloudflare build verification.
- This confirms automated checks only. Authenticated browser/UI acceptance on a non-production Supabase schema remains outstanding.
- PR #118 remains open and unmerged. No production database write/DDL, migration, merge, or deployment occurred. A free non-production database, CLI baseline/reconciliation, and reviewed migration preparation remain required before release consideration.
- The feature continues to use one research workspace across blog articles, merchandise, KDP books, eBooks, digital downloads, and collections/categories; existing editors and commerce/publishing workflows are not replaced.

## PR #118 exact-head CI verification — 2026-12-28

- GitHub Actions run [#52363529139](https://github.com/beteh2121-prog/hageez/actions/runs/52363529139) completed successfully against the documentation-updated PR head `a384b4596a1dafbb6dcf545b078f61369dfe6cf5`. All five jobs passed: lint/TypeScript, Blog CMS and SEO research PostgreSQL RLS tests, isolated B2 diagnostic Worker build, unit tests, and application plus Cloudflare Worker build verification.
- PR #118 remains open and unmerged. GitHub reports the PR as mergeable, but that does not satisfy the remaining release gates.
- Review-thread inspection found no outstanding inline review threads. This is not a substitute for a complete human/maintainer review.
- Authenticated admin UI acceptance against a non-production Supabase schema and proper CLI baseline/reconciliation plus reviewed migration preparation remain outstanding. The current conversation does not expose Supabase database tools, so no database inspection or writes were performed in this continuation.
- No production DDL, data writes, migration, merge, deployment, paid branch, or additional database project was created. Keep the existing storefront, checkout, catalog, book/download, and blog publishing systems protected.


## Follow-up UI state isolation fix — 2026-12-28

- Focused review found that when switching between research projects, the previous project's source references and brief could remain visible until the newly selected project's detail queries completed.
- Fixed in commit [`fda111d`](https://github.com/beteh2121-prog/hageez/commit/fda111dae144e4063c444975354190edea567515): clear the detail state immediately when a project selection changes, before loading the selected project's sources and brief. The existing cancellation guard remains in place to prevent stale asynchronous responses from replacing the current selection.
- This is an isolated UI-state correction. It does not change the database schema, existing blog/product/book/download editors, storefront, checkout, publishing, or production data.
- Fresh CI against the updated branch head is required. Authenticated UI acceptance against the connected non-production Supabase project and reviewed CLI baseline/migration preparation remain outstanding. PR #118 remains open and unmerged; no migration or deployment occurred.

## Follow-up asynchronous workspace isolation fix — 2026-12-28

- Review identified a stale-response risk when source or brief operations complete after a user switches to another research project.
- Commit [`d9bf980`](https://github.com/beteh2121-prog/hageez/commit/d9bf98043b4b5d48d88daff467178fc52351d5e3) captures the request's project ID and prevents source/brief/project action completions from mutating the visible state of a different selected project. Existing cancellation protection for detail loading remains in place.
- Scope is limited to the new SEO research workspace. No schema, SQL, commerce, catalog, existing editor, or publishing flow changed.
- CI run [#52374788508](https://github.com/beteh2121-prog/hageez/actions/runs/52374788508) is still in progress and predates this commit. The new correction requires its own fresh CI verification.
- Authenticated UI acceptance on the non-production Supabase project and reviewed CLI baseline/migration preparation remain outstanding. PR #118 remains open and unmerged; production remains untouched.

## Fresh CI verification — 2026-12-28

- CI run [#52375161385](https://github.com/beteh2121-prog/hageez/actions/runs/52375161385) completed successfully against branch head `64bf952472a0ce03a2637cd10d7538010bd5b15d`.
- All five jobs passed: lint/TypeScript, Blog CMS RLS tests, isolated B2 diagnostic Worker build, unit tests, and application/Cloudflare build verification.
- This run includes the asynchronous workspace project-isolation correction in commit [`d9bf980`](https://github.com/beteh2121-prog/hageez/commit/d9bf98043b4b5d48d88daff467178fc52351d5e3).
- The result verifies this exact head. Any subsequent commits require their own CI verification. Authenticated UI acceptance against the non-production Supabase project and reviewed CLI baseline/migration preparation remain outstanding. PR #118 remains open and unmerged; no production migration, merge, or deployment occurred.

## Synchronous project-selection guard — 2026-12-28

- Review found that the async project-isolation ref was updated by an effect rather than in the selection event, leaving a short timing window for a late response from the previous project.
- Commit [`aaaf3e0`](https://github.com/beteh2121-prog/hageez/commit/aaaf3e0e594338ea3beb600c88a8ee22f40131d0) introduces one selection helper that synchronizes the ref and React state in the same event. All project-selection paths use it.
- Scope is limited to the Phase 1A workspace component. No SQL, schema, existing commerce/editorial flows, production database, or deployment changed.
- CI for this exact commit is required. Non-production authenticated UI acceptance and Supabase CLI baseline/reconciliation plus reviewed migration preparation remain open gates.

## Non-production test database readiness audit — 2026-12-28

- The user-designated isolated test project `gbtvtdiyxbhidjhegeih` (display name `HaGeez second`, organization `Hageez Testing`, region `eu-west-1`) is now accessible for read-only inspection. It is **not** the authoritative production HaGeez project; the production reference remains `ppyvxclxdyyvtrmeklqq`.
- Read-only inspection found no application base tables in the test project's `public` schema. The only recorded Supabase migrations are `20261223134338` (`add_hageez_keepalive_function`) and `20261223134345` (`restrict_hageez_keepalive_execute`). The project does not currently contain `public.profiles` or `public.is_blog_editor()`, both required by the Phase 1A research foundation and existing editorial authorization model.
- The repository does not contain a canonical `profiles` table baseline/migration. The legacy `profile_trigger.sql` assumes a pre-existing profiles table and is not a complete schema definition. Do not invent a profiles schema or apply the SEO foundation by itself.
- Supabase security advisor reports a warning for the pre-existing `public.rls_auto_enable()` SECURITY DEFINER event-trigger function being executable by `anon` and `authenticated`. Its definition and grants were inspected read-only. This is outside PR #118 scope and was not changed; review it separately before treating the test project as a trusted acceptance environment.
- No SQL writes, DDL, migration, seed data, user creation, or configuration changes were performed in this audit. The next prerequisite is to obtain/establish a verified, minimal non-production baseline compatible with the actual HaGeez `profiles` and role model before running authenticated UI acceptance.
- CI run [#52377727339](https://github.com/beteh2121-prog/hageez/actions/runs/52377727339) passed all five jobs against exact PR head `8a809ef15cf58eff2b92d6a382552933c73bec35`. PR #118 remains open and unmerged. No production migration, merge, or deployment occurred.


## Exact-head CI and profile-baseline investigation — 2026-12-28

- GitHub Actions run [#52379041272](https://github.com/beteh2121-prog/hageez/actions/runs/52379041272) completed successfully against exact PR head `8b46091329a9e8d94ae958cb193426fdb83eff6d`. All five jobs passed: lint/TypeScript, Blog CMS and SEO research PostgreSQL RLS tests, isolated B2 diagnostic Worker build, unit tests, and application plus Cloudflare Worker build verification.
- PR #118 remains open and unmerged. This CI result does not complete authenticated admin UI acceptance or Supabase baseline/migration preparation.
- Historical inspection of commit [`854a8a6`](https://github.com/beteh2121-prog/hageez/commit/854a8a6cee7fe47b2c5e6a5fe3caebacc6b8d9f5), which introduced the native blog CMS foundation, confirms that `supabase/tests/blog_cms_rls.sql` creates a minimal test-only `public.profiles` table containing `id` and `role`. This is a synthetic RLS fixture, not the canonical HaGeez production profile schema and must not be reused as a production baseline.
- The historical blog schema and `profile_trigger.sql` depend on an existing `public.profiles` table; neither supplies the complete original profile-table definition. Repository history and the current SQL tree still do not establish the canonical baseline.
- The test Supabase project remains without application base tables, `public.profiles`, or `public.is_blog_editor()`. The existing read-only audit also identified the unrelated pre-existing `rls_auto_enable()` security-advisor warning; it remains outside this PR and unchanged.
- No SQL writes, DDL, seed data, Auth user creation, production changes, migration, merge, or deployment were performed. Do not invent a profile schema or apply the Phase 1A SQL foundation alone.
- Next gate: locate an authoritative original schema artifact or establish a reviewed, minimal test-only baseline from verified application contracts, then run authenticated acceptance without touching production. Review the pre-existing test-project event-trigger warning separately before relying on that project for acceptance.


## Exact-head CI verification — 2026-12-28 (run #52381030708)

- GitHub Actions run [#52381030708](https://github.com/beteh2121-prog/hageez/actions/runs/52381030708) completed successfully against exact PR head `0d4f7e863e52810e98eccef4dd2f067129c67a85`.
- All five jobs passed: isolated B2 diagnostic Worker build, Blog CMS and SEO research PostgreSQL RLS tests, lint/TypeScript, unit tests, and application plus Cloudflare Worker build verification.
- This verifies automated CI for the exact documentation-updated head. It does not constitute authenticated admin UI acceptance, canonical database-baseline verification, production migration approval, or release approval.
- PR [#118](https://github.com/beteh2121-prog/hageez/pull/118) remains open and unmerged. The outstanding gates remain authenticated acceptance against a properly prepared non-production schema, verified Supabase CLI baseline/history reconciliation and reviewed migration preparation, and final PR review.
- No Supabase SQL writes, DDL, seed data, Auth-user creation, production changes, migration, merge, or deployment were performed. Existing blog/editorial, merchandise, books, downloads, catalog, storefront, checkout, and publishing flows remain protected and outside this Phase 1A change.


## Latest verification update — 2026-12-29

- The audit-field integrity hardening is present in the Phase 1A SQL foundation: a database trigger assigns authenticated creator/updater identities and timestamps on insert, preserves `created_by` and `created_at` on update, and updates the modification audit fields. Direct EXECUTE on the trigger function is revoked from PUBLIC, anon, and authenticated roles; it is invoked by table triggers.
- The dedicated RLS test now checks customer UPDATE and DELETE denial across the research tables and verifies editor audit-field forgery is neutralized by the trigger. The editor visibility assertion was corrected to check the specific project created by the test rather than assuming the entire fixture contains exactly one project.
- Exact-head GitHub Actions run [#52470847772](https://github.com/beteh2121-prog/hageez/actions/runs/52470847772), against commit [`2bf2ec6`](https://github.com/beteh2121-prog/hageez/commit/2bf2ec6fcf446a3ec734a320ce9419f4c281b8ac), completed successfully: all five checks passed (Blog CMS/SEO research PostgreSQL RLS tests, lint/TypeScript, unit tests, application build verification, and isolated B2 diagnostic Worker build).
- This is automated source/build/test verification only. It does not establish authenticated browser acceptance against a correctly prepared non-production HaGeez schema, nor does it establish a reviewed Supabase CLI baseline or production migration.
- Remaining Phase 1A gates: (1) verify a safe, no-cost non-production schema baseline compatible with the real HaGeez profile and authorization model; (2) perform authenticated admin/editor UI acceptance including project/source/brief lifecycle and customer denial; (3) reconcile the full remote schema and existing migration history through a reviewed CLI baseline; (4) complete full PR review and obtain explicit authorization before any production migration, merge, or deployment.
- PR #118 remains open and unmerged. No production SQL/DDL, data write, migration, merge, deployment, or paid database resource was performed as part of this verification.

## Verified profile and editorial-authorization contract — 2026-12-29

A read-only inspection of the authoritative HaGeez Supabase project `ppyvxclxdyyvtrmeklqq` recovered the live contract needed to design a separate test-only baseline. This was metadata/function-definition inspection only; no rows, schema, grants, policies, or settings were changed.

- `public.profiles` columns: `id uuid NOT NULL` (primary key and FK to `auth.users(id)` with `ON DELETE CASCADE`), nullable `full_name text`, `avatar_url text`, and `email text`; `role text NOT NULL DEFAULT 'customer'` with allowed values `customer`, `admin`, and `editor`; nullable `created_at timestamptz DEFAULT now()` and `updated_at timestamptz DEFAULT now()`.
- A unique constraint/index exists on `email`; the role check constraint matches the three application roles.
- The live `public.is_blog_editor()` helper is SQL, STABLE, SECURITY DEFINER, owned by `postgres`, and checks the authenticated profile ID against roles `admin` or `editor`. Its current definition uses `search_path = pg_catalog, public`; execution is granted to `authenticated` and `service_role`, not `anon` or PUBLIC.
- The live profiles table has RLS enabled and policies named `Users read own profile` and `Users update own profile`. The update policy's current predicate is row-identity based; it does not independently constrain which profile columns a user may change. This is an existing profile-role privilege-hardening concern, not part of the SEO workspace PR. Do not reproduce this broad profile-update capability in a new test fixture or use this feature PR to silently alter production profile permissions.
- The live table's ordinary role grants include table-level INSERT/SELECT/UPDATE/DELETE for `anon` and `authenticated`; row-level policies remain the effective access boundary. Column-level privilege hardening should be handled as a separate reviewed security task.

This establishes an evidence-backed **test-only** profile/role contract; it does not make the isolated Supabase project accessible or authorize creating/updating any database. The previously designated test project lookup returned a permissions error in this continuation. Before hosted authenticated UI acceptance, restore read access to that non-production project and verify its identity. Build its fixture from the verified columns, role constraint, auth-user relationship, and a deliberately safe test-only authorization policy; do not copy the production profile UPDATE policy or any production data. Keep the production database read-only.

No migration, DDL, data write, grant/policy change, test-project creation, merge, or deployment was performed.
