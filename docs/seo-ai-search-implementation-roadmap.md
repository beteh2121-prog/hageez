# HaGeez SEO & AI-Search Blogging Assistant — Implementation Roadmap

**Status:** Phase 0 audit complete; feature implementation has not started  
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

## 8. Implementation order after the Phase 0 audit

The read-only audit is complete. See [Phase 0 Architecture Audit](seo-ai-search-phase-0-audit.md).

**First implementation priority — Phase 1A: existing-CMS technical SEO.** Connect the SEO fields already stored on blog posts to the public article metadata, then add canonical/social-image controls, article structured data, sitemap/robots behavior, and metadata tests. This closes the existing technical SEO gap without creating a second CMS.

**Second priority — Phase 1B: research-assistant foundation.** Add a small authenticated workspace for topic/keyword input, research job state, editor-provided sources, and content briefs. Reuse current Supabase auth/RLS patterns.

Do not add database columns or external providers until the exact need is established. The MVP should remain useful without paid SERP metrics or paid AI APIs.

## 9. Status log

| Phase | Status | Evidence |
|---|---|---|
| Product blueprint | Documented | `docs/seo-ai-search-blogging-assistant-blueprint.md` |
| Implementation roadmap | Documented | This file |
| Phase 0 audit | Complete | [Read-only architecture audit](seo-ai-search-phase-0-audit.md), 2026-12-28 |
| Phase 1A technical SEO | Not started | Recommended first implementation; no code changes yet |
| Phase 1B research foundation | Not started | No feature implementation is claimed |
| Phases 2–7 | Not started | No feature implementation is claimed |

Update this table only when work and verification have actually occurred.
