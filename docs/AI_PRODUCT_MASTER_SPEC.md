# HaGeez AI SEO & AI-Search Product — Master Specification

**Status:** Living product specification; original user blueprint preserved as the foundation  
**Product:** Unified HaGeez SEO, content research, optimization, and AI-search readiness assistant  
**Parent business:** HaGeez Ethiopian Orthodox digital ecosystem  
**Last reconciled:** 2026-12-29

## 1. Authority, scope, and source preservation

This document consolidates the product's durable requirements. It does not replace or rewrite the original source documents:

- [Original user-provided AI product blueprint](seo-ai-search-blogging-assistant-blueprint.md) — the GitHub copy is a working reference; compare it against the original uploaded source when making substantive changes.
- [HaGeez Project Master & Handover Guide](../HAGEEZ_PROJECT_MASTER.md) — authoritative current application, deployment, integration, and operational context.
- [Existing SEO implementation roadmap](seo-ai-search-implementation-roadmap.md) — historical delivery record and technical SEO work already completed.
- [Phase 1 architecture audit](seo-ai-search-phase-1-architecture-audit.md) — existing architectural decisions for the research workspace.

The uploaded original blueprint is titled **Product Blueprint: AI-Powered SEO & AI-Search Blogging Assistant**. It defines an end-to-end platform, not merely a source-capture workspace. Preserve its wizard, editor, research modules, dual diagnostics, optimization agent, internal linking, pre-publish review, publishing/export, and post-publish loop. Any extension or deferral must be recorded explicitly; do not silently delete requirements.

The HaGeez business instruction defines the wider marketplace and brand mission. The AI product is an integrated product within that ecosystem, not a replacement for it.

## 1A. Video and product-reference material

The original blueprint's reference section preserves the supplied [Surfer SEO YouTube channel](https://youtube.com/@surferseo). Use relevant official tutorials as workflow research when useful, but treat them as reference material rather than a specification or permission to copy proprietary UI/design. The supplied URL identifies the channel, not one exact video; do not claim an individual video is the user's original reference unless confirmed.

## 2. Product vision

Build one professional, modular, whole-catalog content intelligence system that helps HaGeez editors plan, research, create, optimize, review, publish, distribute, and improve content for traditional search and AI answer systems.

The product should combine:
1. Search-intent validation before content work.
2. Keyword and topic intelligence.
3. SERP and competitor research where lawful, technically feasible, and supported by an approved provider.
4. Verifiable research evidence and source provenance.
5. Content briefs and structured outlines.
6. Assisted writing in existing HaGeez authoring experiences.
7. Transparent SEO and AI-search-readiness diagnostics.
8. Reviewable, diff-based optimization.
9. Contextual internal-link opportunities in both directions.
10. Pre-publish quality assurance.
11. Existing publishing/export workflows.
12. Post-publish performance monitoring and refresh recommendations.
13. Differentiating research tools such as community signals, evidence/media discovery, and hook/angle generation.

No feature may promise Google rankings, AI citations, or guaranteed traffic. Scores are diagnostic aids, not ranking guarantees.

## 3. Whole-catalog coverage

The assistant must support the HaGeez content and commerce ecosystem through one extensible content-type model:

| Content family | Required coverage |
|---|---|
| Blog articles | Intent, research, brief, outline, writing support, article metadata/schema, internal links, review, publishing, monitoring |
| Fourthwall merchandise | Product/category intent, product research, differentiating descriptions, product metadata/schema, image/social metadata, internal links and catalog discovery |
| Amazon KDP affiliate books | Book/topic research, book metadata, Book schema validation, affiliate-safe copy and links, category/collection context |
| Digital downloads and eBooks | Audience/use-case research, resource descriptions, DigitalDocument metadata/schema, category and discovery content |
| Collections/categories | Search intent, unique useful landing-page content, canonical/indexation checks, category relationships and internal linking |
| Future content types | Extend through explicit type-specific templates, validation, metadata/schema rules and editor handoffs without duplicating the platform |

A project must identify its target content type and, where applicable, reference an existing HaGeez record. Research projects, sources, and briefs are separate from existing catalog and blog records. Do not create duplicate product, book, download, category, or publishing systems.

## 4. Original blueprint capabilities to preserve

### 4.1 Project creation wizard

Retain the original five-screen concept, implemented progressively and adapted to the existing HaGeez admin experience:

