# HaGeez Unified SEO & AI-Search Content Assistant — Implementation Roadmap

**Status:** Phase 0 audit and Phase 1 architecture audit complete; Phase 1A implementation in progress on a dedicated branch  
**Repository:** https://github.com/beteh2121-prog/hageez  
**Product reference:** [SEO & AI-Search Product Blueprint](seo-ai-search-blogging-assistant-blueprint.md)  
**Inspiration/reference:** [Surfer SEO YouTube channel](https://youtube.com/@surferseo)

## 1. Product objective

Build a professional content-research and optimization assistant inside HaGeez. It should help an editor move from a target topic and keyword through intent research, evidence gathering, outline creation, drafting, optimization, review, publication, and post-publication improvement.

The product should support two distinct goals:

1. **Traditional search readiness:** relevance to search intent, useful topic coverage, clear structure, technical metadata, and sound internal linking.
2. **AI-search usefulness and citation readiness:** clear answers, well-supported facts, attributable sources, precise entities, and extractable structure.

No system can guarantee Google rankings or citations in ChatGPT, Gemini, Perplexity, or other AI answer systems. The UI must describe scores as diagnostics and recommendations, not ranking or citation guarantees.

## 2. Non-negotiable product principles

- Integrate with the existing HaGeez Blog CMS/editor; do not build a parallel publishing system.
- Preserve draft, preview, and published rendering parity, including images, video, tables, links, embeds, and responsive behavior.
- Preserve user-authored content. AI changes must be previewable as diffs and explicitly accepted.
- Cite sources for factual research. Store source URL, title, retrieval time, and relevant evidence snippets where permitted.
- Distinguish observed facts from estimates, model-generated suggestions, and editorial judgments.
- Never fabricate search volume, keyword difficulty, competitor data, plagiarism results, citations, or AI-search presence.
- Make external providers optional and replaceable; design graceful empty/error states.
- Prefer free/open-source components and free tiers, but verify actual current limits and terms before integration.
- Apply authentication, ownership checks, Supabase RLS, rate limits, and safe background-job handling.

## 3. Professional end-to-end workflow

### Stage 0 — Project and content context

The editor chooses or creates an SEO project and supplies a topic/primary keyword, target locale, language, device, audience, and content type. Reuse existing HaGeez site and brand information where available; do not ask users to re-enter information already stored and verified.

**Output:** a saved research job with explicit parameters and status.

### Stage 1 — Search-intent validation

Inspect available search results for the target query and classify likely intent (informational, navigational, commercial investigation, transactional, or mixed). Identify dominant result formats and warn when the requested content format conflicts with observed intent.

**Output:** intent summary, evidence links, confidence, and recommended content format. If live SERP data is unavailable, clearly label the result as unavailable or heuristic.

### Stage 2 — Keyword and topic research

Collect primary, secondary, related, and question-style queries. Where a provider supplies metrics, show provider, locale, retrieval date, and metric definition. Where metrics are unavailable, show qualitative relevance rather than inventing numeric values.

**Output:** keyword cluster, intent mapping, and selected primary/secondary terms.

### Stage 3 — Competitor and content-gap analysis

Analyze a bounded set of relevant, accessible competing pages. Extract title and heading structures, topic coverage, formats, and publicly visible evidence. Avoid copying competitor wording. Identify common coverage (table stakes) and useful gaps, including relevant audience questions and practical examples.

**Output:** competitor comparison, source list, coverage map, and differentiated content opportunities.

### Stage 4 — Evidence and AI-search research

Gather verifiable facts, definitions, examples, and source URLs from accessible sources. AI-model responses may help discover candidate questions or citations, but are not themselves proof that a claim is true. Verify claims against original sources wherever possible.

**Output:** a fact ledger with claim, source, publication/retrieval date, evidence excerpt, verification status, and editorial notes.

### Stage 5 — Outline and brief

Generate an outline aligned with search intent and user needs. Combine essential topic coverage with unique value: original explanation, first-hand expertise, practical examples, useful tables, and unanswered questions. Let the editor add, remove, reorder, and approve headings.

**Output:** editable content brief and H1/H2/H3 outline.

### Stage 6 — Drafting in the existing editor

Draft or assist section-by-section in the existing HaGeez editor. Support brand voice and user instructions. Use clear answer-first paragraphs where appropriate, descriptive headings, accessible language, and mobile-friendly structure. Keep AI output editable and clearly identified.

**Output:** an ordinary HaGeez draft, using existing content models and renderer.

### Stage 7 — Dual optimization diagnostics

Provide separate diagnostic tracks rather than one opaque score:

- **SEO diagnostics:** intent alignment, topical/entity coverage, title and heading structure, keyword placement, readability, useful links, and technical metadata.
- **AI-search readiness diagnostics:** direct answers, clear definitions, factual specificity, evidence and citations, source quality, entity clarity, and extractable structure.

If an aggregate score is shown, expose its formula, inputs, version, and limitations. Avoid arbitrary competitor-derived keyword-frequency targets and keyword stuffing. Semantic similarity can suggest that a topic is covered, but cannot prove a statement is accurate.

**Output:** actionable recommendations, severity, rationale, and source/evidence links.

### Stage 8 — Safe optimization and editorial review

AI may propose localized edits, but must return a reviewable diff. The editor accepts or rejects each change. Run checks for broken links, missing metadata, media preservation, accessibility basics, duplicate/unsupported claims, and formatting/rendering parity. Do not claim plagiarism detection unless a real, appropriately licensed checker is integrated.

**Output:** editor-approved article and a pre-publish checklist.

### Stage 9 — Publish and monitor

Use the existing HaGeez publishing flow. Do not create a second publisher. If Google Search Console integration is later approved, use its authorized data to report impressions, clicks, queries, and average position with dates and property scope. Schedule refresh recommendations only when there is evidence of material change.

**Output:** published URL, saved optimization snapshot, and measurable follow-up tasks.

## 4. Proposed technical architecture — validate before implementation

The existing repository and current CMS must be audited before finalizing this design.

- **UI:** Next.js App Router and existing HaGeez UI patterns.
- **Data:** current Supabase/Postgres project, existing auth and RLS conventions.
- **Jobs:** durable asynchronous jobs for SERP retrieval, crawling, extraction, analysis, and generation. Select a provider only after checking free-tier limits and deployment compatibility.
- **Research adapters:** provider interfaces for SERP data, page extraction, optional AI model research, and optional Search Console data. Keep vendor-specific code behind adapters.
- **Content editing:** existing HaGeez editor and content schema; no parallel editor or publishing store.
- **Scoring:** deterministic, versioned diagnostic rules with transparent evidence. LLM suggestions must not silently alter score inputs.
- **Observability:** job status, retries, rate limits, provider errors, cost/usage estimates, and audit logs without storing secrets.

### Candidate data domains

These are conceptual entities, not approved SQL or migrations. Reuse existing tables when suitable and only create new tables after schema/RLS audit.

- SEO projects and project membership
- Research jobs and job events
- Keyword clusters and keyword observations
- SERP snapshots and competitor pages
- Content briefs and outline versions
- Sources and evidence/fact records
- Optimization reports and versioned score details
- Internal-link recommendations
- Editorial review and accepted AI edit history
- Search performance observations and refresh tasks

Every tenant-owned record must have clear ownership and RLS policies. Avoid storing unnecessary full competitor page copies; respect robots directives, provider terms, copyright, privacy, and retention requirements.

## 5. Free-first provider selection

Do not hard-code a provider before research. Evaluate candidates against:

- Free-tier availability and actual request/credit limits
- API access requirements and whether a payment method is required
- Search engine/locale coverage and freshness
- Terms for crawling, caching, derived data, and display
- Latency, reliability, and rate limits
- Privacy, retention, and model-training policies
- Cloudflare Workers compatibility and execution limits
- Cost at realistic monthly usage

The initial MVP should remain useful without paid search metrics. Manual keyword entry, first-party site content, editor-supplied sources, and deterministic diagnostics can provide a useful baseline. Label missing external data honestly.

## 6. Phased delivery and acceptance criteria

### Phase 0 — Read-only architecture audit

Inspect the current blog editor, content schema, SEO metadata, rendering pipeline, preview/published routes, Supabase migrations/RLS, storage, Cloudflare Worker constraints, GitHub workflows, tests, and current production behavior.

**Acceptance:** architecture map and gap analysis backed by file paths and current repository evidence; no production code or schema changes.

### Phase 1 — Safe foundation and MVP research

Add only the minimal project/job persistence and user interface needed after schema review. Implement manual keyword/topic input, intent notes, source capture, and a basic content brief. Use a provider adapter boundary and reliable job states.

**Acceptance:** authenticated ownership, RLS tests, input validation, retry/error handling, source provenance, and no changes to existing blog publishing behavior.

### Phase 2 — SERP and competitor intelligence

Add a selected SERP provider only after a documented free-tier/terms review. Capture snapshots and heading structures with source URLs and timestamps.

**Acceptance:** reproducible analysis records, bounded crawling, rate limiting, graceful provider failures, and tests for parsing malformed pages.

### Phase 3 — Evidence ledger and outline assistant

Generate evidence-backed topic maps and editable outlines. Preserve citations and flag unsupported facts.

**Acceptance:** each factual recommendation has traceable evidence or is explicitly labelled unverified; outline edits are versioned.

### Phase 4 — Existing-editor writing assistance

Integrate drafting and section-level assistance into the current editor. Do not replace the editor or change its stored content format without a separate migration plan.

**Acceptance:** editor regression tests; draft/preview/published parity; media/link/table preservation; user approval required for AI changes.

### Phase 5 — Transparent optimization diagnostics

Implement separate SEO and AI-search readiness diagnostics with versioned formulas and evidence. Start with deterministic checks; add model-assisted suggestions only where they provide measurable value.

**Acceptance:** score explanations, test fixtures, no fabricated metrics, no keyword stuffing incentives, and a clear distinction between semantic coverage and factual verification.

### Phase 6 — Internal linking, review, and publishing workflow

Suggest links using the existing published content index. Provide exact target URLs and anchor suggestions. Use existing publish actions.

**Acceptance:** no broken or unauthorized links; no silent content mutations; published route remains healthy.

### Phase 7 — Performance and refresh loop

Only after authorization and integration review, connect Search Console and track observed performance. Schedule refresh suggestions based on real data.

**Acceptance:** property-level access controls, timestamped metrics, clear data source, and no ranking/citation guarantees.

## 7. Quality gates for every phase

- Read the current project master and relevant files before work.
- Keep changes small and reviewable in a dedicated PR.
- Run relevant lint, TypeScript, unit, integration, RLS, and production-build checks.
- Test security boundaries and ownership access.
- Test existing blog draft, preview, and published output, including responsive media.
- Check Cloudflare build/deploy workflow and verify live behavior for changed routes.
- Update project documentation with actual status, evidence, and limitations.
- Do not merge or deploy a phase based only on a successful local build.

## 8. Implementation order and current phase status

The read-only Phase 0 audit is complete. The first technical SEO release was implemented in PR #88 and merged/deployed on 2026-12-28.

**Phase 1A — shared technical SEO foundation: complete.** Shared production metadata base, canonical URL conventions, URL/image validation, sitemap and robots routes, metadata helpers, and unit coverage are deployed.

**Phase 1B — product SEO: complete (technical layer).** Fourthwall merchandise, KDP books, digital downloads/eBooks, and public collection/category pages now have route-specific metadata, canonical behavior, social previews, and appropriate structured data. Existing product SEO fields and forms were reused; no database migration was needed.

**Phase 1C — blog SEO: complete (technical layer).** Public articles now use article-specific metadata and canonical URLs, BlogPosting structured data, independent canonical/social-image editor controls, and a live search preview. Published-only sitemap behavior and diagnostic-route isolation are preserved.

**Phase 1D — SEO quality dashboard: implemented and deployed.** PR #90 adds the authenticated read-only `/admin/seo` dashboard with missing/duplicate/overlong metadata checks, social-image availability checks, short-source-description warnings, and locally generated draft suggestions. It covers active merchandise, public downloads, published KDP books, and published blog articles. Suggestions are copied for editor review; no metadata is saved or published automatically. The underlying editorial completion work remains: custom SEO fields are still empty on all 13 merchandise, 2 downloads, and 2 KDP book records. Of 2 published blog posts, one has SEO title/description, both have social images, and neither has a canonical override.

**Phase 1D implementation PR #90:** https://github.com/beteh2121-prog/hageez/pull/90 — merged at `2b8d72c13fd4f9b98026292bfc4e5c573e3c4603`. Final PR CI passed all five jobs, including 146 unit tests across 24 files. Cloudflare deployment run #158 succeeded; the published blog route and all existing diagnostic modes returned HTTP 200. The admin dashboard is deployed at `/admin/seo`. Its route compiled and deployed, but authenticated visual acceptance is not independently verified because no authenticated browser session was available. Main-branch post-merge CI run #569 was still completing its unit-test job at the time of this update.

**Later research-assistant foundation:** authenticated topic/keyword research, editor-provided sources, and traceable content briefs remain a separate phase. Keep the core SEO system independent of paid SERP or AI APIs.

### Verification evidence

- Implementation PR #88: https://github.com/beteh2121-prog/hageez/pull/88
- Merge commit: ce73a448ac518ab91fdeb3ec503ecac4cec7f48a
- Final PR CI: all five jobs passed, including 140 unit tests across 23 files.
- Cloudflare deployment run #156 succeeded; the published blog route and its static/plain/article/sidebar diagnostics returned HTTP 200.
- Direct external retrieval of Worker sitemap.xml and robots.txt was unavailable during that verification. Add explicit deployment smoke checks for those endpoints before claiming their live HTTP behavior independently verified.
- No production database migration or content update was made.

## 10. Expanded scope — professional product SEO and blog SEO

The SEO foundation covers both editorial content and the complete HaGeez product catalog. These are distinct content types and must use their own metadata and structured-data rules while sharing technical infrastructure.

### Product SEO scope

Cover every product family:
- Fourthwall merchandise (merch)
- Digital downloads and eBooks (downloads, including ebook-kind records)
- Amazon KDP books (kdp_books)
- Public collection/category pages (/shop, /ebooks, /downloads, /books, and dynamic category pages)

The current type definitions already include SEO fields for merchandise, downloads, and KDP books: SEO title, description, keywords, Open Graph image, and focus keyword. Merchandise and downloads also include Google product category. Existing helpers include buildMerchSeo, buildDownloadSeo, and buildBookSeo; structured-data helpers include Product, DigitalDocument, and Book schemas. Individual book and download routes already call their metadata/schema helpers. This is an extension and quality-hardening task, not a greenfield SEO system.

The follow-up audit identified the currency-aware merchandise detail route and PR #88 now applies stable default-currency canonical URLs, complete social metadata, and accurate Product structured data. The audit evidence and route details are recorded in [the product SEO architecture audit](product-seo-architecture-audit.md).

### Blog SEO scope

Implemented in PR #88 using the existing native blog_posts SEO columns and editor: article-specific public metadata, canonical handling, independent social image controls, BlogPosting structured data, and published-only sitemap behavior. Drafts remain excluded from public metadata and sitemap output.

### Professional SEO requirements

1. **Metadata quality:** meaningful unique title and description per indexable page; safe fallbacks; absolute canonical URLs; Open Graph and Twitter metadata; correct locale/site identity; no accidental empty or localhost URLs.
2. **Indexation controls:** explicit indexability rules for published products/articles, drafts, archived/unavailable records, and duplicate/filter variants. Avoid indexing thin, empty, or private pages.
3. **Structured data:** schema that accurately matches visible page content and real commerce data. Use Product/Offer for merchandise where applicable, Book for KDP titles, DigitalDocument for digital resources, and Article/BlogPosting for blog posts. Add BreadcrumbList/Organization/WebSite only where the rendered page supports it. Never invent reviews, ratings, stock, prices, authors, dates, or other attributes.
4. **Images and sharing:** use valid crawlable absolute image URLs, descriptive image alt text, appropriate social image fallbacks, and robust handling of missing media.
5. **Catalog/category SEO:** unique title/description and canonical behavior for each collection and category page; prevent client-side search/filter states from creating duplicate indexable URLs.
6. **Internal discovery:** useful links among related products, categories, books, downloads, and relevant blog articles without forced keyword anchors.
7. **Admin quality:** make existing SEO fields usable and understandable in the relevant product and blog editors; provide live search/social previews, sensible length guidance, validation, and clear fallback explanations. Keep focus keywords as editorial guidance, not a ranking promise.
8. **Performance and crawlability:** preserve server-rendered metadata, stable URLs, cache correctness, image delivery, and Cloudflare Workers compatibility.
9. **Measurement:** prepare for optional Google Search Console and Merchant Center integrations only after reviewing free access, account permissions, data terms, and privacy. Do not require paid SEO APIs for the core release.

### Delivery order

- **Phase 1A — shared technical foundation:** site metadata/base URL validation, canonical/robots conventions, reusable metadata helpers, sitemap/robots, structured-data validation utilities, and tests.
- **Phase 1B — product SEO:** audit and complete merchandise detail route; harden book/download metadata and schemas; improve collection/category metadata; verify product editor controls and image/price/availability correctness.
- **Phase 1C — blog SEO:** article-specific metadata, canonical and social image controls, Article schema, published sitemap entries, and editor search/social preview.
- **Phase 1D — SEO quality dashboard:** the first read-only diagnostic release is implemented in PR #90. Current checks cover missing custom titles/descriptions, duplicate and overlong metadata, missing social images, and short source descriptions. Future iterations may add alt-text, canonical/indexability, schema, and internal-link checks. The dashboard has no ranking score and makes no ranking predictions.
- **Later research assistant:** keyword/intent research, source-backed briefs, AI-search readiness and editorial assistance remain separate from the technical SEO foundation.

### Acceptance gates

- Tests cover every product family and blog article metadata, fallbacks, canonical URL, robots behavior, social image selection, and schema output.
- Structured data is validated against rendered page facts; no fabricated price, stock, review or rating data.
- Sitemap includes only intended public, canonical, indexable URLs.
- Draft, preview, published, archived and unavailable states are tested.
- Existing checkout, affiliate links, product images, blog rendering, and preview/published parity remain unchanged.
- Lint, TypeScript, unit tests, RLS tests where applicable, production build, Cloudflare Worker build, CI, and post-deployment route checks pass.
- No production database migration or external integration is added unless the audit proves it is required and the change is reviewed.



## 9. Phase 1 architecture audit — 2026-12-28

The read-only architecture audit is recorded in [Phase 1 Architecture Audit](seo-ai-search-phase-1-architecture-audit.md). It confirms that HaGeez already has a native Portable Text-compatible Blog CMS, a custom content editor, an authenticated admin shell, a deployed SEO health dashboard, and an RLS-protected blog schema. The unified assistant must support blog articles, physical merchandise, KDP books, eBooks, digital downloads, and public collections/categories, extending the existing product/blog SEO foundation rather than replacing or duplicating it.

The live authoritative Supabase project `ppyvxclxdyyvtrmeklqq` was read-only inspected and is ACTIVE_HEALTHY on PostgreSQL 17.6. All inspected blog tables have RLS enabled. The current Supabase advisor baseline includes two pre-existing critical SECURITY DEFINER view findings (`affiliate_stats` and `featured_content`) and additional warnings; these are explicitly out of scope for the research feature and require a separate security-hardening review.

**Phase 1A decision:** implement a manual-first, content-type-neutral research workspace for the whole HaGeez catalog. Each project identifies a content type and may reference an existing content/product/category record; briefs and optimization rules are content-type-specific, while research, sources, evidence, and reporting are shared. Store research records separately from existing blog and commerce records; do not fetch arbitrary URLs, call paid APIs, alter existing editors, or publish automatically. Do not create an asynchronous job queue until provider-backed work requires it. Add only additive tables with explicit RLS and isolated tests after the schema and policies are reviewed.

No application code, database schema, production data, secrets, or deployment settings were changed during this audit. Phase 1A implementation remains pending.


## 11. Whole-catalog assistant scope — 2026-12-28

The research and optimization assistant is a unified HaGeez capability, **not a blog-only tool**. It must support blog articles, Fourthwall physical merchandise, KDP books, eBooks, digital downloads, and public collections/category pages.

Use one content-type-neutral research workspace with content-specific brief templates, SEO checks, structured-data validation, internal-link suggestions, and AI-search readiness diagnostics. Shared capabilities include topic/keyword context, search-intent analysis, source provenance, evidence notes, recommendations, editorial review, and reporting.

Projects should optionally reference existing HaGeez content/product records without copying or replacing those records. Existing blog, merchandise, book, and download editors and publishing/commerce flows remain the systems of record. A brief-to-editor handoff must be an explicit user action.

The technical SEO foundation and /admin/seo dashboard already cover product and blog page families. The assistant should build on those capabilities, not recreate them. Phase 1A's manual-first project/source/brief foundation must therefore include a content-type field and support the full catalog from its initial schema, even if provider-backed research and AI assistance are deferred.

Do not fabricate metrics or catalog facts. Product schema recommendations must be grounded in actual product data. Do not fetch arbitrary URLs or automatically mutate/publish content in the MVP. Regression tests must cover blog, merchandise, books, downloads, collection pages, storefront, and checkout.


## 12. Phase 1A implementation started — 2026-12-28

Implementation branch: [`feat/unified-seo-research-workspace-phase-1a`](https://github.com/beteh2121-prog/hageez/tree/feat/unified-seo-research-workspace-phase-1a).

The current slice introduces the three-table manual research foundation (`seo_research_projects`, `seo_research_sources`, and `seo_content_briefs`), explicit editor/admin RLS policies using the inspected existing `public.is_blog_editor()` helper, and isolated PostgreSQL role tests. The admin workspace route is `/admin/seo-research` and supports whole-catalog project creation/listing, manual source references, and editable content briefs.

This is **in progress, not production-ready**. CI has now passed on the corrected branch (run #52338879926); UI/runtime acceptance and migration review remain outstanding. The SQL has not been applied to production, and no deployment has occurred. The SQL currently lives under `supabase/sql/` for isolated test execution; before production use it must be converted to a tracked Supabase migration using the CLI migration workflow and reviewed separately. Existing content editors, product records, publishing, and checkout remain unchanged.

- CI feedback: run #52338879926 passed all five jobs: lint/TypeScript, unit tests, Blog CMS + SEO research PostgreSQL RLS tests, application build, and Cloudflare Worker build. The previous RLS syntax defect was repaired and the corrected SQL passed. PR #118 remains open pending code review and UI/runtime acceptance; no production migration or deployment has occurred.


## 13. Corrected SQL CI verification — 2026-12-28

PR #118 CI run [#52338879926](https://github.com/beteh2121-prog/hageez/actions/runs/52338879926) completed successfully. All five jobs passed, including the integrated PostgreSQL RLS test suite. The SQL foundation remains an isolated test input under `supabase/sql/`, not a production migration. Next gates are code review, completing project/source management UX acceptance, preparing a proper Supabase CLI migration, and controlled production verification only after explicit approval.


## 14. Project and source lifecycle controls — 2026-12-28

The /admin/seo-research workspace now includes:
- Project edit for title, topic, and primary keyword.
- Project deletion with explicit confirmation that related source references and the brief will also be deleted.
- Source edit for URL, title, publisher, and editor-entered evidence notes.
- Individual source deletion with confirmation.
- HTTP/HTTPS-only source URL validation and the same normalized URL convention used during source creation.

The schema confirms ON DELETE CASCADE for source references and content briefs. The RLS suite tests editor source update/delete and project deletion cascade behavior. The earlier lifecycle-test discrepancy was corrected in commit `b922e7e`. Fresh CI run [#52345990184](https://github.com/beteh2121-prog/hageez/actions/runs/52345990184) validates the corrected assertions and completed successfully across all five jobs: RLS/lifecycle tests, isolated Worker build, lint/TypeScript, unit tests, and application/Cloudflare build verification.

No production migration or deployment has occurred. Remaining gates: authenticated UI/runtime acceptance against a non-production schema, Supabase CLI baseline/migration preparation, and complete PR review.


## 15. Lifecycle test coverage correction — 2026-12-28

A deeper review found that the prior lifecycle-test commit did not actually add the lifecycle assertions described by its commit message and earlier documentation. The SQL test file has now been corrected in [commit `b922e7e`](https://github.com/beteh2121-prog/hageez/commit/b922e7e94a957520d09f46b1639d80c901dc3d8a). It explicitly tests editor source update/delete and project deletion cascading to source and brief records. The earlier CI run #52342049953 predates this correction and is not evidence that these new assertions pass. Fresh CI against the corrected head is required. PR #118 remains open; no production migration or deployment has occurred.


## 15. Corrected lifecycle-test verification — 2026-12-28

Fresh CI run [#52343080375](https://github.com/beteh2121-prog/hageez/actions/runs/52343080375) completed successfully across all five jobs against the corrected test file. The PostgreSQL RLS/lifecycle suite, isolated B2 Worker build, lint/TypeScript, unit tests, and application plus Cloudflare Worker build all passed. The application build and Cloudflare Worker build both completed successfully. This closes the automated CI gate for the current branch head, including source update/delete and project cascade assertions. Authenticated UI/runtime acceptance and Supabase CLI baseline/migration preparation remain outstanding. No production migration, merge, or deployment has occurred.


## 16. Live Supabase migration readiness — read-only verification — 2026-12-28

Read-only inspection of the linked Supabase project confirmed its database is healthy and has five recorded migrations, with the latest `20261226133118` (`blog_featured_image_metadata`). The current `public.is_blog_editor()` helper exists. The new `seo_research_projects`, `seo_research_sources`, and `seo_content_briefs` tables are absent from the live schema, confirming no production migration has been applied. No DDL or data writes were performed. The next safe step is to establish the repository's Supabase CLI config and baseline against the existing migration history, then create/review a tracked migration and validate it in a non-production environment. Authenticated UI acceptance remains outstanding. Existing unrelated Supabase security-linter findings were not changed in this PR.


## 17. Latest CI verification — 2026-12-28

Fresh CI run [#52347631113](https://github.com/beteh2121-prog/hageez/actions/runs/52347631113) completed successfully on the documentation-updated branch commit. All five jobs passed: isolated B2 Worker build, PostgreSQL RLS/lifecycle tests, lint/TypeScript, unit tests, and application plus Cloudflare Worker build verification. This supersedes earlier pending-CI wording; the corrected source update/delete and project-cascade RLS assertions passed. PR #118 remains open and unmerged. Authenticated admin UI acceptance against a non-production schema and reviewed Supabase CLI baseline/migration preparation remain outstanding. No production migration, DDL, or deployment has occurred.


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


## Latest exact-head verification — 2026-12-28

- Commit [87e7b3b](https://github.com/beteh2121-prog/hageez/commit/87e7b3b165c7e401fd1b3fe8344f11a004249728) contains the narrow fix that clears stale detail-loading state when the selected research project becomes empty.
- CI run [#52362444602](https://github.com/beteh2121-prog/hageez/actions/runs/52362444602) passed all five jobs against that exact SHA: RLS tests, isolated B2 diagnostic Worker build, lint/TypeScript, unit tests, and application/Cloudflare build verification.
- Automated CI is green; authenticated admin UI acceptance remains blocked pending a separately created non-production Supabase Free project. No paid branch/compute resource is authorized.
- PR #118 remains open and unmerged. No production SQL/DDL, migration, merge, or deployment occurred. Next gates: non-production authenticated UI acceptance; Supabase CLI setup and full remote baseline/history reconciliation; review and preparation of a tracked migration; final PR review and separately authorized release.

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

- Commit [`d9bf980`](https://github.com/beteh2121-prog/hageez/commit/d9bf98043b4b5d48d88daff467178fc52351d5e3) prevents late source and brief operations from updating the visible detail state after the selected research project changes. It also keeps project edit/delete completion from closing another project's edit UI.
- The change is limited to `SeoResearchWorkspace` and preserves existing cancellation behavior for project-detail loading.
- CI run [#52374788508](https://github.com/beteh2121-prog/hageez/actions/runs/52374788508) predates `d9bf980` and is not verification of this correction. A new exact-head CI run must complete before this change is marked verified.
- Remaining gates are unchanged: authenticated non-production UI acceptance, Supabase CLI setup and full schema/history reconciliation, reviewed tracked migration preparation, and final PR review. No production migration, merge, or deployment is authorized.

## Fresh CI verification — 2026-12-28

- CI run [#52375161385](https://github.com/beteh2121-prog/hageez/actions/runs/52375161385) completed successfully against branch head `64bf952472a0ce03a2637cd10d7538010bd5b15d`.
- All five jobs passed: lint/TypeScript, Blog CMS RLS tests, isolated B2 diagnostic Worker build, unit tests, and application/Cloudflare build verification.
- This run includes the asynchronous workspace project-isolation correction in commit [`d9bf980`](https://github.com/beteh2121-prog/hageez/commit/d9bf98043b4b5d48d88daff467178fc52351d5e3).
- The result verifies this exact head. Any subsequent commits require their own CI verification. Authenticated UI acceptance against the non-production Supabase project and reviewed CLI baseline/migration preparation remain outstanding. PR #118 remains open and unmerged; no production migration, merge, or deployment occurred.

## Project-selection race hardening — 2026-12-28

- The async response guard now receives project-selection changes synchronously instead of waiting for a React effect. This closes the small window in which a previous project's in-flight response could pass a stale selection check.
- Implemented in [`aaaf3e0`](https://github.com/beteh2121-prog/hageez/commit/aaaf3e0e594338ea3beb600c88a8ee22f40131d0). The helper is used for manual switching, automatic initial selection, project creation, and selection clearing after deletion.
- No schema or migration changes were made. Existing blog, product, book, download, publishing, storefront, and checkout workflows remain untouched.
- Next gates: exact-head CI, authenticated non-production UI acceptance, safe Supabase CLI baseline/reconciliation, reviewed migration preparation, and final PR review. No merge or deployment is authorized.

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
