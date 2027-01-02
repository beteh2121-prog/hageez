# HaGeez AI SEO & AI-Search Assistant — Phase Execution Specification

**Status:** Detailed planning specification; not implementation approval.  
**Date:** 2026-12-29  
**Parent documents:** [Master specification](AI_PRODUCT_MASTER_SPEC.md) · [Implementation roadmap](AI_PRODUCT_IMPLEMENTATION_ROADMAP.md) · [Project control](HAGEEZ_PROJECT_CONTROL.md)

## How to use this document

This document expands the 13-phase roadmap into engineering work packages. It describes intended behavior and design obligations, not proof that a feature exists. Before implementing any work package, inspect the live repository and update the design to match the actual codebase. Proposed data contracts below are logical boundaries, not authorization to create tables or migrate production.

Every phase uses these mandatory engineering gates:

1. **Discovery:** inspect current code, data contracts, admin patterns, deployment/runtime constraints, tests and existing feature behavior.
2. **Requirements traceability:** map original blueprint requirements and whole-catalog requirements to the work package; identify preserved, adapted, deferred and out-of-scope items.
3. **Design:** document user journey, component boundaries, data ownership, API contracts, authorization, validation, error states, observability and rollback.
4. **Implementation:** additive, smallest coherent change on a dedicated branch; reuse existing HaGeez editors, catalog records and publishing flows.
5. **Verification:** unit, integration, role/RLS, security, accessibility, responsive, regression and Cloudflare build checks as applicable.
6. **Review and release:** inspect exact-head diff and CI; validate non-production behavior; document operational and migration plans. Production operations require separate explicit authorization.
7. **Handover:** record evidence, exact commit/PR, remaining work, risks and one next task in the project-control document.

A phase is not complete merely because code exists or CI passes. Its acceptance criteria, non-production acceptance and required release gates must all be evidenced.

---

## Phase 0 — Project recovery, original vision preservation and engineering baseline

### Outcome
One verified description of the product, existing HaGeez architecture, implementation state, technical risks and next work item. This phase is primarily read-only.

### Detailed work packages
- **Source authority:** compare the original uploaded HaGeez business instruction and AI blueprint with every relevant GitHub copy. Build a requirement-by-requirement traceability register with source wording, repository location, status (preserved/adapted/deferred/missing), rationale and future phase.
- **Repository inventory:** inspect the current main branch and relevant feature branches; map Next.js app routes, server/client boundaries, admin layouts, authentication, roles, shared UI, API handlers, Supabase clients, SEO helpers, content models and tests.
- **Catalog and editor map:** document how blog posts, Fourthwall products, KDP affiliate books, digital downloads, categories and collections are stored, edited, rendered, previewed and published. Identify the system of record and canonical URL for each type.
- **Research-workspace baseline:** inspect the existing SEO research project/source/brief work, its RLS model, URL validation, UI states and tests. Separate delivered behavior from planned work.
- **Operational baseline:** reconcile Cloudflare Workers/OpenNext compatibility, build/deploy workflows, secrets references, environment separation, logging and smoke tests. Do not expose secret values in documents.
- **Database baseline:** verify the correct Supabase project identity, current schema, RLS/policies/functions/triggers, migration history and repository SQL. Separate historical migration reconstruction from a current-state schema snapshot. Do not repair migration history during this audit.
- **PR/CI baseline:** record each relevant PR's branch, exact head SHA, changed files, review state, latest workflow run and whether that run validates the exact current head.
- **Risk register:** classify confirmed defects, potential risks, stale documentation, missing evidence and unresolved decisions by impact and likelihood.

### Required artifacts
Requirement traceability matrix; architecture/data-flow map; content-type/editor reuse matrix; integration and security register; migration-history gap register; verified PR/CI baseline; project-control handover.

### Tests and evidence
Read-only repository and service inspection; source-to-document comparison; links and SHAs checked; no production writes. Any uncertain finding must be explicitly labelled unverified.

### Exit criteria
All original requirements have a traceable status; whole-catalog scope is explicit; existing publishing/catalog/checkout boundaries are mapped; active PRs and exact-head CI are recorded; production state remains unchanged.

### Dependencies and risks
This phase precedes new architecture decisions. Main risks are stale docs, incorrect project identity, mixing the two migration baselines, mistaking a CI pass for production readiness, and duplicating existing systems. Mitigate with source citations, exact SHAs and read-only controls.

---

## Phase 1 — Product architecture and manual-first technical foundation

### Outcome
A secure, useful research workspace that can operate without paid APIs and can represent every supported HaGeez content type.

### User workflow
An authorized editor creates a research project, chooses a content type, optionally links an existing HaGeez record, captures source references manually, writes an editable brief and returns later to continue. No content is silently changed or published.

### Detailed work packages
- Define a content-type registry and type-specific brief/template configuration for blog, merchandise, KDP book, download/eBook, collection/category and future types.
- Define logical project, source, brief and status contracts, including ownership, timestamps, audit fields, provenance and lifecycle transitions. Keep research records separate from published content/catalog records.
- Reuse current admin navigation, design system, authentication and editor-role helper. Verify role semantics from code and database tests rather than assuming role names imply permission.
- Implement project list/create/detail/edit/archive/delete flows, with clear empty, loading, validation, permission-denied and recoverable-error states.
- Implement source capture with URL parsing/normalization and HTTP/HTTPS validation only. Do not fetch arbitrary URLs in this phase.
- Implement editable briefs with content-type-specific context fields, intent, audience, goals, constraints, notes and references.
- Define server-side schemas, field length limits, duplicate handling, ownership checks, safe error messages and concurrency behavior.
- Test RLS for anonymous, customer, editor and admin roles; verify that service-role credentials are not used for ordinary user CRUD.
- Establish a reviewed Supabase CLI project/baseline and migration strategy separately from feature SQL. Reconcile existing production migration history before any production migration.
- Run authenticated non-production UI acceptance using a properly prepared test schema.

### Logical contracts
Project: owner/editor, title, target content type, optional existing content reference, status and audit timestamps.  
Source: project reference, URL, title/domain if editor supplied, notes/excerpt, source type, verification state and timestamps.  
Brief: project reference, structured intent/context/outline fields, revision metadata and editor ownership.  
These are conceptual contracts; final columns and constraints must be derived from repository conventions and migration review.

### Security and failure handling
RLS and server authorization must agree. Reject invalid content-type identifiers and unauthorized catalog references. Handle deleted target content, duplicate URLs, stale edits and partial saves explicitly. No arbitrary URL fetch, provider secret or content write-back.

### Tests and exit criteria
Authorized CRUD works; unauthorized roles are denied; source URLs are stored but never fetched; catalog links do not duplicate catalog records; delete/cascade behavior is intentional and tested; existing blog, product, book, download, category, checkout and publish flows regress cleanly; isolated DB tests, lint/type checks and application/Worker builds pass; non-production UI acceptance is recorded.

### Dependencies and risks
Depends on Phase 0 architecture and migration baseline. Main risks: RLS bypass, incorrect editor-role assumptions, accidental production migration, duplicated editor/publisher, schema drift and Worker incompatibility.

---

## Phase 2 — Search-intent validator and keyword intelligence

### Outcome
An editor can decide whether a proposed topic is appropriate for the chosen content type before investing in research or writing.

### User workflow
The editor enters a topic/keyword, language/locale, target market, device/context and content type. The system shows manual evidence or provider-backed SERP observations, classifies likely intent and formats, presents related questions/terms, explains confidence and allows the editor to accept or revise the target.

### Detailed work packages
- Define intent taxonomy and multi-intent representation: informational, navigational, commercial investigation, transactional and mixed.
- Define provider-neutral interfaces for SERP observations, keyword suggestions and metrics; keep provider-specific response parsing outside UI/business logic.
- Build a provider evaluation record covering actual free tier, card requirement, quotas, freshness, locale coverage, API terms, caching/display rights, privacy, latency, rate limits, reliability and Cloudflare compatibility.
- Capture query, locale, device, provider, retrieval time, result sample size, observed result type, canonical URL and raw/normalized provenance as appropriate.
- Classify result formats and intent with explainable rules; show confidence and contradictory evidence rather than forcing one answer.
- Cluster primary, secondary, related and question-style terms; distinguish provider suggestions from editorially added terms.
- Display volume/KD only when the configured provider returns them with metric definitions and timestamp. Never estimate numeric values from SERP appearance.
- Create a pre-writing decision: proceed, revise target/content type, gather more evidence or stop. Preserve editor override and rationale.
- Provide useful manual-only mode and graceful behavior for quota exhaustion, provider outage, unsupported locale and missing metrics.

### Architecture and data boundaries
Use a provider adapter behind a server-side boundary. Store normalized observations and provenance; keep provider credentials server-only. A query/analysis record must identify locale, device, content type, retrieval timestamp and provider/version. Avoid coupling UI to one vendor.

### Security, privacy and failure cases
Rate-limit provider calls; prevent user-controlled arbitrary proxying; validate query length and locale; protect secrets; define retention for SERP snapshots. Handle partial provider responses and timeouts without inventing values.

### Tests and exit criteria
Fixtures cover mixed intent, ambiguous SERPs, locale variance, missing metrics, provider errors and malformed responses. UI labels estimates/heuristics clearly. Every provider claim has provenance. Manual fallback remains fully usable. An editor can record an explicit intent decision before Phase 3.

### Dependencies and risks
Depends on Phase 1 project/content-type/source contracts. Risks include misleading intent classification, stale SERP data, vendor lock-in, unlicensed scraping and paid-tier surprises. Provider selection is a separate documented decision.

---

## Phase 3 — Deep analysis and research intelligence

### Outcome
A structured, auditable research dossier that separates evidence from suggestions and supports informed editorial decisions.

### User workflow
The editor starts analysis for an approved target. The system gathers permitted sources, extracts structured observations, organizes candidate facts/questions/entities, and presents an evidence ledger for review. The editor can verify, reject or annotate each item.

### Detailed work packages
- Define research job states only when asynchronous provider work is needed: queued, running, partially complete, completed, failed, cancelled and expired. Include idempotency, retry limits and progress reporting.
- Define source acquisition adapters and strict fetch boundaries. Any crawler requires SSRF protections, DNS/IP validation, redirect revalidation, response-size/time limits, MIME checks, decompression limits, robots/terms review, rate limits and safe HTML parsing.
- Extract source title, headings, publication/update dates where reliable, key topics, entities, questions and candidate factual claims.
- Keep source snapshots/metadata and extracted observations linked to original URL, retrieval time, parser/provider version and source status.
- Build an evidence ledger: claim, supporting passage/reference, source, retrieval date, verification state, reviewer and relation to brief/outline section.
- Separate first-party HaGeez catalog facts from external competitor observations, provider metrics, AI-generated hypotheses and editor conclusions.
- Add community-source adapters only after access, terms, privacy and retention review; do not bypass logins or access controls.
- Support partial results and allow an editor to continue if one source fails.

### Architecture and operations
Use bounded worker execution and queue infrastructure only when justified. Keep extraction deterministic where possible and AI summarization replaceable. Track job duration, provider errors, parse failures, source counts and cost/usage without logging secrets or unnecessary personal data.

### Security and failure cases
Treat external HTML and model output as untrusted. Defend against prompt injection in retrieved pages; do not follow instructions embedded in source content. Handle duplicate URLs, canonical redirects, inaccessible pages, paywalls, malformed encodings, copyright-sensitive text and source deletion.

### Tests and exit criteria
Security fixtures cover private IPs, redirects, DNS rebinding assumptions, oversized responses and malicious HTML if fetching is enabled. Parser fixtures cover malformed pages and missing fields. Provenance is retained for every extracted claim. No unsupported fact is promoted to verified. Manual evidence workflows continue during provider outages.