1. **Target and parameters:** keyword/topic, locale, language, device, folder/project grouping and content type.
2. **Deep analysis:** independent progress/status for traditional search and AI-search research; asynchronous work only when real providers/jobs are introduced.
3. **Content type/template:** system and custom templates, including SERP-based, blog, landing page, comparison, listicle, product, category, service and LLM-oriented formats.
4. **Context:** source set, persistent brand knowledge, audience, products/services, competitors, voice, target length and editorial instructions.
5. **Writing mode:** editor-led writing or assisted drafting, with optional outline review before generation.

Do not implement provider metrics as mock data. Missing provider data must be shown as unavailable.

### 4.2 Research and outline module

- Competitor title and heading hierarchy when sourced from accessible pages.
- Questions, audience questions, community signals and editorial notes.
- Synthesized editable H1/H2/H3 outline.
- Preserve the original **70/30 principle**: cover essential user expectations while reserving meaningful space for unique insight, real examples, community pain points and first-hand value.
- Never copy competitor wording or treat frequency as proof of importance.

### 4.3 Editor and writing support

The original blueprint describes a rich editor workspace with formatting, undo/redo, version history, focus mode, inline AI assistance, slash commands, autocomplete, media placeholders, and inline entity feedback.

Architecture constraint: use existing HaGeez authoring and publishing systems. The existing native Blog CMS editor is the blog authoring authority. Product/book/download editing remains in its existing systems. Do not build a parallel publishing CMS or silently change stored content formats.

AI-generated or optimized changes must be reviewable and explicitly accepted. Preserve links, media, tables, embeds, formatting and user-authored material.

### 4.4 Dual optimization diagnostics

Expose two separate, explainable tracks:

- **SEO readiness:** intent fit, topical/entity coverage, title/H1 and heading structure, keyword placement, useful links, readability, metadata, indexation and applicable structured data.
- **AI-search readiness:** direct answers, definitions, factual specificity, evidence and citations, source quality, entity clarity and extractable structure.

If an aggregate score is later offered, show its formula, input provenance, version, confidence and limitations. Semantic similarity may suggest topical coverage; it cannot prove factual truth. Avoid arbitrary competitor frequency targets and keyword stuffing.

### 4.5 Optimization agent

- Identify specific gaps with rationale and evidence.
- Suggest localized edits or additions.
- Return a reviewable diff.
- Preserve author voice and existing links/media/structure.
- Require explicit editor acceptance.
- Record accepted changes and relevant versions.
- Never silently save, publish, or mutate existing catalog content.

### 4.6 Internal linking

Support outgoing links from the current item and incoming opportunities from existing content. Recommendations need exact source/target records, target URLs, proposed anchors, context and rationale. No broken, private, irrelevant or unauthorized links. Any write-back to existing content requires editor approval and must use the existing CMS/API contract.

### 4.7 Pre-publish review

The original blueprint calls for readability, plagiarism and AI-readability checks. Implement only what can be measured honestly:
- Readability estimates with disclosed method and language limitations.
- Link, metadata, structured-data, accessibility and rendering checks.
- Evidence/citation coverage and unsupported-claim flags.
- Plagiarism detection only if a real, appropriately licensed checker is selected and integrated; otherwise label this capability not available.
- AI-extractability suggestions as heuristics, not guarantees.

### 4.8 Publishing, export and post-publish loop

- Reuse existing HaGeez publishing workflows.
- Preserve draft/preview/published parity.
- Support appropriate metadata, social copy and export formats where useful.
- Search Console monitoring only after OAuth/property authorization and data-scope review.
- Use timestamped observed metrics and evidence-based refresh suggestions, including the original 30/60/90-day concept where it is useful.
- Never auto-publish or modify live content without explicit authorization.

## 5. Evidence, provenance, and data integrity

For every source/evidence item, preserve as applicable:
- URL, title, domain and content type.
- Retrieval timestamp and publication date when available.
- Short excerpt/claim and editorial note.
- Source type (editor-entered, first-party, provider result, or model-discovered candidate).
- Verification status and reviewer.
- Relationship to a claim, fact, outline item or recommendation.

AI responses are discovery aids, not proof. Verify important factual claims against original sources. Distinguish observed data, provider-reported metrics, estimates, model suggestions and editorial judgments.

Do not fabricate search volume, keyword difficulty, rankings, competitor measurements, citations, plagiarism results, AI citations, product facts, reviews or performance data.

## 6. Architecture constraints

