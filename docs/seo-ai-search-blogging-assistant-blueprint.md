# HaGeez Unified SEO & AI-Search Content Assistant — Product Blueprint

> **Document type:** Product and technical blueprint  
> **Status:** Proposal/reference specification — this document does not mean the features are already implemented.  
> **Goal:** Build one end-to-end content intelligence and optimization workspace for the full HaGeez catalog—blog articles, physical merchandise, KDP books, eBooks, digital downloads, and public collections/categories. Shared research and evidence support content-type-specific briefs, SEO recommendations, and AI-search readiness. The blog workflow described below is one detailed content workflow, not the product's entire scope.

## Reference

- **Surfer SEO YouTube channel:** [https://youtube.com/@surferseo](https://youtube.com/@surferseo)
- The supplied reference URL includes a tracking parameter; the canonical channel link above is used here.

---

## 1. Core Philosophy & Video Breakdown

The workflow described in the supplied blueprint follows a repeatable six-stage pipeline (Steps 0–5):

1. **Step 0 — Search Intent Gut-Check (Pre-Tool Validation):** Before writing, inspect the live Google SERP to verify content format (How-to guide vs. Listicle vs. Product page). Never fight search intent.
2. **Setup Wizard & Deep Analysis:** Input target keyword, locale, and device. The backend simultaneously scrapes live Google SERPs and queries major AI models to extract structural benchmarks, entities, and citation facts.
3. **#1 Research & Create Outline:** Inspect competitor H1/H2/H3 structures, insert an AI-synthesized outline, and apply the **70/30 Rule** (70% table-stakes competitor coverage + 30% unique angles, community pain points, and real-world examples).
4. **#2 Write & Optimize:** Write section-by-section using a real-time dual scoring engine (**SEO Score** via NLP Entities + **AI Search Score** via Verifiable Facts), backed by a one-click **Auto-Optimize** agent.
5. **#3 Internal Linking:** Connect Google Search Console (GSC) / site index to insert **bidirectional** contextual links (3–5 outgoing links + 3–5 incoming links from existing pages).
6. **#4 Pre-Publish Review:** Run a 3-part quality gate: **Human Readability** (6th–8th grade target), **Plagiarism Check**, and **AI Readability Analysis** (formatting check for LLM extraction).
7. **#5 Publish or Export & Post-Publish Loop:** Generate meta tags with character counters, export via CMS/Markdown/HTML, generate social posts, and monitor GSC at 30/60/90 days for live SERP refreshes.

## 2. System Architecture & UI/UX Specification

### Phase A: Project Creation Wizard (5-Step Onboarding)

#### Screen 1: Target Keyword & Parameters

- `Keyword` input field with live autocomplete dropdown showing **Keyword Difficulty** badge and **Search Volume**.
- `Folder` assignment dropdown.
- `Location` (e.g., United States) and `Device` (`Desktop` / `Mobile`) selectors.
- Primary CTA: `Create - Deep Analysis`.

#### Screen 2: Deep Analysis (Async Loading State)

Split progress tracker showing real-time scraping:

- **AI Search Track:**
  - Generating prompts based on target keyword.
  - Scraping/querying answers from ChatGPT, Google AI Overviews, Gemini, AI Mode, and Perplexity.
  - Calculating AI Search guidelines (Facts).
- **Google Search Results Track:**
  - Fetching top 10–18 organic search results.
  - Crawling pages and extracting DOM headings/text.
  - Calculating Content Score targets & SEO guidelines (Entities).
- **UX note:** Allow background processing (“You can close the page if you want—we will continue in the background”).

#### Screen 3: Select Content Type (Templates)

- **Custom Templates Grid:** User-saved templates (e.g., “Tone of Voice article”, “Long Blog Post”, “YT Video Script”) with a `Create template` modal.
  - Template modal fields: Template Name, Reference Text / Style Instructions (rich text), and `Set as default` toggle.
- **System Templates Grid:**
  - `SERP Based` (auto-detects format from SERP — recommended fallback)
  - `Blog Post` (Long-form), `Landing Page` (Long-form), `Comparison` (Long-form), `Listicle` (Long-form)
  - `Product Page` (E-commerce), `Category Page` (E-commerce), `Service Page` (Local business), `LLM Optimized` (General)

#### Screen 4: Add Context & Instructions

- **Already Included toggles:**
  - `Ranking content`: Shows source count (e.g., “10 sources from Google Search results and AI Search”).
  - `Brand Knowledge` (toggle + slide-over drawer): Stores persistent company data:
    - Business Type (e.g., SaaS, B2B)
    - Industry
    - Products/Services Description, Target Audience, Competing Brands.
- **Configuration inputs:**
  - `Voice` dropdown (Default: `SERP based`, or custom brand voice).
  - `Word count` numeric input (auto-populated based on top competitors, e.g., `2204`).
  - `Add context & instructions (optional)` textarea for prompt-specific rules (product description, target personas, problems solved, non-negotiable talking points).

#### Screen 5: Select Writing Mode

- **Write it yourself:** Opens a blank editor with real-time scoring and inline AI assistance.
- **Generate content:** Generates a complete, SEO + AI-Search optimized draft using Brand Knowledge + Deep Analysis. Includes a toggle: `Review outline before generating content`.

### Phase B: Main Content Editor Workspace

#### 1. Top Navigation & Editor Canvas (Left/Center Pane)

- **Top bar:** Breadcrumb (`Content Editor > [Keyword]`), Undo/Redo, Version History, Dark/Light mode or Focus settings, `Share` button.
- **Formatting toolbar:** Block type (`h1`, `h2`, `h3`, `p`), Bold, Italic, Underline, Strikethrough, Alignment, Bullet/Numbered Lists, Insert Link, Insert Image/Chart, Clear Formatting, `Ask Surfy` (inline AI chat assistant).
- **Canvas features:**
  - Slash commands (`/` to insert blocks or trigger AI).
  - Inline ghost-text autocomplete (confirm suggestion by pressing Tab).
  - Visual element placeholders (charts, before/after graphs, screenshots).
  - Live inline entity highlighting (hovering over text shows usage count vs. target, e.g., “Use 21–41 times. Currently used 6 times.”).

#### 2. Right Sidebar: Command Center & 5-Step Checklist

**Top dashboard (always visible):**

- **Main gauge:** `Content Score` (`0–100`) with color-coded arc (Red → Orange → Green), plus competitor benchmarks (e.g., `Avg: 53 | Top: 58`).
- **Sub-scores:**
  - `SEO` gauge (`X/81` entities)
  - `AI Search` gauge (`Y/24` facts)
- **Structural metrics:** Words (current / target range), Headings (current / target range), and Paragraphs (current / target minimum).
- **Primary action:** `Auto-Optimize` (triggers automated optimization agent).

**Collapsible 5-step navigation:**

1. `#1 Research & Create Outline`
2. `#2 Write & Optimize`
3. `#3 Internal Links`
4. `#4 Pre-Publish Review`
5. `#5 Publish or Export`

### Phase C: Deep Dive into the 5 Sidebar Modules

#### Module #1: Research & Create Outline

- **Sub-tabs:** `Competitors` | `Questions` | `Notes`
- **AI-generated outline:** Prominent `Insert Outline` button that inserts a complete H1/H2/H3 skeleton with bulleted writing prompts under each heading.
- **Competitors' outlines accordion:** Lists top-ranking competitor URLs with title and favicon. Expanding a competitor reveals its heading hierarchy (`h1`, `h2`, `h3`) and an `Insert outline` action.
- **Questions tab:** People Also Ask (PAA) and forum questions related to the keyword.
- **Notes tab:** Scratchpad for user research, quotes, and links.

#### Module #2: Write & Optimize

Two side-by-side optimization tracks:

1. **Optimize for SEO (Entities):**
   - Header count (e.g., `64/81 entities`) + `Adjust` action to disable irrelevant entities.
   - Search bar and filters: `All (81)` | `Headings (5)`.
   - Entity chips display `[Term] [Current]/[Min]-[Max]` (e.g., `case study 75/55-93`).
   - Color states: Gray/Red (0 used), Yellow/Orange (under-optimized), Green (within target range).
   - Track **Body** usage and **Headings** usage separately.

2. **Optimize for AI Search (Facts):**
   - Sources header displays scanned AI model icons (ChatGPT, Gemini, Perplexity) and web-page favicons.
   - Facts progress (e.g., `Facts 14 / 17`).
   - Topic accordions group facts semantically (e.g., Audience analysis, Writing tips, Data collection, Case study structure).
   - Fact cards include user-intent context, an individual fact statement, source citation badges, and a status: `Covered` when semantic matching confirms coverage, otherwise a `Copy` action.

3. **Auto-Optimize feature (modal / live drawer):**
   - Runs an autonomous pass over the draft.
   - Visual feedback shows changing SEO, Content Score, and AI Search gauges.
   - Summary cards report score improvements, optimized sections, and added entities.
   - Adjustments feed logs exact edits (e.g., added entities, added an H2 section) with diff highlights so users can review and accept changes.

#### Module #3: Internal Links

- **Setup:** Domain selector / Google Search Console (GSC) connection (`Sites to add links from`).
- **Action:** `Request links` button.
- **Functionality:** Uses semantic embedding matching across the indexed site to suggest:
  1. **Outgoing links** to insert inside the current draft with suggested anchor text.
  2. **Incoming link opportunities** from existing pages that should link to the new post.

#### Module #4: Pre-Publish Review

- **Readability score:** Numeric score plus grade/education-level summary.
- **Plagiarism check:** `Run Plagiarism Checker` action, followed by either a no-match result or matched passages with source URLs.
- **AI readability:** `Analyze Content` evaluates clear definitions, BLUF structure, factual context, and formatting for LLM extraction. Suggestions can be applied individually or together.

#### Module #5: Publish or Export

- **Meta tags:** Generated title and description with live character counters and copy actions.
- **Direct CMS export:** WordPress integration (`Manage` / `Publish`).
- **Copy options:** Rich-text content and Markdown.
- **Download options:** HTML and Markdown.
- **Distribution:** `Create Social Media Post` generator.

## 3. Technical Implementation & Scoring Engine Blueprint

Engineer the backend around four core services.

### A. Ingestion & Deep Analysis Pipeline

1. **SERP scraper:** Query a Google Search API (e.g., Serper.dev, DataForSEO, or BrightData) for top organic results and People Also Ask (PAA). Fetch raw HTML, strip boilerplate using Readability/Trafilatura, and preserve heading and paragraph structure.
2. **AI Search prober:** Query supported AI search/model providers using fan-out queries derived from the target keyword. Capture synthesized text and cited URLs.
3. **NLP & entity extractor:** Run competitor texts through TF-IDF + NER/LLM clustering to extract multi-word entities and calculate percentile frequency ranges for body text and headings.
4. **Fact distiller:** Decompose AI Search responses and top web pages into atomic, verifiable facts grouped by subtopic. Store facts as vector embeddings for semantic matching.

### B. Real-Time Dual Scoring Algorithm

- **SEO Score (0–100):** Weighted calculation:
  - Entity coverage & frequency (60%): reward target ranges and gently penalize over-stuffing.
  - Structural alignment (25%): word count, heading count, and paragraph count vs. competitor benchmarks.
  - Keyword placement (15%): title/H1, first 100 words, and H2s.
- **AI Search Score (0–100):** Use cosine similarity plus NLI (Natural Language Inference) entailment checks between user paragraphs and extracted fact embeddings. A similarity threshold (example: `0.78`) can flag a fact for review as potentially covered; semantic similarity alone should not be treated as proof of factual correctness.
- **Overall Content Score:** `0.5 * SEO_Score + 0.5 * AI_Search_Score` (or configurable weighting by template).

### C. Editor Writing & Optimization Agents

- **Outline synthesis agent:** Compare competitor heading trees, cluster common themes (table stakes), and identify sparse topics that may represent content gaps.
- **Full-draft generator agent:** Follow stylistic constraints:
  - **BLUF (Bottom Line Up Front):** Answer the core query in the first sentence/paragraph under each heading.
  - **Mobile-first paragraphs:** Aim for 2–3 sentences per paragraph.
  - **Scannable subheadings:** Insert H2/H3 headings every 200–300 words where useful, phrased as user questions when appropriate.
  - **Clarity target:** Flesch-Kincaid Grade Level 6–8 as a guideline, not a rigid rule.
- **Auto-Optimize agent:** Takes the current Markdown AST plus missing entities and uncovered facts, then performs localized paragraph rewrites or appends targeted sections while preserving user tone. Return diff-based output so existing links and media are not destroyed.

## 4. High-Value Engineering Suggestions

The reference workflow uses external tools such as Google Search, Claude Deep Research, Reddit, and YouTube. The following ideas could bring useful research workflows into the product.

### 1. Built-In “Step 0: Search Intent Validator”

Before Deep Analysis, run a fast SERP check and display a Search Intent Breakdown Card (e.g., “90% Informational How-To Guides | 10% Listicles — Recommended Format: Long-Form Guide”). Warn users if they choose a blog post format for a keyword dominated by e-commerce product pages.

### 2. Native “70/30 Gap & Community Pain-Point Agent”

Add a **Unique Angles & Community Signals** tab next to `Competitors` in Module #1. Query relevant public discussions (such as Reddit, YouTube comments, and other supported sources) for real-world pain points missing from competitor coverage. Surface a small set of high-signal angles and underserved questions with one-click `Add as H2` actions. Respect source access rules, API terms, and rate limits.

### 3. Automated “Concrete Examples & Media Hunter”

Build an **Evidence & Media** drawer in the editor that:

- Fetches real-world, verifiable case studies/examples with statistics and source URLs.
- Queries the YouTube API for relevant explainer videos and allows users to embed selected videos into an article.

### 4. Interactive “Hook Generator” with Angle Presets

Add an inline `Generate Hook` action at the top of the editor with style presets: Contrarian, Data-Backed, Storytelling, or BLUF Direct Answer.

### 5. True Bidirectional Internal Linker + Anchor Manager

In Module #3, create two sub-tabs: **Add Links Here** (outgoing) and **Link To This Post** (incoming). For incoming links, show the exact existing blog post, suggested sentence, and a reviewable action to add a backlink after the new article is published.

### 6. Post-Publish GSC 30/60/90-Day Refresh Loop

Build a **Post-Publish Tracker**. Track GSC impressions, clicks, and average position at Days 30, 60, and 90. Re-run SERP and AI Search analysis when scheduled, alert users when the competitive landscape changes, and highlight new entities/facts worth reviewing.

## 5. Recommended Tech Stack

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, Shadcn/UI, and Tiptap or Lexical for the rich-text editor.
- **Backend / Workflows:** Python (FastAPI) or Node.js with Inngest / Trigger.dev / Temporal for long-running analysis, scraping, and optimization jobs.
- **SERP & Web Scraping:** DataForSEO or Serper.dev (SERPs) + Firecrawl / Playwright / Trafilatura (clean page extraction).
- **AI & Embeddings:**
  - Reasoning/drafting/Auto-Optimize: evaluate available model providers against quality, latency, cost, and data-handling requirements.
  - Fast inline autocomplete: use a smaller, lower-latency model where quality is sufficient.
  - Fact matching & internal linking: embeddings plus pgvector on Supabase/PostgreSQL.
- **Integrations:** Google Search Console API (OAuth2), WordPress REST API, and Webflow/Shopify APIs.

---

## Implementation Notes for HaGeez

This is a **planning reference**, not an instruction to copy Surfer SEO's interface or proprietary implementation. Before implementation:

1. Audit the existing native Supabase Blog CMS, editor, SEO fields, article renderer, and deployment architecture.
2. Map each proposed capability to existing HaGeez features so working functionality is extended rather than duplicated.
3. Prioritize an incremental MVP: search-intent validation, keyword research, competitor outline analysis, practical SEO guidance, and safe Markdown export.
4. Keep AI Search/fact coverage separate from verified factual accuracy; show citations and let editors inspect sources.
5. Check current provider pricing, free-tier limits, API terms, privacy requirements, and operational costs before selecting integrations.
6. Preserve draft/preview/published parity and all existing blog media, links, and editor behavior during implementation.
7. Add automated tests for scoring, content transformations, links/media preservation, and published rendering before deployment.


## 6. Whole-catalog product scope — HaGeez

This blueprint is the detailed product reference for a **unified** HaGeez assistant, not a blog-only product. The stages and editor examples above describe the blog/article workflow in detail; apply the shared research and review capabilities to the other supported content families through type-specific templates:

- **Blog articles:** search intent, audience questions, outline, evidence, internal links, metadata, and deliberate handoff to the existing Blog CMS.
- **Physical merchandise:** product search intent, audience/use case, accurate catalog attributes, product title/description recommendations, category context, and Product/Offer structured-data review.
- **KDP books:** title/topic positioning, author and bibliographic facts, discovery context, and Book structured-data review.
- **eBooks:** reader use case, format, accurate delivery facts, landing-page copy, and applicable DigitalDocument/Product schema checks.
- **Digital downloads:** file type, audience, use case, delivery facts, landing-page metadata, and applicable structured-data review.
- **Collections/categories:** category intent, useful unique introduction, canonical/indexability checks, and relevant product links.

Use one shared project/research/source/brief model with a content-type field and type-specific guidance. Do not create separate disconnected research systems, duplicate existing catalog records, or replace current editors and publishing/commerce flows. Any later handoff from a brief to an existing editor must be an explicit user action.

The first release is manual-first and provider-optional. Do not fabricate keyword volume, difficulty, ranking, competitor, or AI-citation metrics. Do not fetch arbitrary URLs, automatically mutate content, or auto-publish. The current implementation plan and verified status are maintained in the [Implementation Roadmap](seo-ai-search-implementation-roadmap.md) and [Phase 1 Architecture Audit](seo-ai-search-phase-1-architecture-audit.md).


## Lifecycle management — Phase 1A

The admin workspace now provides project edit/delete and source edit/delete controls. Project deletion is explicitly confirmed and cascades to the project's source references and brief. Source editing uses the same HTTP/HTTPS validation and normalized-URL convention as source creation. These operations remain confined to the separate research tables and do not mutate catalog or publishing records.

The RLS test suite includes editor source update/delete coverage and a project-deletion cascade assertion. These corrected assertions passed in fresh CI run [#52345990184](https://github.com/beteh2121-prog/hageez/actions/runs/52345990184), which completed all five jobs successfully. See the [implementation roadmap](seo-ai-search-implementation-roadmap.md) and [architecture audit](seo-ai-search-phase-1-architecture-audit.md) for the remaining acceptance gates.


### Lifecycle test verification status

The RLS test file has been corrected to include editor source update/delete and project deletion cascade assertions in [commit `b922e7e`](https://github.com/beteh2121-prog/hageez/commit/b922e7e94a957520d09f46b1639d80c901dc3d8a). These assertions are awaiting a fresh CI run against the corrected commit; the earlier run predates this correction. See the implementation roadmap and architecture audit for the current verification gates.


### Corrected lifecycle-test CI result — 2026-12-28

Fresh CI run [#52343080375](https://github.com/beteh2121-prog/hageez/actions/runs/52343080375) passed all five jobs against the corrected lifecycle assertions: RLS/lifecycle tests, isolated Worker build, lint/TypeScript, unit tests, and combined application/Cloudflare build. This confirms the added source update/delete and project cascade tests in the isolated CI database. It does not constitute authenticated UI acceptance or production migration verification. PR #118 remains open; no production migration or deployment has occurred.


### Read-only Supabase migration readiness check — 2026-12-28

The linked Supabase project is healthy and has five recorded migrations, ending at `20261226133118` (`blog_featured_image_metadata`). The existing `public.is_blog_editor()` helper is present; none of the three new research tables exist in the live schema. No SQL writes or migration application were performed. The foundation remains isolated CI SQL, not a production migration. The proper CLI baseline and a non-production authenticated UI acceptance run remain required before production use. Existing Supabase security-linter findings outside this feature's scope were observed and left unchanged for separate review.


### Latest CI verification — 2026-12-28

Fresh CI run [#52347631113](https://github.com/beteh2121-prog/hageez/actions/runs/52347631113) completed successfully on the documentation-updated branch commit. All five jobs passed, including PostgreSQL RLS/lifecycle tests, lint/TypeScript, unit tests, isolated Worker build, and application/Cloudflare build verification. This supersedes the earlier pending-CI wording. The corrected source update/delete and project-cascade assertions passed in the isolated RLS suite. Authenticated admin UI acceptance and Supabase CLI baseline/migration preparation remain outstanding; no production migration or deployment has occurred. PR #118 remains open and unmerged.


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


## Latest PR #118 verification — 2026-12-28

- The unified research workspace remains whole-catalog, supporting blog articles, physical merchandise, KDP books, eBooks, digital downloads, and collections/categories. It is not a blogging-only tool and does not replace existing product, book, download, blog editor, publishing, storefront, or checkout flows.
- Latest focused UI correction: commit [87e7b3b](https://github.com/beteh2121-prog/hageez/commit/87e7b3b165c7e401fd1b3fe8344f11a004249728) resets detail loading when no research project is selected.
- Exact-head CI run [#52362444602](https://github.com/beteh2121-prog/hageez/actions/runs/52362444602) passed all five jobs, including RLS tests, lint/TypeScript, unit tests, isolated Worker build, and application/Cloudflare build.
- PR #118 remains open and unmerged. Authenticated UI acceptance still needs a separate non-production Free Supabase project; paid resources are not authorized. Production remains untouched, with no migration, merge, or deployment.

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

- The unified workspace now guards against late source/brief/project operations updating the visible state for a different research project after selection changes. The correction is in commit [`d9bf980`](https://github.com/beteh2121-prog/hageez/commit/d9bf98043b4b5d48d88daff467178fc52351d5e3).
- The change remains limited to the research workspace and continues to support blog articles, merchandise, KDP books, eBooks, digital downloads, and collections/categories without modifying existing product, book, download, blog editor, storefront, checkout, or publishing flows.
- CI run [#52374788508](https://github.com/beteh2121-prog/hageez/actions/runs/52374788508) predates this commit and is still running; it does not verify `d9bf980`. Fresh CI is required.
- PR #118 remains open and unmerged. Authenticated non-production UI acceptance and reviewed Supabase CLI baseline/migration preparation remain outstanding. No production migration or deployment occurred.

## Fresh CI verification — 2026-12-28

- CI run [#52375161385](https://github.com/beteh2121-prog/hageez/actions/runs/52375161385) completed successfully against branch head `64bf952472a0ce03a2637cd10d7538010bd5b15d`.
- All five jobs passed: lint/TypeScript, Blog CMS RLS tests, isolated B2 diagnostic Worker build, unit tests, and application/Cloudflare build verification.
- This run includes the asynchronous workspace project-isolation correction in commit [`d9bf980`](https://github.com/beteh2121-prog/hageez/commit/d9bf98043b4b5d48d88daff467178fc52351d5e3).
- The result verifies this exact head. Any subsequent commits require their own CI verification. Authenticated UI acceptance against the non-production Supabase project and reviewed CLI baseline/migration preparation remain outstanding. PR #118 remains open and unmerged; no production migration, merge, or deployment occurred.

## Workspace project-selection race hardening — 2026-12-28

- The unified research workspace now synchronizes its selected-project ref and React state in one helper, preventing an in-flight operation for a previously selected project from passing the response guard during the effect-update gap.
- Implemented in [`aaaf3e0`](https://github.com/beteh2121-prog/hageez/commit/aaaf3e0e594338ea3beb600c88a8ee22f40131d0). All six supported content types remain unchanged: blog articles, merchandise, KDP books, eBooks, digital downloads, and collections/categories.
- This is a workspace-only correction. Existing catalog, editorial, commerce, checkout, and publishing systems are unchanged. No database or production operation was performed.
- Exact-head CI and authenticated non-production acceptance remain required before Phase 1A can advance to final review.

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