### Dependencies and risks
Depends on Phase 2 target/intent decision and Phase 1 source contracts. This phase is blocked on an approved compliant acquisition strategy if live crawling is required. Main risks: SSRF, copyright/terms violations, prompt injection, hallucinated facts and operational cost.

---

## Phase 4 — Competitor research, outline intelligence and content strategy

### Outcome
An evidence-backed, differentiated and editor-approved content plan tailored to the selected HaGeez content type.

### User workflow
The editor reviews competitor/source structures, common audience needs, evidence gaps and unique opportunities; then creates, edits, orders and approves a structured outline.

### Detailed work packages
- Normalize accessible competitor page structures into title, heading hierarchy, content type, date and source metadata.
- Compare recurring topics and questions without assuming frequency equals importance.
- Identify gaps using the evidence ledger, customer/audience questions, community pain points and HaGeez's own expertise/catalog.
- Apply the original 70/30 principle: cover essential expectations while reserving meaningful space for original insight, examples and distinct value.
- Generate templates for article, product page, KDP book description, digital download landing page, category/collection page and future types.
- Attach sources and evidence to individual outline sections and claims.
- Provide editor controls to add, remove, rename, reorder, merge and split sections; save versions and rationale.
- Validate outline completeness against intent and content type; identify unsupported or redundant sections.
- Prevent copying competitor wording; use structural observations and short necessary references only.

### Architecture and data boundaries
Outline versions are owned by the research project and are not published content. Each section has a stable identity, order, heading level, purpose, evidence references and optional editor notes. Approval is a state transition with author and timestamp.

### Tests and exit criteria
Test stable section identity after reordering, version comparison, missing-source references, duplicate headings, unsupported claims and content-type-specific required sections. Approved outline is reproducible and traceable to evidence. No external content is copied into a HaGeez draft without editor review.

### Dependencies and risks
Depends on Phase 3 research dossier and Phase 2 intent. Risks include competitor bias, generic AI outlines, untraceable claims and outline drift. The editor remains the decision-maker.

---

## Phase 5 — Professional content editor and AI writing assistant

### Outcome
Context-aware writing assistance integrated into existing HaGeez authoring workflows, without introducing a parallel CMS.

### User workflow
The editor opens the existing authoring surface for the target record, selects an approved brief/outline, requests help for a section or selected text, reviews a proposed change, and accepts or rejects it.

### Detailed work packages
- Map each content type to its current system of record and editor: native Blog CMS for blog posts; existing product/book/download/category workflows for other types.
- Define writing actions: draft from approved outline, answer-first section, rewrite, expand, shorten, clarify, tone adjustment, metadata/social copy and language-specific assistance.
- Scope brand knowledge by business, content type, audience, language, voice and editorial instructions; support user overrides without silently changing global settings.
- Define model/provider adapters and prompt/version tracking; keep API keys server-side and evaluate free-tier limits before selection.
- Require structured output matching the target content format. Validate before rendering or applying.
- Provide preview/diff, accept/reject, undo/recovery, version history and clear AI provenance.
- Preserve Portable Text and any existing rich content formats; test links, images, tables, embeds, product references and media.
- Add locale/language handling and explicit human review for sacred, doctrinal or factual religious content; AI must not casually rewrite authoritative religious source text.
- Avoid whole-document replacement when a localized section operation is possible.

### Architecture and data boundaries
The AI service proposes content changes; the existing editor remains authoritative. Separate generation request, model/provider/version, source context, proposed patch and accepted revision. Do not persist a change until editor acceptance.

### Security and failure cases
Treat prompts, retrieved context and model output as untrusted. Prevent cross-project data leakage, enforce editor authorization, limit input/output size, protect provider secrets and handle malformed JSON, refusal, timeout, partial output and provider quota exhaustion. Do not send sensitive user data to providers without a reviewed policy.

### Tests and exit criteria
Golden fixtures validate output shape and language handling. Regression tests prove formatting/media/link preservation. Tests cover rejected edits, undo, concurrent edits, malformed output and provider outage. Existing preview/publish parity remains intact. No AI change is silently saved or published.

### Dependencies and risks
Depends on approved briefs/outlines from Phases 1–4 and confirmed editor integration points. Risks include format corruption, poor Amharic/Ge'ez quality, hallucinations, provider cost and accidental overwrite.

---

## Phase 6 — SEO entity intelligence and AI-search fact engine

### Outcome
Transparent diagnostics distinguish topical coverage from factual support and let editors inspect the evidence behind each recommendation.

### User workflow
The editor selects a draft or brief and sees entity/topic coverage, evidence-backed fact coverage, unsupported claims and structural diagnostics. Each item links to the relevant text and source.

### Detailed work packages
- Define content-type-aware entity taxonomy and relevance rules. A product page, book listing and article must not be scored by identical entity expectations.
- Extract candidate entities from approved sources and HaGeez first-party records; preserve canonical entity labels and aliases.
- Track entity presence in title, headings, body, metadata and structured data where meaningful, without encouraging unnatural repetition.
- Build a fact ledger with claim, evidence, source, retrieval date, verification state, content location and reviewer.
- Separate factual support from semantic similarity. Embeddings may identify candidate topical matches but cannot prove truth or entailment.
- Evaluate contradiction/entailment checks against curated human-reviewed fixtures before showing them as useful signals.
- Version scoring formulas and expose inputs, weights, confidence, missing data and limitations.
- Keep SEO readiness and AI-search readiness as separate diagnostic dimensions; any aggregate score must be explainable and must not imply ranking or citation guarantees.
- Provide a clear route from diagnostic item to source and editor text.

### Tests and exit criteria
Fixtures cover alias resolution, irrelevant entity matches, unsupported claims, contradictory evidence, stale sources and multilingual text. Score calculations are deterministic for a fixed input/version. Editors can inspect every source and formula. No fabricated citation or fact is displayed.

### Dependencies and risks
Depends on source/evidence model and content editor integration. Risks include false confidence, semantic false positives, language-model bias and misleading composite scores. Human verification remains mandatory for consequential claims.

---

## Phase 7 — Diff-based Auto-Optimize agent

### Outcome
A controlled assistant that proposes precise, evidence-based improvements while preserving author intent and document integrity.

### User workflow
The editor selects a diagnostic issue or optimization goal. The agent proposes one or more localized changes with rationale and evidence. The editor inspects a side-by-side diff and accepts or rejects each change.

### Detailed work packages
- Convert diagnostics into prioritized actions with severity, rationale, supporting evidence and expected effect stated as a hypothesis, not a guarantee.
- Define a structured patch format anchored to stable document node/section IDs rather than raw offsets alone.
- Generate minimal AST-aware changes; preserve rich-text marks, links, media, tables, embeds, citations and content references.
- Detect stale base revisions and conflicts before applying a patch.
- Provide per-change accept/reject, grouped review, undo and rollback to a prior accepted revision.
- Record before/after snapshots, model/provider/prompt version, rationale, user decision and timestamp.
- Add idempotency and loop detection so the agent does not repeatedly rewrite the same text.
- Require explicit editor confirmation before persistence; publishing remains a separate action.

### Tests and exit criteria
Property/regression tests prove unaffected nodes remain unchanged. Test malformed patches, overlapping edits, concurrent revisions, partial failures, retries, undo/rollback and repeated optimization loops. No automatic publish, no silent save, no lost media/formatting and no unsupported factual additions.

### Dependencies and risks
Depends on Phase 5 structured editing and Phase 6 diagnostics. Risks include destructive edits, oscillating optimization, voice loss and fabricated claims. Limit patch scope and default to editor review.

---

## Phase 8 — Bidirectional internal linking

### Outcome
Editors can discover relevant outgoing and incoming link opportunities across the whole eligible HaGeez catalog.

### User workflow
For a selected content item, the editor sees suggested links to relevant public records and existing records that could link back. Each suggestion shows exact source, target, URL, anchor, context and rationale; editor approves any write-back.

### Detailed work packages
- Inventory eligible public URLs and content records across blog, products, books, downloads and category/collection pages.
- Define index freshness, canonical URL resolution, locale, visibility and publication eligibility.
- Build deterministic lexical/category relationship baseline before adopting embeddings. Evaluate embeddings only if measurable quality justifies cost and runtime complexity.
- Generate outgoing suggestions from current content and incoming opportunities from other records.
- Score relevance using explainable features and content-type constraints; suppress duplicates, self-links and circular low-value patterns.
- Verify target status, canonical destination, access visibility and redirect behavior before recommending.
- Route approved edits through each existing editor/API contract; do not mutate content through a new generic write path.
- Track suggestion, approval, rejection, application result and subsequent target changes.

### Tests and exit criteria
Fixtures cover stale index entries, deleted/unpublished targets, private records, redirects, canonical changes, duplicate links, locale mismatch and authorization. Every recommendation resolves to a verified eligible destination. No live content changes without approval.

### Dependencies and risks
Depends on stable canonical URLs and editor write-back contracts. Risks include broken links, stale indexes, relevance spam and accidental private URL exposure.

---

## Phase 9 — Pre-publish quality assurance

### Outcome
A reliable, explainable pre-publish report for each supported content type.

### User workflow
The editor runs checks on a draft/preview and receives severity-ranked findings with evidence, affected location and actionable fix guidance. The editor can rerun checks after changes.

### Detailed work packages
- Define a versioned QA rule registry by content type.
- Validate title/meta description, canonical, robots/indexation, Open Graph/social metadata and structured data against actual visible content.
- Check heading hierarchy, links, image availability/alt text, mobile rendering, accessibility basics and page performance signals where measurable.
- Check evidence links, source freshness, citation integrity and unsupported factual claims.
- Provide readability estimates with named method and language limitations; do not impose a single English readability formula on Amharic/Ge'ez.
- Add plagiarism checking only after a real licensed provider and acceptable data policy are approved; otherwise report unavailable.
- Label AI-extractability advice as heuristic, not a guaranteed outcome.
- Define which findings are blocking, warning or informational through explicit publishing policy; avoid arbitrary hard blocks.
- Preserve preview/published rendering parity and record the QA rule-set version.

### Tests and exit criteria
Test schema against visible content, missing metadata, invalid canonical, broken links, missing alt text, accessibility findings and stale citations. No fabricated plagiarism or AI-readability result. Critical blocking behavior is documented and tested. Existing publish route remains functional.

### Dependencies and risks
Depends on Phases 5–8 and current SEO/rendering helpers. Risks include false blocking, inaccurate language scoring, schema drift and paid-checker privacy exposure.

---

## Phase 10 — Publishing, export and distribution

### Outcome
Approved content moves through existing HaGeez publishing channels, with useful export and distribution support but no duplicate publishing system.

### User workflow
The editor reviews QA, opens the existing editor/publishing route, confirms the intended action and receives a clear result. Export/social drafts are generated separately and remain editable.

### Detailed work packages
- Map each content type to its existing publish/update lifecycle and permission model.
- For blog, hand off to native Blog CMS; for products/books/downloads/categories, use existing editing and publishing contracts.
- Define safe handoff payloads that include approved brief/outline/content and metadata without overwriting unrelated fields.
- Generate metadata/schema and social copy appropriate to content type and platform; validate against real HaGeez facts.
- Provide rich-text/Markdown/HTML exports only where the source format can be converted without material loss; document unsupported blocks.
- Add explicit confirmation, idempotency and audit record for publish/export operations.
- Evaluate external CMS integrations only after real user demand, provider security review and free-tier/cost assessment.

### Tests and exit criteria
Test permission failures, duplicate submission, partial publish failure, export fidelity, unsupported rich blocks, metadata accuracy and preview/published parity. No action runs without explicit editor intent. Existing catalog and checkout data remain unchanged.

### Dependencies and risks
Depends on approved editor changes and QA policy. Risks include accidental overwrites, duplicate publishing, broken formatting and inconsistent preview/live output.

---

## Phase 11 — Post-publish monitoring and content refresh