- Additive integration inside the existing authenticated HaGeez admin.
- Reuse current Next.js patterns, Supabase auth/roles/RLS, design system, technical SEO helpers, catalog records, native Blog CMS and publishing flows.
- Keep research/brief records separate from published content and catalog tables.
- Provider adapters must be optional, replaceable and independently testable.
- Manual-first operation must remain useful without paid APIs.
- Respect Cloudflare Workers/OpenNext runtime constraints; do not assume Node-only libraries work in Worker paths.
- No arbitrary URL fetching in the initial research workspace. Any future crawler needs SSRF/DNS/IP/redirect protections, bounded response/time/size limits, content-type validation, robots/terms review, rate limits and retention controls.
- Apply server-side authorization and RLS to every tenant/editor-owned record.
- Avoid service-role access for ordinary user CRUD.
- Introduce background queues only when provider-backed long-running tasks justify their operational complexity.
- Do not create or apply production migrations as part of a feature task without explicit approval and a verified migration baseline.

## 7. Free-first provider policy

Evaluate providers before selection. Record free-tier availability, request/credit limits, payment-card requirements, geographic coverage, freshness, API terms, crawling/cache/display rights, privacy/retention/model-training policies, latency, rate limits, Cloudflare compatibility and realistic costs.

Do not assume a service is free because it advertises a trial. The initial product must provide useful manual workflows without paid SERP, crawler or AI APIs.

## 8. Product success criteria

The product is successful when an editor can use one coherent workflow across the supported HaGeez catalog, rely on traceable evidence, understand why each recommendation is made, keep control of content changes, use existing editors and publishing flows, and measure real post-publish performance where authorized.

Quality, security, trust, source transparency, cultural respect and preservation of working HaGeez features take precedence over feature count.


## 9. Delivery quality and sequencing policy

The product vision and acceptance standards in this specification remain unchanged. Delivery efficiency must come from better sequencing, batching and verification—not from reducing requirements.

### Parallel progression without dependency shortcuts

- Phase 1A closure and later-phase implementation may proceed in parallel only where a later work package has no dependency on unaccepted Phase 1A runtime behavior, schema or permissions.
- Phase 2+ work should start with provider-neutral, deterministic domain capabilities and manual evidence workflows. Paid SERP, AI, crawling or analytics providers are optional adapters and require separate evaluation and approval.
- Keep research domain logic independent of UI and provider response formats. Use explicit typed contracts, provenance and confidence/limitations.
- Prefer complete vertical slices that include tests and user-visible behavior. Avoid splitting one coherent feature into many documentation-only or test-only steps unless a risk boundary requires it.
- Preserve all existing master-spec constraints: whole-catalog support, existing editor/publisher reuse, explicit editor approval, evidence provenance, no fabricated metrics, no silent content mutation, no guaranteed rankings/citations and Cloudflare runtime compatibility.

### Definition of a quality-preserving milestone

A milestone is not complete until its scoped behavior, error/empty states, authorization boundary, content-type coverage, test evidence, regression impact and documentation are reviewed. CI success alone is not user acceptance or production release. A milestone may be marked code-complete or CI-verified while a separate product-level or production gate remains open; those states must never be conflated.

### Efficiency rules

- Reuse stable existing contracts and helpers; do not create duplicate infrastructure.
- Batch related implementation and tests in one cohesive PR.
- Run targeted checks after the implementation is coherent, then exact-head CI once; rerun only after changes or a failed/inconclusive run.
- Keep high-risk security, database migration and deployment changes separately reviewable.
- Update product documentation at meaningful milestone boundaries, not after every minor edit.


## 10. Decision history integrity

Pre-writing decisions are immutable editorial events, not mutable content-brief fields. Persist them separately from `seo_content_briefs`; never conflate Phase 2 analyzer confidence with the editor-entered brief confidence. Each saved event must retain the decision-time project and evidence context, analyzer version, recommendation, selected action, rationale, override reason, authenticated actor and database-owned timestamp.

The application must not grant update/delete access to saved decision history. RLS permits only editorial users to read and insert; database controls assign actor/time and reject mutation. Project deletion must not cascade-delete historical decisions. Full design and acceptance requirements are maintained in [AI_PRODUCT_DECISION_HISTORY_DATA_CONTRACT.md](./AI_PRODUCT_DECISION_HISTORY_DATA_CONTRACT.md). This contract is provider-neutral and must not introduce fabricated metrics, crawler dependencies or automatic content/publishing changes.


## 2026-12-31 — Source and phase-label interpretation

The original blueprint `docs/seo-ai-search-blogging-assistant-blueprint.md` uses Phase A, Phase B and Phase C to describe product experience sections (project-creation wizard, editor workspace and sidebar modules). The earlier technical SEO implementation roadmap separately uses Phase 1A–1D. The later AI-assistant delivery roadmap uses Phase 0–12. These labels refer to different planning layers and must not be conflated. Preserve the original blueprint's A/B/C product requirements while using the 13-phase roadmap to sequence the broader assistant implementation.