### Outcome
Editors receive evidence-based performance and refresh recommendations from authorized first-party analytics.

### User workflow
An authorized owner connects a Search Console property, selects eligible HaGeez URLs and reviews timestamped performance trends. The system creates refresh recommendations, not automatic edits.

### Detailed work packages
- Define Google Search Console OAuth scopes, property ownership checks, consent, token storage/rotation, revocation and least-privilege access.
- Map Search Console URLs to canonical HaGeez content records and track property/URL scope.
- Store timestamped impressions, clicks, query data and average position with source, dimensions, sampling/aggregation notes and retrieval window.
- Build comparisons over meaningful periods, retaining the original 30/60/90-day review concept where data volume supports it.
- Detect performance changes with minimum sample thresholds and seasonality caveats; avoid overreacting to noise.
- Track SERP/source changes only where an approved provider is available.
- Create refresh tasks with evidence, priority, affected sections and recommended review date.
- Reopen content in the existing editor; no automatic content change or republish.
- Define scheduled-job observability, retry, quota handling and data retention before enabling recurring sync.

### Tests and exit criteria
Test OAuth denial/revocation, wrong property, URL mapping, missing data, quota exhaustion, partial sync and time-window calculations. Every metric shows source, timestamp, property and scope. No ranking guarantee and no automatic edits. Scheduled jobs require reviewed operational controls.

### Dependencies and risks
Depends on published canonical URLs and explicit Search Console authorization. Risks include overbroad OAuth scopes, token exposure, noisy metrics and quota limits.

---

## Phase 12 — Advanced differentiation and commercial readiness

### Outcome
A differentiated, reliable product whose advanced capabilities are justified by user value and operational evidence.

### Detailed work packages
- Add community-signal research only for sources whose access methods, terms, privacy and retention have been reviewed.
- Build evidence/media discovery for relevant examples, charts and video references with attribution and reuse-rights checks.
- Add hook/angle generation using editorial presets, audience context and evidence-backed differentiation.
- Expand content-type templates and persistent brand knowledge with versioning, ownership and scoped access.
- Instrument feature adoption, editor acceptance/rejection, time-to-completion, quality feedback, provider failures and cost per workflow.
- Perform reliability, performance, accessibility, security, privacy and data-retention hardening.
- Evaluate team workflows only after role/ownership design and actual usage evidence.
- Evaluate monetization only after validated demand, operating-cost analysis, support burden and free-tier alternatives; no paid dependency by default.
- Document incident response, provider fallback, support, data export/deletion and operational ownership.

### Tests and exit criteria
Each advanced feature has a measurable hypothesis and user-value metric. Provider cost and terms are transparent. Privacy/security/accessibility gates pass. Support and incident procedures exist. Commercial decisions are evidence-based and do not compromise the free-first principle.

### Dependencies and risks
Depends on stable core workflow and actual adoption evidence from earlier phases. Risks include premature complexity, unbounded provider costs, terms violations and monetization before product-market evidence.

---

## Cross-phase architecture and release requirements

### Content-type consistency
All phases must use the same content-type identity and existing HaGeez record references. A feature may have type-specific behavior, but it must not create a parallel product/book/download/blog/category system.

### Data provenance
Every external metric, extracted fact, AI suggestion and editor decision must be distinguishable. Store source/provider/version/timestamp where applicable. Never convert a model suggestion into an observed fact without verification.

### Security and privacy
Use least privilege, server-side authorization, RLS, secret isolation, input validation, rate limits, safe logging and data minimization. Treat external pages and model output as untrusted. Review OAuth scopes and third-party data handling before connection.

### Cloudflare/runtime compatibility
Validate application and Worker bundles. Prefer Web APIs and supported runtime features in Worker code. Do not introduce Node-only dependencies into Worker execution paths without verified compatibility.

### Database and deployment safety
Feature SQL and isolated tests do not equal a production migration. Preserve existing migration history. Any baseline reconstruction, migration, permission change, production data operation, secret change or deployment requires a reviewed plan and explicit user authorization.

### Standard verification matrix
For each affected area, select and record applicable checks:
- Unit tests for pure logic and transformations.
- Integration tests for API, persistence and provider adapters.
- RLS/role tests for anonymous, customer, editor, admin and service-role boundaries as applicable.
- Security tests for input validation, SSRF, prompt injection, secret exposure, abuse and authorization.
- Regression tests for blog, merch, books, downloads, categories, storefront, checkout and publishing where touched.
- Accessibility, keyboard and responsive checks for UI changes.
- TypeScript, lint, application build and Cloudflare Worker build.
- Exact-head GitHub Actions results and non-production runtime acceptance.
- Migration review, rollback/forward plan and explicit release authorization when schema changes are involved.

## Phase completion record

For every phase, the project-control file must record: phase status; work packages completed; evidence and test results; exact branch/commit/PR; deferred items; open defects/risks; database/deployment impact; approval gates; and one next action. Status values are **Not started**, **In progress**, **Blocked**, **Ready for review**, and **Accepted**. Only verified evidence may move a phase to Accepted.


## Cross-phase execution addendum — milestone efficiency without quality reduction

This addendum applies to all 13 phases and supplements, rather than replaces, each phase's detailed work packages, dependencies, security obligations and exit criteria.

### A. Work-package dependency gates

For every proposed work package, record whether each dependency is:
1. **Hard:** blocks implementation until resolved.
2. **Contract-level:** permits isolated implementation against a typed interface and fixtures, but blocks integration until the production contract is verified.
3. **Release-only:** permits implementation and non-production verification, but blocks merge/deployment/production use.
4. **Independent:** does not materially constrain the work package.

Never convert an unrelated blocker into a phase-wide stop. Equally, never label a hard dependency as independent to accelerate delivery.

### B. Parallel execution model

Maintain a Phase 1A closure lane for authenticated acceptance, schema/migration provenance and security review. In parallel, advance only later-phase work that can be isolated from unaccepted Phase 1A runtime contracts. Initial Phase 2 work should emphasize deterministic intent classification, query normalization, content-type compatibility rules and keyword grouping using explicit fixtures. Do not introduce paid SERP APIs, arbitrary URL fetching, new production tables or service-role access as shortcuts.

Where multiple lanes are active, assign one primary implementation milestone and keep other lanes read-only or strictly non-conflicting. Avoid simultaneous edits to shared types, database contracts, navigation and common components.

### C. Milestone definition of done

A scoped milestone must include:
- traced requirements and explicit non-goals;
- verified source-code and architecture assumptions;
- documented interfaces, ownership and trust boundaries;
- complete behavior for success, empty, invalid, unavailable and recoverable-failure states;
- tests proportionate to risk, including malformed and boundary inputs;
- regression coverage for affected catalog types and existing systems;
- accessibility/responsive checks for user-facing changes;
- Cloudflare/OpenNext compatibility where runtime code is affected;
- exact-head CI and full diff review;
- updated status, evidence and next action.

Code present, a passing unit test, or green CI alone does not satisfy a phase's full exit criteria.

### D. Efficient engineering cadence

1. Read mandatory project docs and relevant code once at the start of a workstream; do not repeatedly re-read unchanged material.
2. Batch domain logic, interface and directly related tests into one coherent implementation.
3. Run focused checks after the complete slice is assembled, not after every tiny edit.
4. Run exact-head CI after the implementation is stable; rerun only after a changed head or a meaningful failure correction.
5. Keep production security, database migration, provider credentials/billing and deployment changes in separate explicit approval gates.
6. Update handover/roadmap documents at milestone boundaries with exact commit, PR, test and CI evidence.

### E. Phase 2 first independent candidate

The first candidate is a provider-neutral intent-analysis domain slice: normalize and validate query context, classify informational/navigational/commercial-investigation/transactional/mixed intent with explainable evidence, and expose deterministic confidence/ambiguity rather than pretending heuristics are SERP facts. Add tests for mixed/ambiguous intents, locale/content-type differences, missing evidence and invalid input. This is a candidate, not a claim of implementation; confirm current source structure and avoid duplicating existing helpers before coding.


## Phase 2 milestone update — 2026-12-30

- P2.1 intent-domain implementation is in PR #122, head `f0e959cfa57c0311a82059e216acb2f8e8c4b03d`; exact-head CI run #52703048870 passed 5/5.
- P2.2 content-type fit and keyword clustering is in PR #123, current head `de6fcb4e257de67b267e41f290cfd99b85f751f1`, stacked on PR #122. Run #52715443677 failed on the preceding head because a test expected a Jaccard score of 0.5 where the fixture's actual score is 0.4. The test expectation is corrected in the current head; exact-head CI has not yet been obtained. P2.2 is not CI-verified.
- P2.2 remains a pure provider-neutral domain slice over the six Phase 1A content types. It does not claim lexical similarity proves shared search intent and adds no metrics, provider, database, UI, migration or paid API.
- P2.3 evidence/metric provenance is in draft PR #124, branch `feat/phase-2-keyword-evidence-core`, head `87f5842df6db68eeb4abed3c33267701b5b9da39`, based directly on main to keep it independent of P2.2. It adds typed evidence and metric records plus validation for provenance, timestamp, locale/market/device, URL safety and unavailable/estimated/provider-reported states. Tests are authored; no exact-head CI run is yet visible.
- P2.3 does not fetch URLs, estimate metrics, verify provider claims, persist data or select a provider. Manual-first records must remain useful without paid APIs.
- Next action: exact-head CI for corrected P2.2; then full diff and CI review of P2.3. Do not merge, deploy or change production database/security state.


## Phase 2 milestone update — P2.3 and P2.4 (2026-12-30)

### P2.3 — keyword evidence and metric provenance
- Implemented in PR #124, current head `9edfb598ad0f20144bf97e265ddd495b26c2d325`.
- Exact-head CI run #52719629054 passed all five jobs.
- Evidence and metric records retain provenance, source/provider/reviewer identity, time, locale, market, device and explicit availability/estimation status. Calendar-date validation rejects impossible dates.
- No fetch, crawler, provider integration, persistence, database, UI or paid dependency. PR remains draft/open and unmerged pending review/authorization.

### P2.4 — manual-first SERP observation records
- Implemented in draft PR #125, branch `feat/phase-2-serp-observation-core`, current head at this checkpoint `5fff73864caa29a7b243e0ddfd87cf0c7faa96e2`.
- Defines provider-neutral observation records for query, locale, market, device, observed time, source/provider, result position/type, title, optional URL/domain, short snippet and verification/reviewer provenance.
- Validation and focused tests cover unsafe URLs, missing provenance, scoped context, result-position/text limits and invalid calendar dates.
- Exact-head CI has not yet been confirmed. Do not mark P2.4 accepted or CI-verified until all required jobs pass and the full diff is reviewed.
- No live search integration, URL fetching, crawler, metrics inference, persistence, database, UI, background job or paid provider.

### P2.4 exit boundary
The domain record is only an observation container. Any later comparison or summary must first establish comparable query, locale, market, device, result-type and capture-time context; preserve source references; disclose missing observations; and avoid implying causal ranking changes from snapshots. Provider acquisition and crawling remain separate approval and security work packages.

## Phase 2 implementation checkpoint — P2.6 domain (2026-12-31)

PR [#129](https://github.com/beteh2121-prog/hageez/pull/129) implements the deterministic pre-writing decision domain at exact head `be064a0ca63c9339994b93de35c7d48906d0827d`. Exact-head CI run [#52950430365](https://github.com/beteh2121-prog/hageez/actions/runs/52950430365) passed all five required jobs. The implementation preserves editor override/rationale and explicitly does not auto-select “stop”. Runtime validation covers supported intent, confidence, content-fit and evidence-readiness values, malformed timestamps, non-object records and override consistency.

This does **not** complete Phase 2. The user-facing workflow, explainable intent/evidence display, related terms/questions, manual-only fallback, unsupported locale, missing metrics, provider outage/quota exhaustion and partial response handling remain to be integrated/tested against the existing HaGeez editor and Phase 1A contracts.

**Next action:** inspect the current research workspace and content-brief UI alongside Phase 2 domain types, then implement a narrowly scoped editor-facing integration without creating a duplicate CMS or prematurely adding provider/persistence infrastructure. Phase 1A authenticated acceptance and production schema/migration provenance remain separate gates.


## Phase 2 editor-integration contract — design checkpoint (2026-12-31)

The Phase 1A workspace and Phase 2 domain modules have been inspected together. The following contract is the implementation boundary for the editor-facing workflow; it is deliberately additive and does not alter the existing brief or catalog models.

### 1. Keep the two confidence concepts distinct

- Existing `seo_content_briefs.intent_confidence` (`not_assessed | low | medium | high`) remains the editor-entered assessment attached to the saved brief.
- Phase 2 `SearchIntentAnalysis.confidence` (`none | low | moderate | high`) remains the confidence of the deterministic heuristic classification.
- Display both with explicit labels when both are available. Never copy one into the other's field, silently map `medium` to `moderate`, or treat the editor's confidence as proof of analyzer accuracy.
- Search intent is a separate typed Phase 2 result (`informational`, `navigational`, `commercial-investigation`, `transactional`, `mixed`, `unclear`); the existing free-text `search_intent` remains editorial notes and is not parsed as an enum.

### 2. Derive recommendations only from explicit inputs

- Use the project's primary keyword when present; otherwise use its topic as the query passed to `analyzeSearchIntent`, together with the saved locale.
- Reuse the existing six-value Phase 1A content-type contract and `assessContentTypeFit`; do not create a second content-type taxonomy.
- Evidence readiness (`not_reviewed | insufficient | conflicting | adequate`) must be explicitly selected or reviewed by the editor. Do not infer it from source count, source URLs, or the presence of excerpts.
- Pass the resulting intent, analyzer confidence, content-type fit and editor-assessed evidence readiness to the existing `recommendPrewritingAction` domain function.
- Recommendations remain guidance. The editor selects the actual action, including `stop`; an override requires an explanation. Unsupported locales remain `unclear`/`none` and must be disclosed, not force-classified.

### 3. Persist decisions as auditable records, not brief metadata

- Do not overload `seo_content_briefs.metadata_recommendations` or unrelated brief fields.
- Proposed persistence boundary: a separate append-only `seo_pre_writing_decisions` record linked to `seo_research_projects` (and optionally the current brief). Preserve query/content-type/locale context, intent and analyzer confidence, fit, editor-assessed evidence readiness, recommended and selected actions, rationale, override reason, actor and decision timestamp.
- A later decision supersedes an earlier one by creating a new record; it does not silently rewrite decision history. Read/insert authorization must follow the existing editor/admin RLS boundary, and the authenticated actor must match `auth.uid()`. The database should own the authoritative timestamp.
- This is a design proposal, not an applied schema. The exact table shape, RLS policies, grants, indexes, immutable-history behavior and isolated PostgreSQL tests must be reviewed before SQL is added. No production migration is authorized.

### 4. UI integration boundary

- Integrate into the existing `/admin/seo-research` workspace and selected project's brief panel. Do not create another CMS, editor, project workspace or publishing path.
- Keep manual-only operation complete: editor-entered topic, keyword, source notes and evidence assessment must work with no provider configured.
- Show heuristic limitations, evidence provenance, missing metrics and unsupported-locale state. No numeric metric is fabricated.
- Handle unavailable/partial provider data without blocking manual work. Provider selection, credentials, crawling and paid services remain outside this work package.
- Saving a decision is an explicit editor action. It does not mutate a product, book, download, category or blog post and does not publish content.

### 5. Acceptance tests for the integration slice

Cover all six content types; blank keyword fallback to topic; unsupported locale; ambiguous/mixed intent; distinct editor/analyzer confidence labels; every evidence-readiness state; all recommended and editor-overridden actions; required rationale/override reason; authenticated actor and server timestamp; decision history; denied customer/anonymous access; missing metrics; and manual operation with no provider. Keep mocked UI tests distinct from real authenticated browser acceptance.

**Next implementation unit:** build the typed UI-to-domain adapter and editor-facing decision controls against the existing workspace. Keep persistence behind the separately reviewed append-only table contract; do not add schema or provider code in the same unreviewed step.


## 2026-12-31 — Editor-facing pre-writing workflow slice

The existing Phase 1A research workspace has a new Phase 2 pre-writing decision panel in PR #133. It uses the deterministic intent analyzer and existing six-value content-type fit contract. The panel displays the analyzed query, intent hypothesis, analyzer confidence, rule signals and explanation, content-type fit, explicit evidence-readiness input, recommended action and editor-selected action. Editor confidence in the existing content brief remains separately labeled.

An editor must provide rationale; an override also requires a reason. The current UI prepares a session-local decision record only and clearly states that it is not saved to audit history. Durable persistence is intentionally deferred pending a separate append-only schema/RLS design and isolated database tests.

- PR #133 head: `60a3e516d04c98f3cd593b683bcf8a2a1c574d79`, stacked on PR #118.
- Exact-head CI run #52960251765 (temporary validation PR #134) was queued at the checkpoint. Run #52960098696 is for the prior head and does not validate this revision.
- Previous adapter test run #52959513775 failed because one test expected `high` while the deterministic analyzer correctly returned `moderate`; the assertion was corrected and a new adapter run #52959941683 is in progress.

The UI is manual-first and makes no live SERP or metric claims. Related-term/question UI, durable decision history, provider failure states and complete Phase 2 exit acceptance remain unfinished. Phase 1A acceptance and production migration provenance are still separate release gates. No production SQL, merge or deployment occurred.

**Next:** verify exact-head CI, then proceed to a separately reviewed append-only persistence design and isolated test-project validation. Do not add production database changes.


## 2026-12-31 — Decision-history design checkpoint

The separate persistence contract is documented in [AI_PRODUCT_DECISION_HISTORY_DATA_CONTRACT.md](./AI_PRODUCT_DECISION_HISTORY_DATA_CONTRACT.md). It preserves the existing brief confidence semantics and proposes a separate append-only decision table. Actor/time are database-owned; project and evidence context are immutable snapshots; app roles receive SELECT/INSERT only; editor/admin access is controlled by existing editorial RLS helper. No migration has been executed.

The isolated test project has been inspected read-only: three known test migrations, three SEO workspace tables with RLS, expected policies/triggers/grants, and no decision table. Its minimal profiles schema is a test fixture, not the production profile contract. The existing authenticated-executable `is_blog_editor()` advisor warning is unchanged.

PR #133's first exact-head run failed because of a backward-incompatible label casing change and native required-field validation preventing the custom override handler from running. Both were corrected in head `7142089febf3618e500e94b7c4a1eb87b8f1f618`; run #52960724257 is the next exact-head validation. PR #131's adapter slice passed all five CI jobs at head `a71d595323c9fb3d3606ef3cdaf273f0194b8085` in run #52959941683.

**Next implementation unit:** add the decision table SQL and comprehensive RLS/immutability/snapshot tests to the existing `supabase/sql/` and `supabase/tests/` convention. First run in CI's disposable PostgreSQL fixture, then validate in the isolated Supabase test project. No production SQL or migration-history reconstruction.


## 2026-12-31 — P2.7 CI closure and P2.8 persistence test foundation (historical checkpoint; superseded)

### P2.7 editor workflow — exact-head CI verified
PR #133 is open/draft/unmerged at `eae17f3a16f8747f6982d9917fc3c658e009fe8a`. Exact-head run [#52961125458](https://github.com/beteh2121-prog/hageez/actions/runs/52961125458) passed all five required jobs, including the full application/Cloudflare Worker build. The panel remains manual-first and session-local; it does not yet persist a decision. The existing editor confidence field remains semantically separate from heuristic analyzer confidence.

### P2.8 append-only decision-history foundation — CI pending final build
PR #135 is open/draft/unmerged at `2535fb9f231db1488e688a9a6788d918347b1ec4`. Exact-head run [#52961346402](https://github.com/beteh2121-prog/hageez/actions/runs/52961346402) has passed RLS, lint/TypeScript, unit tests and isolated B2 Worker build. Full Build verification remains in progress; do not mark the work package CI-verified until completion.

The test-only SQL artifact defines `seo_prewrite_decisions` as an append-only event record with project/intent/evidence snapshots, analyzer version, recommendation, selected action, rationale and override reason. Actor and timestamp are database-assigned. RLS restricts SELECT/INSERT to editorial users; app roles receive no update/delete/truncate grants, and a defensive trigger rejects mutation. Project deletion does not cascade into history.

The disposable PostgreSQL CI suite passed the new RLS/immutability tests. This is not yet validation against the connected isolated Supabase test project. Do not apply the artifact to production or treat it as a production migration.

### Next acceptance sequence
1. Finish exact-head PR #135 build verification.
2. Review and apply the SQL only to isolated test project `bqqyypubmndfvonortbr`; inspect effective grants, RLS policies, trigger behavior, indexes and deletion retention.
3. Add durable save/reload to the existing editor panel, with explicit pending/success/error states and visible decision history; do not silently save or publish content.
4. Test duplicate submissions, retry behavior, stale project/evidence context, authorization denial, database failure and refresh/reload.
5. Continue the Phase 2 exit matrix, including all six content types, unsupported locales, ambiguous intent, related terms/questions, missing metrics and manual-only operation. Provider outage/quota/partial-response tests apply only after a real provider is selected.

Phase 2 remains incomplete. Phase 1A authenticated non-production browser acceptance and production schema/migration provenance remain separate release gates.


## 2026-12-31 — P2.8 validation hardening follow-up

The append-only decision-history SQL received a second defensive review after the earlier CI run. Required project/intent JSON fields now reject JSON `null` using null-safe type checks; array type validation is separated from array-length checks; evidence items validate source UUIDs and parse capture/published dates; regression cases cover missing evidence fields, invalid timestamps and JSON-null required fields.

- Current PR #135 head: `940d77c72a2cd55a2fed4fa9533bbc2ac78f82d9`.
- Exact-head run [#52962956095](https://github.com/beteh2121-prog/hageez/actions/runs/52962956095) is still running; the Blog CMS RLS job has passed, while lint/TypeScript and the isolated B2 Worker build were in progress at the latest poll. Do not mark this head CI-verified until all five jobs pass.
- The prior docs PR #120 exact-head run [#52962164488](https://github.com/beteh2121-prog/hageez/actions/runs/52962164488) completed successfully (5/5).
- No SQL has been applied to either Supabase project. The isolated test project remains the next target only after exact-head CI passes and final schema review. Production remains untouched.


## 2026-12-31 — P2.8 append-only hardening and isolated-test readiness

- PR #135 latest head: `74b1ff5b0485eb305c8deb9215f452f50f96f191`; exact-head Actions run [#52963340983](https://github.com/beteh2121-prog/hageez/actions/runs/52963340983) is still in progress. At the latest check, Blog CMS RLS tests, lint/TypeScript and isolated B2 Worker build passed; unit tests were running. Full build verification has not yet appeared. Do not mark the head fully CI-verified.
- The append-only table now has a defensive BEFORE TRUNCATE trigger in addition to UPDATE/DELETE protection. A regression test attempts owner-level TRUNCATE and expects SQLSTATE 55000. Application roles still have no UPDATE, DELETE or TRUNCATE grants.
- Current SQL is a clean single-transaction script; the earlier duplicated-tail/syntax defect is no longer present. CI's PostgreSQL/RLS job passed on the current head, including the new truncate test.
- Read-only verification of isolated project `bqqyypubmndfvonortbr`: status ACTIVE_HEALTHY, PostgreSQL 17.12; Phase 1A research tables exist with RLS enabled and zero rows; three synthetic profile fixtures exist; `seo_prewrite_decisions` does not yet exist. This is the correct isolated target. No SQL has yet been applied.
- Next gate: finish all five exact-head checks. If green, apply the reviewed test-only SQL to the isolated project, then run role, RLS, grant, actor/timestamp, malformed snapshot, append-only and deletion-retention assertions. Only after isolated DB verification should the editor UI be connected to durable insert/history loading.
- PR #133 remains separately open/draft/unmerged with its P2.7 session-local editor workflow. No PR was merged; production Supabase `ppyvxclxdyyvtrmeklqq`, Cloudflare Worker and publishing state remain untouched.


## 2026-12-31 — P2.8 isolated acceptance and durable editor integration

### Verified schema and database behavior
- PR #135 remains open/draft/unmerged at `74b1ff5b0485eb305c8deb9215f452f50f96f191`; exact-head run [#52963340983](https://github.com/beteh2121-prog/hageez/actions/runs/52963340983) passed all five jobs.
- The isolated test project `bqqyypubmndfvonortbr` now contains `public.seo_prewrite_decisions` with RLS enabled, editor/admin SELECT and INSERT policies, client column-scoped insert grants, database-assigned actor/time, immutable UPDATE/DELETE/TRUNCATE triggers and history indexes.
- The final integration schema includes `submission_key uuid` with a unique constraint on `(project_id, submission_key)`. The client supplies one key per prepared draft and reuses it after an uncertain response. A unique conflict is resolved by selecting the already-committed event for the same project/key.
- Transactional isolated acceptance passed customer SELECT/INSERT denial, editor insertion, admin history visibility, malformed JSON/evidence rejection, DB actor/time assignment, project deletion with retained history, UPDATE/DELETE/TRUNCATE rejection and duplicate-key rejection. The transaction rolled back; the decision table and Phase 1A research tables contain zero rows. The isolated project's five current test migration records include two candidate hardening adjustments; the original decision-history artifact and pre-existing candidate table were not recorded as migrations.
- The existing `public.is_blog_editor()` authenticated-executable SECURITY DEFINER advisor warning remains tracked separately. It was not modified by this feature.

### P2.8 durable editor integration — exact-head CI verified (supersedes pending status)
- PR #137 is open/draft/unmerged, branch `feat/phase-2-prewriting-decision-history-persistence`, based on PR #133's editor branch. Current head: `bf242d2b92e03a094947394b00251045cff7722f`.
- Temporary validation PR #138 targets main only. Exact-head run [#52973901861](https://github.com/beteh2121-prog/hageez/actions/runs/52973901861) passed all five jobs.
- The implementation adds a typed snapshot serializer, explicit Save decision action, durable insert, newest-first history loading/display, database-returned actor/time and duplicate-request recovery. The insert payload excludes the database-owned ID, actor and timestamp. It does not mutate the brief, research project, catalog content or publishing state.
- Component tests cover snapshot serialization across all six content types, database save/reload, duplicate-response recovery, stale evidence-readiness invalidation, transient database failure/retry and RLS authorization denial.

### Remaining acceptance and phase exit gates
1. Finish exact-head PR #137 CI; inspect failures and rerun after corrections.
2. Verify stale project/evidence context resets, duplicate retries, network/database failure recovery, authorization denial and refresh/reload on the final head.
3. Manual related-term/question candidate capture is implemented in PR #139 with evidence snapshots and review status; automated keyword autocomplete/provider-generated suggestions remain deferred until a provider is selected and evidence-backed.
4. Cover unsupported locales, mixed/unclear intent, missing metrics, all six content types and manual-only behavior.
5. Provider quota/outage/partial-response behavior remains conditional on a real provider selection and approval.
6. Keep Phase 1A authenticated browser acceptance and production schema/migration provenance as independent release gates.

**Phase 2 remains In progress.** No PR has been merged, no production SQL/migration or deployment has occurred, and no paid provider has been selected.



## 2026-12-31 — P2.8 durable editor integration CI closure

This update supersedes the pending-CI status recorded in the preceding P2.8 integration checkpoint.

- PR #137 exact head is `419fe0b91ead1ec2d28f3cd36b35ca70c5e6b718`; it remains open/draft/unmerged and is based on PR #133 head `eae17f3a16f8747f6982d9917fc3c658e009fe8a`.
- Temporary validation PR #138 targets main only. Exact-head Actions run [#52965671902](https://github.com/beteh2121-prog/hageez/actions/runs/52965671902) completed successfully: all five jobs passed (lint/TypeScript, Blog CMS RLS, isolated B2 diagnostic Worker build, unit tests, Build verification).
- The existing editor now explicitly saves decision events, loads and displays immutable project history, and recovers a previously committed event when a retry returns a duplicate submission-key error. The UI uses the database-returned actor and timestamp; the client does not provide those fields.
- Tests cover the serializer, all six content types, explicit save/reload and duplicate-response recovery. The test-project table has the matching submission-key unique constraint and rollback acceptance has verified duplicate-key rejection.
- PR #135 remains the separate schema-foundation PR and does not yet contain the submission-key extension; PR #137's SQL artifact does. Do not conflate their exact contents.
- No PR was merged; no production SQL/migration, database change or deployment occurred. Phase 1A authenticated browser acceptance and production migration provenance remain separate gates.

### Next work package and acceptance
1. Review and test invalidation of decision drafts/history when the selected project or evidence changes, including stale async loads.
2. Add component tests for authorization denial and transient network/database failure, preserving the draft and safely retrying.
3. Rerun exact-head CI after changes and review the final diff.
4. Complete related-term/question requirements and the remaining Phase 2 exit matrix, keeping all provider-derived metrics unavailable unless a provider is explicitly selected and approved.

**Phase 2 remains In progress.** CI success verifies this head's automated checks; it does not imply PR acceptance, merge, production migration or deployment.


## 2026-12-31 — P2.8 expanded failure/stale-context tests (historical checkpoint; superseded below)

- PR #137 is open/draft/unmerged, stacked on PR #133, current head `bf242d2b92e03a094947394b00251045cff7722f`.
- Added component coverage for stale evidence-readiness invalidation, transient database failure with preserved draft/retry, and RLS authorization-denial handling. The earlier save/reload and duplicate-key recovery tests remain.
- Temporary validation PR #138 runs against main at the same exact head. Exact-head Actions run [#52973901861](https://github.com/beteh2121-prog/hageez/actions/runs/52973901861): Blog CMS RLS, lint/TypeScript, isolated B2 diagnostic Worker build and unit tests have passed; Build verification is still running. Do not report 5/5 until it completes.
- PR #120 documentation branch is at `40b90c0518b03a2425035ab8714e57ad054e05e2`; exact-head run #52973787832 has passed lint/TypeScript, Blog CMS RLS, isolated B2 Worker build and unit tests; Build verification is still running.
- Main remains `ca257b7721a91335a05c830a0720cd9487bac4ab`. No merge, production migration or deployment occurred.
- The original uploaded blueprint remains the product authority. The GitHub Markdown blueprint is a working reference and was previously confirmed not to be identical to the original upload; preserve the original requirements (including keyword autocomplete/metrics, SERP and competitor/AI-answer analysis, persistent brand knowledge, advanced editor/versioning, dual scoring, facts/citations, optimization, bidirectional linking, QA, export, GSC monitoring, community research, evidence/media discovery, hook generation and content-decay monitoring) in the 13-phase traceability. Do not silently narrow the product to the current research workspace.

### Next action
Finish exact-head PR #137 CI. If green, complete focused diff review and move to the remaining Phase 2 related-term/question and full acceptance work. Phase 2 remains In progress.


## 2026-12-31 — P2.8 expanded acceptance CI closure (supersedes pending checkpoint)

- PR #137 current head `bf242d2b92e03a094947394b00251045cff7722f`, stacked on PR #133 head `eae17f3a16f8747f6982d9917fc3c658e009fe8a`, remains open/draft/unmerged.
- Exact-head validation run [#52973901861](https://github.com/beteh2121-prog/hageez/actions/runs/52973901861) passed all five jobs: Blog CMS RLS, lint/TypeScript, isolated B2 diagnostic Worker build, unit tests and Build verification.
- New component tests cover invalidating a prepared decision after evidence-readiness changes, preserving the draft through a transient database failure and retry, and handling an RLS authorization denial without a false success. Save/reload and duplicate-key recovery remain covered.
- PR #137's seven changed files were reviewed. PR comments, review submissions and inline review threads are currently empty. PR #137's description now records the completed CI result. Temporary PR #138 also passed the same exact-head validation and remains validation-only; do not merge it.
- PR #135 remains a separate schema-foundation PR and its SQL does not include the idempotent submission-key extension. PR #137's SQL includes `submission_key` plus unique `(project_id, submission_key)`; the isolated test project has the matching column/constraint and duplicate-key rollback acceptance passed. Keep this distinction explicit.
- The docs branch was updated with this checkpoint; refresh its exact-head CI after the documentation commit. Main remains `ca257b7721a91335a05c830a0720cd9487bac4ab`. No merge, production SQL/migration or deployment occurred.

### Current Phase 2 next action
P2.8 durable decision-history integration is automated-CI verified, but PR acceptance and release gates remain open. The next feature work is the remaining Phase 2 related-term/question presentation and complete acceptance matrix, using existing manual-first keyword-planning/evidence domain contracts. Do not fabricate search-volume, difficulty, SERP, competitor or provider data. Keep Phase 1A authenticated-browser acceptance and production schema/migration provenance separate. Phase 2 remains In progress.


## 2026-12-31 — P2.9 manual related-term/question capture (current checkpoint)

- PR #139 is open/not-draft/mergeable, stacked on PR #137, at head `406bf6272f584d412c710664c5954d4e4a65cd5b`. Exact-head validation run [#52978624721](https://github.com/beteh2121-prog/hageez/actions/runs/52978624721) passed all five CI jobs: Blog CMS RLS, lint/TypeScript, isolated B2 diagnostic Worker build, unit tests and application/Cloudflare Worker build verification.
- PR #140 is a temporary validation-only PR against main at the same head; it must not be merged. PR #139 has no review comments, review submissions or inline threads at this checkpoint.
- The existing research workspace now supports manually entered related-term and question candidates, optional evidence URL/title snapshots, review status, removal and project-scoped loading. Project switches clear candidate form/list state and stale async results cannot be applied to a different project.
- The additive candidate SQL provides editor/admin RLS, column-scoped client grants, DB-assigned creator/updater/timestamps, normalized-text uniqueness, HTTP(S) host validation, project cascade behavior and audit-preserving updates. Tests cover RLS/provenance/duplicate/invalid-input/audit/admin-update/cascade cases. The isolated database tests ran in rollback transactions and left project/source/candidate/decision rows at zero.
- The candidate table pre-existed in the isolated test project without a matching migration-history entry. It was inspected rather than recreated. Two test-only migrations were recorded: `20261231134717_seo_research_candidate_normalization_trim` and `20261231135526_seo_research_candidate_evidence_host_validation`. The test project now has five migration records total; production project `ppyvxclxdyyvtrmeklqq` was not accessed.
- The full repository unit suite passed 31 test files / 204 tests. No React act warnings remained after the workspace project-switch test awaited candidate refresh.
- Manual candidate entries are not automated keyword suggestions and do not claim verified search intent. No search volume, difficulty, ranking, SERP or competitor data is fabricated. Automated autocomplete/provider-generated suggestions require a separately approved provider and evidence contract.

### Next work package — Phase 2 acceptance matrix
1. Exercise all six catalog content types through intent analysis, content-type fit, evidence readiness, decision persistence and candidate capture.
2. Test unsupported locales, ambiguous/mixed intent, empty or malformed queries, missing metrics, incomplete evidence and manual-only behavior.
3. Verify project/evidence change invalidation and refresh/reload behavior end-to-end in the existing workspace.
4. Keep provider outage/quota/partial-response cases conditional on a real provider selection; no paid provider is assumed.
5. Keep Phase 1A authenticated-browser acceptance and production schema/migration provenance as independent release gates.

**Phase 2 remains In progress.** PR #137 and PR #139 remain open/unmerged; no production SQL, merge, deployment or paid provider selection occurred.


## 2026-12-31 — P2.10 intent and keyword-planning acceptance coverage

PR #141 adds direct tests for the existing provider-neutral domain contracts without changing runtime behavior.

- Intent tests cover empty/punctuation-only queries, each supported English intent category, mixed intent, whole-phrase boundaries, explicit brand signals, Unicode compatibility normalization, locale normalization, unsupported locales and the no-invented-metrics limitation.
- Keyword-planning tests cover empty/invalid candidates, normalized duplicate handling, stable representative selection, lexical grouping versus distinct terms, threshold bounds and provenance preservation.
- Content-type fit tests assert the full matrix for all six HaGeez catalog types across informational, navigational, commercial-investigation, transactional, mixed and unclear intent states.
- Exact-head CI run [#52980486308](https://github.com/beteh2121-prog/hageez/actions/runs/52980486308) passed all five jobs at head `475c91904b47bf153446472d64277364ee265e12`. Full unit suite: 33 test files / 218 tests passed.
- PR #141 remains open/unmerged and is stacked on PR #139. Temporary validation PR #142 targets main only and must not be merged.

### Remaining Phase 2 integration acceptance
1. Exercise all six catalog content types through the full existing workspace, including intent, fit, evidence readiness, decision save/reload and candidate capture.
2. Verify project/evidence changes invalidate stale prepared decisions and candidate state; test refresh/reload and asynchronous request boundaries.
3. Test unsupported locales and manual-only behavior at the component/integration layer, not only in domain functions.
4. Keep automated keyword autocomplete, SERP metrics, search volume, difficulty and provider-generated question suggestions unavailable until a provider and provenance contract are explicitly selected.
5. Keep Phase 1A authenticated-browser acceptance and production schema/migration provenance as independent release gates.

**Phase 2 remains In progress.** No PR was merged and no production database, migration, deployment or paid provider was used.



## 2026-12-31 — P2.11 full-workspace integration acceptance (pending exact-head CI)

### Scope
Test the existing workspace without adding duplicate editors or publishing systems. The new test iterates through `blog_article`, `merchandise`, `book`, `ebook`, `digital_download` and `collection_category`. For each type it verifies project creation, manual deterministic intent, content-type fit, editor-controlled evidence readiness, immutable decision save, manual related-term capture and refresh/remount persistence.

### Evidence and status
- PR #143: `test/phase-2-workspace-integration-acceptance`, head `7fdf7d9339b368469b98340903ccdb17014d5571`, open/draft, stacked on PR #141.
- Temporary validation PR #144 targets main only and must not be merged.
- Exact-head Actions run #52981912109 is still in progress. Await all five jobs and review the exact diff before marking this work package complete.
- Test-only isolated Supabase project `bqqyypubmndfvonortbr`: candidate and decision-history tables present; five test migration records; candidate/project/source rows zero after rollback acceptance. Production `ppyvxclxdyyvtrmeklqq` remains untouched.

### Remaining acceptance
1. Confirm the new all-six-type workspace test passes in the full suite.
2. Add or verify project/evidence change invalidation, unsupported locale and manual-only behavior at integration level where not already covered.
3. Keep provider outage/quota/partial-response tests conditional on an explicitly selected provider.
4. Keep Phase 1A authenticated-browser acceptance and production schema/migration provenance as independent gates.

**Phase 2 remains In progress.** No merge, production SQL, deployment or paid provider selection occurred.


## 2026-12-31 — P2.11 evidence/project invalidation coverage update (current pending head)

- PR #143 remains open/draft and stacked on PR #141. Its current head is `716d8a9540066351a431bf293fc47f24c06facb4`; it extends the all-six-catalog workspace test with explicit assertions that adding a source invalidates a prepared decision and resets evidence readiness, and that switching projects clears the prepared decision and resets evidence readiness.
- The previous head `7fdf7d9339b368469b98340903ccdb17014d5571` passed all five jobs in run #52981912109 (33 test files / 219 tests). This result does not certify the newer head.
- Exact-head run #52982982279 for `716d8a9540066351a431bf293fc47f24c06facb4` is in progress. Blog CMS RLS, lint/TypeScript and isolated B2 Worker build have passed; unit tests are in progress; application/Cloudflare build is not yet complete. Do not mark the new head CI-verified until all five jobs pass.
- PR #144 validation-only branch was fast-forwarded to the same current head and targets main only; do not merge. PR #143 and #144 contain test-only changes.
- PR #120 docs branch head `8339c0018d90fc6d54e49240925bbce117e9232c` passed exact-head CI 5/5 in run #52982214942 before this documentation revision.
- The isolated test DB still has five test migration records and zero project/source/candidate/decision-history rows after rollback tests. Production remains untouched.

**Next action:** finish exact-head run #52982982279, review the final test diff and update this handover with the final CI result. Phase 2 remains In progress.


## 2026-12-31 — P2.11 exact-head integration acceptance completed

The P2.11 integration test revision on PR #143 head `716d8a9540066351a431bf293fc47f24c06facb4` passed exact-head CI run [#52982982279](https://github.com/beteh2121-prog/hageez/actions/runs/52982982279), **5/5 jobs**. The successful jobs include Blog CMS RLS, lint/TypeScript, isolated B2 diagnostic Worker build, unit tests, and application/Cloudflare Worker build verification. Unit coverage is 33 test files / 219 tests.

The PR changes only `src/components/admin/SeoResearchWorkspace.test.tsx`. The integration test exercises all six catalog types through the existing manual-first workspace, including project creation, intent/fit display, editor evidence readiness, durable decision save, manual related-term capture, unmount/remount and saved-state reload. Focused tests verify that adding a source invalidates a prepared decision and resets evidence readiness, and that switching projects clears the prepared decision and resets evidence readiness.

**Interpretation:** P2.11 automated integration coverage is green; Phase 2 is **not** thereby complete. Complete a requirement-by-requirement exit review for unsupported locales, mixed/unclear intent, evidence-readiness transitions, missing metrics and manual-only operation. Do not add provider outage/quota/partial-response behavior until a real provider is selected. Phase 1A authenticated non-production browser acceptance and production schema/migration provenance remain independent release gates. PR #143 remains draft/open/unmerged; PR #144 is validation-only and must not be merged. No production database, merge or deployment changes occurred.


## 2026-12-31 — Phase 1 naming and exit-status clarification

This specification defines a single Phase 1 outcome: a secure, manual-first, whole-catalog research workspace. The current implementation work package is referred to as Phase 1A. **No separate Phase 1B or Phase 1C scopes or exit criteria are defined in this specification or the roadmap.** Do not invent completion statuses for 1B/1C. Any A/B/C decomposition requires an explicit product decision and synchronized updates to the master spec, roadmap and this execution specification.

Phase 1A implementation PR #118 remains open/unmerged and its current implementation head `72fe2d86320f3d1958b72dac3ee9f775fe763359` passed exact-head CI run [#52687119927](https://github.com/beteh2121-prog/hageez/actions/runs/52687119927), 5/5. This does not satisfy all Phase 1 exit criteria. Authenticated non-production browser acceptance is still unverified, and production schema/migration baseline and historical migration-source provenance remain unresolved. These are explicit blockers; mocked UI tests and simulated SQL roles do not replace authenticated browser acceptance. No production migration or deployment is authorized.


## 2026-12-31 — Roadmap identity correction: preserve historical SEO Phase 1A–1D

The HaGeez repository contains an earlier technical SEO roadmap (`docs/seo-ai-search-implementation-roadmap.md`) with explicit Phase 1A (shared technical SEO foundation), Phase 1B (product SEO), Phase 1C (blog SEO) and Phase 1D (SEO quality dashboard). Those milestones are valid and must remain in project history with their own evidence.

This execution specification is for the later, broader AI SEO & AI-Search Assistant, whose numbered roadmap is Phase 0–12. Its Phase 1 is the manual-first research workspace. Historical references to “Phase 1A” in project-control and implementation PRs refer to the first implementation slice of this AI-assistant Phase 1; they are not the same as the earlier technical SEO Phase 1A. Never report that the technical roadmap lacks 1B/1C, or use the AI roadmap numbering to overwrite the earlier roadmap. Any future subdivision of the AI-assistant Phase 1 into A/B/C requires a separate approved scope and exit criteria.


## 2026-12-31 — Phase 2 requirement-by-requirement exit review

This review is against the Phase 2 requirements above and the code at PR #143 head `bca438c589c611090758629435c3d6463bee92c2`. It distinguishes implemented manual-first behavior from provider-backed capabilities that have not been selected or built.

| Phase 2 requirement | Evidence in current implementation | Review result |
|---|---|---|
| Intent taxonomy: informational, navigational, commercial investigation, transactional, mixed | `src/lib/seo/intent.ts`; `intent.test.ts` covers supported signals, competing signals and unclear queries | Implemented; deterministic English heuristic only |
| Locale variance and unsupported locales | Analyzer and workspace adapter return explicitly unclear for unsupported locales; tests cover `am-ET`, `fr-FR`, `ar` | Implemented with disclosed limitation |
| Content-type fit for all six HaGeez catalog types | `keyword-planning.ts`; tests cover the complete six-type matrix and mixed/navigational/unclear cases | Implemented |
| Keyword clustering and related/question candidates | Lexical clustering is tested; editor-entered related terms/questions have project-scoped persistence, provenance fields and review states | Manual-first slice implemented; provider suggestions are not implemented |
| Explicit evidence readiness | Editor selects readiness; adapter passes it through unchanged; no inference from source count | Implemented |
| Pre-writing recommendation and decision actions | Recommendation logic, validation and durable decision history; tests cover proceed/revise/gather/stop, overrides and invalid records | Implemented in automated tests |
| Stale decision invalidation | Workspace integration tests verify invalidation after source addition and project switch | Implemented in automated tests |
| Query, locale, device and content type context | Research project form/schema includes topic/keyword, locale, language, device and content type | Implemented |
| Separate target-market context | No dedicated target-market field exists in the research-project contract or workspace form. PR #145 now defines a shared SearchContext.market domain field, but it is not yet wired to project persistence or the editor workspace. Audience/editorial context are not substitutes. | Shared domain contract in draft PR #145; workspace integration and persistence remain open |
| SERP observation/result-format model and provider-neutral adapter contracts | PR #125 defines manual-first SearchResultObservation records; PR #127 defines snapshot validation/comparison. Both are separate open PRs based on main, not yet integrated into PR #143's workspace stack. No live provider acquisition adapter exists. | Observation and snapshot domain models implemented in separate CI-green PRs; workspace integration and live provider adapter remain open |
| Provider evaluation record (free tier, card requirement, quotas, locale coverage, rights, privacy, latency, Cloudflare fit) | Preliminary free-first public-doc review is recorded below. SearchApi.io is a no-card POC candidate only; SerpApi is not selected; Brave is excluded under the no-card rule; Google Custom Search JSON API is closed to new customers. Actual Ethiopia/Amharic/Ge'ez quality, data rights, retention/display permissions and latency remain unverified. | **Evaluation started; no provider approved or integrated** |
| Search volume / keyword difficulty provenance | UI explicitly states metrics are unavailable in manual-only mode and does not estimate values | Manual-only safeguard implemented; provider-backed metric path remains deferred |
| Manual fallback and no fabricated data | UI labels analysis heuristic, shows limitations and unavailable metrics, and supports editor-entered evidence/candidates | Implemented |
| Provider outage, quota, partial response and malformed provider payload behavior | No provider adapter exists, so these are not yet applicable to an actual integration | Conditional tests required after a provider adapter is approved |
| Rate limiting, arbitrary proxy prevention and server-only provider secrets | No provider-call endpoint exists in this slice | Required before provider integration; not claimed complete |
| Authenticated non-production browser acceptance | Component/domain tests and isolated SQL/RLS tests exist; no verified real editor/admin browser session is recorded | **Acceptance gate open** |

### Phase 2 exit decision

**Phase 2 is not complete.** The deterministic manual-first core is substantially implemented and CI-verified. The missing work is to integrate the existing PR #124 keyword-evidence and PR #125/#127 SERP-observation/snapshot contracts into the PR #143 workspace stack, and to wire the shared PR #145 search context to a persisted target-market field after migration provenance is reconciled. Provider evaluation has started but no provider is approved. Authenticated non-production browser acceptance is also outstanding and cannot be replaced by mocked UI tests.

### Next implementation sequence (no production schema changes)

1. Reuse—not duplicate—the existing keyword evidence/metric, SERP observation and snapshot models in PRs #124, #125 and #127. Compose the shared PR #145 `SearchContext` into those records and the workspace only when the target-market persistence path is verified; preserve the manual-first contract and add focused compatibility tests.
2. Design the target-market persistence change only after the existing Supabase migration baseline/provenance is reconciled. Until then, do not invent or apply a production migration or overload audience/editorial-context fields.
3. Review and complete the preliminary provider evaluation record (rights, retention/display, language/market quality, latency and free-tier limits). Do not create an account, send private HaGeez data or select a provider until policy gaps are resolved.
4. Complete credential-safe authenticated non-production browser acceptance.
5. Only then reassess Phase 2 exit criteria and Phase 3 dependency readiness.

Current exact-head CI: PR #143 head `bca438c589c611090758629435c3d6463bee92c2`, run #52985037299 (5/5); PR #145 head `e99b51e528e62b614cfc2575c1301ad2ad8eb6fc`, run #52991816916 (5/5); PR #120 prior head `80675c0c34b2114a9d4f2ccadeb4f9e631b69f3f`, run #52992355645 (5/5). The current documentation revision requires its own exact-head CI.


## 2026-12-31 — Search-context contract review refinements

The provider-neutral search-context work package is in draft PR #145, with validation-only PR #146. The first implementation head `fc75e0272dd9d426b780b8fc45dd80cbe2d5fdad` passed 5/5 CI in run #52989811981. A subsequent code review identified three contract-quality refinements: use the platform BCP-47 canonicalizer rather than a permissive regex, require an explicit timezone on retrieval timestamps, and avoid an arbitrary sample-size maximum tied to no provider contract.

Those refinements and additional edge-case tests are now on head `368f83092c726b09d4d53e2824a51baa432381d9`. Exact-head CI run #52991117590 is queued/pending at the time of this update. Do not claim the refined head passed until all five jobs complete. PR #146 validates the full stacked branch against main; its incremental change over the PR #143 parent is only the search-context source and tests. PR #146 is validation-only and must not be merged.

The domain contract still does not implement provider calls, persistence, UI wiring, target-market migration or live SERP/keyword metrics. Those remain separate later gates.


## 2026-12-31 — Superseding correction: existing P2.4/P2.5 observation contracts

A deeper source review found that the earlier Phase 2 exit-review statement that no provider-neutral SERP observation/result-format contract exists was incorrect. PR #125 already defines src/lib/seo/search-result-observation.ts with manual-first result records (query, locale, market, device, observation time, position, result type, source/provider identity, URL/domain, short snippet and verification provenance). PR #127 builds search-result-snapshot.ts validation, summaries and comparison on that record. Both are open/unmerged but their exact heads passed all five CI jobs: PR #125 head 743b9b43aae19e9360ee1e9e3b83932f135dcb5c, run #52720824589; PR #127 head 0d4d06a2e5d952bf485e20bc477e3069734a90df, run #52724741121. PR #124 keyword evidence/metric provenance also passed 5/5 in run #52719629054.

PR #145 was reviewed and narrowed to a shared SearchContext only. It no longer defines a duplicate SearchObservation, result-format enum, URL, timestamp or provider provenance record. Its incremental changes over PR #143 are the shared search-scope type/validator and unit tests. The context covers query, BCP-47 locale, language, market, device and all six catalog content types.

Correct current gaps: the shared context is not yet composed into the existing PR #124/#125 records or wired into the PR #143 workspace; the research-project form/schema still lacks persisted target-market context; and no live provider acquisition or automated keyword-suggestion adapter has been selected or implemented. This correction supersedes the earlier inaccurate no-SERP-observation-contract wording. Do not duplicate the existing P2.4/P2.5 records.


## 2026-12-31 — Initial free-first search-provider evaluation (no selection)

This is a preliminary evidence record only. No provider account was created, no credentials were requested, and no API was called.

| Candidate | Verified public offer/capability | Constraints and decision |
|---|---|---|
| SearchApi.io Google SERP API | Advertises 100 free searches, no credit card/no commitment; Google SERP JSON endpoint; location-based geo-targeting. Pricing page states a rate ceiling of 20% of plan searches per hour. | **POC candidate only, not approved.** Terms say results may contain third-party content and users must have appropriate rights; accuracy/completeness are not guaranteed. Privacy policy places infrastructure in the US; default result caching/retention applies and zero-retention is Enterprise-only. Need written clarity on persistent storage/display of derived SERP metadata before integration. Sources: https://www.searchapi.io/pricing/ ; https://www.searchapi.io/docs/google ; https://www.searchapi.io/legal/terms ; https://www.searchapi.io/legal/privacy |
| SerpApi | Advertises a free tier of 250 searches/month and 50/hour; its official blog says no credit card required. Google SERP endpoint supports location-targeted JSON results. | **Not selected.** Official FAQ says JSON/Markdown/HTML search data is retained 31 days; ZeroTrace is Enterprise-only. Public legal dispute with Google adds vendor/legal continuity risk; reassess only if terms and policy are acceptable. Sources: https://serpapi.com/pricing ; https://serpapi.com/search-api ; https://serpapi.com/faq ; https://serpapi.com/zero-trace-mode ; https://serpapi.com/blog/google-v-serpapi-threatening-access-to-public-data/ |
| Brave Search API | $5 monthly credits are advertised on each plan. | **Excluded under current no-card rule:** official quickstart requires a credit card to activate the plan, even to use the free credits. Sources: https://api-dashboard.search.brave.com/documentation/pricing ; https://api-dashboard.search.brave.com/documentation/quickstart |
| Google Custom Search JSON API | Historical free 100 queries/day. | **Unavailable for a new integration:** Google says it is closed to new customers and existing customers must transition by January 1, 2027. Source: https://developers.google.com/custom-search/v1/overview |
| Google Search Console API / Bing Webmaster API | Free first-party search performance/indexing data for verified HaGeez properties, subject to quotas/permissions. | **Useful for post-publish monitoring, not a competitor SERP substitute.** Sources: https://developers.google.com/webmaster-tools/pricing ; https://developers.google.com/webmaster-tools/limits ; https://learn.microsoft.com/bingwebmaster/getting-access ; https://www.bing.com/webmasters/help/search-performance-c680da36 |

### Decision
No provider is approved or integrated. SearchApi.io is the leading no-card candidate for a tightly bounded, non-sensitive POC because it advertises 100 free requests and supports localized Google SERP output. This is not a recommendation to create an account or submit a key. Its data licensing, default retention, international processing, Amharic/Ge'ez/Ethiopia coverage, freshness and actual response quality remain unverified. SearchApi and SerpApi outputs must not be persisted or exposed to end users until data rights and retention/display terms are reviewed. Keep manual-first operation as the production-safe fallback. Do not place private brand knowledge, personal data or unpublished HaGeez content in third-party queries.


## 2026-12-31 — Current exact-head and read-only production baseline checkpoint

### Exact-head CI reconciliation

- PR #120 documentation branch head `80675c0c34b2114a9d4f2ccadeb4f9e631b69f3f`: run #52992355645 completed **5/5**.
- PR #143 full-workspace test-only head `bca438c589c611090758629435c3d6463bee92c2`: run #52985037299 completed **5/5**.
- PR #145 shared search-context head `e99b51e528e62b614cfc2575c1301ad2ad8eb6fc`: run #52991816916 completed **5/5**. PR #146 mirrors this head against main for validation only; do not merge PR #146.
- PRs #124, #125 and #127 retain 5/5 exact-head results (runs #52719629054, #52720824589 and #52724741121). All are open/unmerged; PR #127 is stacked on PR #125. These results do not mean the independent PRs are integrated into the PR #143 workspace branch.
- No PR was merged and no deployment occurred.

### Phase 2 acceptance coverage review

The existing tests already cover the deterministic manual-first acceptance areas previously listed as possibly missing: unsupported locales explicitly remain unclear (including `am-ET`, `fr-FR` and `ar`); competing intent signals remain mixed; all six catalog content types have fit coverage; evidence readiness is editor-selected rather than inferred from source count; prepared decisions are invalidated when evidence/project context changes; missing search-volume and keyword-difficulty metrics remain unavailable rather than estimated; and the workspace's manual-only flow is exercised across all six content types with reload behavior. Do not add duplicate tests for already-covered requirements. Provider outage/quota/partial-response behavior remains conditional on a provider being approved and integrated.

### Read-only production database inventory (no writes)

The correct production project `ppyvxclxdyyvtrmeklqq` was checked read-only. Project status is `ACTIVE_HEALTHY`, Postgres 17.6.1.121. Supabase migration history lists exactly five versions:

- `20261224142457_native_blog_cms_initial_schema`
- `20261224153134_create_blog_media_storage_bucket`
- `20261225170526_blog_media_b2_multi_account`
- `20261225221304_blog_media_b2_deletion`
- `20261226133118_blog_featured_image_metadata`

Catalog inventory: 19 public tables (all RLS enabled), 2 public views, 39 public RLS policies, 18 non-internal public trigger objects (23 information_schema trigger-event rows), 19 public functions, 68 public indexes, 84 constraints (19 primary keys, 17 unique, 26 check and 22 foreign keys), and 5 installed extensions. The two views are `affiliate_stats` and `featured_content`; both currently have default owner-rights behavior (no `security_invoker=true` reloption). Public SECURITY DEFINER functions are `handle_new_user` and `is_blog_editor`; their grants/configuration remain part of the separate security review.

No `seo_*` research tables or research-named public relations exist in production. This confirms Phase 1A research workspace schema is not deployed to production. No data or schema was changed during this inspection.

### Migration provenance conclusion

The production migration history is visible, but it does not contain SQL bodies or execution checksums. Main still lacks an ordered `supabase/migrations/` chain and `supabase/config.toml`. Current source SQL files provide corroborating source for the native blog CMS, B2 multi-account, B2 deletion and featured-image metadata work. The original SQL for `20261224153134_create_blog_media_storage_bucket` remains unrecovered. Other legacy `supabase/sql/*.sql` files are not a proven, ordered full-database bootstrap. Therefore the repository is not yet safe to use as a verified fresh-database bootstrap source. Do not run remote `db pull` or apply any migration as part of this read-only checkpoint; no production DDL or migration was executed.

### Current blockers and next action

1. Phase 2 remains **In progress**. The manual-first acceptance cases above are covered, but PR #124/#125/#127 are still independent open PRs and their evidence/observation models are not yet composed into the PR #143 workspace. PR #145 supplies only shared query scope; it is intentionally not wired to a project form because no persisted target-market field exists.
2. Target-market persistence must wait until a complete, reproducible migration baseline and historical provenance are established. Do not add an ephemeral UI-only field or silently map market to locale/audience.
3. Phase 1A remains **not complete** until credential-safe authenticated non-production browser acceptance is performed and the production schema/migration provenance and security gates are resolved.
4. The next engineering task is read-only migration-source reconciliation and a safe test-only/authenticated acceptance plan. No provider is selected; manual-first remains the supported mode.


## 2026-12-31 — Storage-bucket migration source search refinement

PR #28 (`Add native blog image uploads`) explicitly states **no database schema migration** and its diff contains only editor/component code; it uploads into the pre-existing `blog-media` bucket. It therefore does not contain the source for migration `20261224153134_create_blog_media_storage_bucket`. Current repository commit search for the exact migration name, `storage.buckets` and storage-bucket creation terms found no matching source commit; PR #28's file list likewise contains no SQL. This narrows the evidence but does not prove the original SQL never existed outside the current repository/PR history. The original migration body remains unrecovered. Keep the bootstrap/provenance gate open.

The B2 multi-account source chronology is stronger than current-main file history alone: PR #31's path history records the SQL source from 12:52:39 UTC through its final SQL revision at 15:34:45 UTC, before production migration `20261225170526` at 17:05:26 UTC. Its blob matches the current main file. This is strong chronological/blob corroboration, not execution-checksum proof. B2 deletion migration source was in PR #36's patch before its 22:13:04 UTC migration record; featured-image metadata SQL was in PR #50's patch before the 13:31:18 UTC migration record. Keep their evidence levels distinct; no migration runner checksum is available.


## 2026-12-31 — Phase 2 evidence-context integration package

### Security and continuity CI reconciliation

- PR #119 current head `a9fb3f2ad79865e2085b19d5b2c60c3fbe9dfe60`: exact-head run #52994588002 completed **5/5**. This remains a draft security proposal, open/unmerged and unapplied to production.
- PR #120 documentation head `7e21bf09ad5bad71cb713a2d0d5f02b2b801b8e2`: exact-head run #52994171264 completed **5/5**.

### Evidence-context integration

PR #147 (`feat/phase-2-evidence-context-integration`) is a draft implementation stacked on PR #145. Its merge commit has PR #145's exact head `e99b51e528e62b614cfc2575c1301ad2ad8eb6fc`, PR #124's keyword-evidence head `9edfb598ad0f20144bf97e265ddd495b26c2d325`, and PR #127's snapshot branch head `0d4d06a2e5d952bf485e20bc477e3069734a90df` as parents. PR #127 already includes PR #125's SERP-observation branch as its parent. This composes the existing contracts without copying or reimplementing them as a second model.

PR #147 adds a pure integration module and focused tests that validate keyword metrics, individual SERP observations and snapshots against shared search context. It keeps keyword terms distinct from search queries, treats `device: all` as a context scope that accepts concrete capture devices, and does not infer or populate unavailable metrics. No workspace UI or database schema is changed.

PR #148 is the validation-only mirror of the exact PR #147 head `334bc38d550117e85c2eee78722c3f04d37efd4f` against main. Exact-head run #52996513051 has started; at this checkpoint Lint & TypeScript is in progress and the other jobs are queued. Do not claim CI passed until all five jobs complete. PR #148 must never be merged; PR #147 is the implementation review record.

### Next integration gates

1. Complete exact-head PR #148 CI; inspect and correct any failures before updating the branch or PR status.
2. After the domain integration passes, plan workspace/UI wiring and persistence separately. The workspace still has no persisted target-market field; no ephemeral substitute is permitted.
3. Continue migration provenance reconciliation and credential-safe authenticated non-production browser acceptance. These gates still prevent Phase 1A completion and Phase 2 exit.
4. Keep PRs #124/#125/#127 open until PR #147 is validated and the replacement/stacking relationship is reconciled; do not close or merge them prematurely.

No PR was merged, no production database change or deployment occurred, and no provider integration was added.


## 2026-12-31 — Superseding migration-baseline and integration checkpoint

PR #120 documentation head `09db5a6c4909a18ed1a915fbbcfeca863dcd626e` passed exact-head CI run [#53001071828](https://github.com/beteh2121-prog/hageez/actions/runs/53001071828), 5/5. PR #147 remains open/draft/unmerged at `334bc38d550117e85c2eee78722c3f04d37efd4f`; its validation-only PR #148 run #52996513051 passed 5/5. PR #145 remains open/draft/unmerged at `e99b51e528e62b614cfc2575c1301ad2ad8eb6fc`.

PR #147 composes the existing keyword-evidence, SERP-observation and snapshot contracts against shared SearchContext. It does not yet wire them into the research workspace or persist target market. Phase 2 remains In progress; Phase 1 authenticated non-production browser acceptance and production migration/security provenance remain open.

A new read-only production catalog pass reconfirmed 19 public tables (all RLS-enabled), 2 views, 19 functions, 68 indexes, 39 policies, 18 non-internal triggers, 84 constraints and 5 extensions. Storage buckets currently include `avatars`, `blog-media`, `covers` and `downloads`. Current categories schema has `parent_id` and no `kind`, while tracked `categories.sql` and `categories_tree.sql` describe different schema generations; their deployed sequence is not proven. Eleven tracked SQL files contain base CREATE TABLE definitions for only 11 of 19 production tables. The eight tables without a tracked base CREATE definition are `affiliate_clicks`, `download_purchases`, `downloads`, `kdp_books`, `merch`, `orders`, `profiles` and `webhook_logs`. The original SQL for migration `20261224153134_create_blog_media_storage_bucket` remains unrecovered. The current files are not a complete ordered bootstrap.

**Next action:** continue read-only, object-level reconciliation of the 11 tables with tracked CREATE sources against live columns/defaults, constraints, indexes, triggers, policies and grants, then record all source-only/live-only differences. Do not apply even a test-schema migration until the baseline and additive migration plan have been reviewed. No production or test database writes, merges or deployments occurred.


## 2026-12-31 — Exact-head CI completion and object-level source reconciliation

### CI correction
The exact PR #120 head `d3744a72f8599e477b3418b5b83b9872fa83f935` completed CI run [#53002385182](https://github.com/beteh2121-prog/hageez/actions/runs/53002385182) successfully: **5/5 jobs passed** (Blog CMS RLS tests, isolated B2 diagnostic Worker build, Lint & TypeScript, Unit tests, Build verification). This supersedes the earlier “queued/in progress” status. PR #120 remains open/unmerged.

### Object-level reconciliation results — source-backed subset
The current production definitions for the 11 source-backed tables were compared against tracked SQL at the level of indexes, constraints and trigger definitions:
- The observed indexes for the source-backed blog tables, storage-account table, category tree and site settings/pages correspond to the tracked CREATE/CREATE INDEX statements reviewed. The media storage-account index and the deletion lifecycle status check are later additive definitions in the B2 SQL files, not part of the initial blog CMS schema.
- The live blog constraints include the expected PK/unique/FK/check definitions from the initial CMS schema and later media lifecycle scripts. The final live `blog_media.upload_status` check includes `uploading`, `reconciling`, `ready`, `deleting` and `deleted`; this is the later deletion-script state, not the earlier multi-account script's intermediate check.
- The 18 live non-internal public triggers were enumerated. The three initial CMS updated-at triggers, two media-reference protection triggers, three category-tree triggers, four merch/download category triggers and six updated-at triggers on commerce/profile tables are present. The category-tree trigger names and event scopes match `categories_tree.sql`; triggers on merch/downloads/orders/kdp_books/profiles are dependent on SQL sources outside the 11-table source-backed subset.

### Important scope and completeness qualification
This comparison is a source-to-live consistency check for selected object classes, not a complete clean-room bootstrap proof. It does not establish historical execution order, source provenance for all eight tables, every function/ACL dependency, every role-effective permission, every extension setup, or every Storage policy. Existing RLS and grant observations remain part of the baseline matrix. In particular, categories/site_pages/site_settings have broad table ACLs and depend on RLS policies for client restrictions; this must be assessed as a role-and-policy pair rather than treating RLS as a substitute for least-privilege grants.

### Security follow-up
The Supabase advisor findings are separate from PR #119's current scope: public execute exposure on `handle_new_user()`, mutable/unset search_path warnings on multiple functions, and disabled leaked-password protection. No SQL or Auth settings were changed. Review trigger/hook dependency and function ACLs before drafting a separately tested follow-up; do not revoke EXECUTE from trigger functions blindly.

### Next action
Continue read-only reconciliation of function definitions/ACLs, all table grants and policies, view ownership/security options, extension requirements, and Storage object policies. Then assemble a single reproducible baseline dossier and only afterward design the additive target-market/tablet migration. No production/test DB writes, PR merges or deployments were performed.


## 2026-12-31 — Function ACL, Storage and source-gap policy reconciliation

### Extensions and Storage
The five installed extensions are `pg_stat_statements 1.11`, `pgcrypto 1.3`, `plpgsql 1.0`, `supabase_vault 0.3.1` and `uuid-ossp 1.1`. This is an inventory only; a fresh bootstrap still needs dependency/usage analysis and platform-managed extension handling.

Storage object policies currently include only three `storage.objects` policies for authenticated blog editors: SELECT/list, INSERT/upload and DELETE on bucket `blog-media`. No Storage UPDATE policy was observed in this policy set. The `blog-media` bucket is public with a 5 MiB object limit and an image MIME allowlist; `downloads` is private, while `avatars` and `covers` are public and have no configured size/MIME restrictions in the observed bucket metadata. These are current settings, not historical migration provenance. The public bucket flag affects object retrieval semantics; it does not grant general Storage object listing or mutation.

### Function execution ACL review
The 19 public functions were inventoried with effective EXECUTE checks for anon, authenticated and service_role. Findings:
- `handle_new_user()` is SECURITY DEFINER, has no fixed search_path, and is currently executable by anon and authenticated. It is attached to `auth.users` as an AFTER INSERT trigger. Do not remove EXECUTE or alter its security context without confirming trigger execution semantics and the Auth-managed role path in a controlled isolated test.
- `is_blog_editor()` is SECURITY DEFINER, has fixed `search_path=pg_catalog, public`, and is executable by authenticated (not anon); it is referenced by editorial RLS and Storage policies. Preserve this dependency.
- Media lifecycle RPCs are SECURITY INVOKER, use empty search_path, and have service_role-only EXECUTE. `hageez_keepalive()` uses empty search_path and anon-only EXECUTE.
- Nine functions have no explicit function-level search_path configuration: `category_before_delete`, `check_category_tree`, `custom_access_token_hook`, `default_product_category`, `handle_new_user`, `propagate_category_rename`, `sync_category_name`, `update_site_pages_updated_at` and `update_updated_at`. Several are trigger functions; `custom_access_token_hook` is an Auth hook. Any hardening must schema-qualify all referenced objects, preserve trigger/hook behavior and be regression-tested. Do not mechanically revoke EXECUTE from trigger functions.
- Supabase Auth leaked-password protection is reported disabled. This is an Auth configuration review item, not a SQL migration. No Auth configuration was changed.

### Source-gap table policies
The eight tables without tracked base CREATE TABLE source currently have RLS policies for their intended public/client operations (e.g. public catalog reads, owner-scoped purchase/order/click reads and admin operations). The live policies are not source provenance. Effective grants and RLS must be reviewed together: table ACLs can permit an operation that RLS subsequently filters, while RLS alone does not revoke a table privilege. The profiles update policy remains part of PR #119's profile-field privilege review.

### Current CI state
After the last documentation update, PR #120 head `ddba3058cc3c2d85004cec9b8c50059ce7bb6306` has CI run [#53003450359](https://github.com/beteh2121-prog/hageez/actions/runs/53003450359) in progress. Do not call this head green until all five exact-head jobs complete successfully.

### Next action
Complete the current exact-head CI check, then continue the baseline dossier with view owner/ACL/dependency review and effective privileges for all 19 tables. Keep all DB and Auth operations read-only until the baseline is complete and separately reviewed.
