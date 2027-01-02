# HaGeez AI SEO & AI-Search Assistant — Detailed Implementation Roadmap

**Status:** Planning/control document. Phase status must be updated only from verified repository, test, PR, database and deployment evidence.  
**Last reconciled:** 2026-12-31  
**Master specification:** [AI_PRODUCT_MASTER_SPEC.md](AI_PRODUCT_MASTER_SPEC.md)  
**Detailed phase execution specification:** [AI_PRODUCT_PHASE_EXECUTION_SPEC.md](AI_PRODUCT_PHASE_EXECUTION_SPEC.md)  
**Existing historical roadmap:** [SEO & AI-Search Implementation Roadmap](seo-ai-search-implementation-roadmap.md)

## 1. Delivery strategy

Deliver a unified whole-catalog assistant in controlled increments. Preserve the original user blueprint and existing HaGeez systems. Do not confuse the manual-first Phase 1A research workspace with the final product vision.

### Accelerated execution overlay — four coordinated tracks

The 13-phase roadmap (Phase 0 through Phase 12) remains the authoritative product scope and completion model. The four tracks below coordinate delivery; they do not replace, renumber, merge, skip or automatically complete phases.

- **Track A — Foundation and search intelligence:** close Phase 1 acceptance; complete Phase 2 shared search context, intent validation, keyword/evidence contracts and workspace integration. Keep manual-first workflows useful without paid providers.
- **Track B — Research and content intelligence:** deliver Phase 3 deep research and Phase 4 competitor research, outline intelligence and content strategy with traceable evidence.
- **Track C — Writing and optimization:** deliver Phase 5 existing-editor writing assistance, Phase 6 entity and AI-search fact intelligence, Phase 7 reviewable diff-based Auto-Optimize, Phase 8 bidirectional internal linking and Phase 9 pre-publish QA.
- **Track D — Publishing and growth:** deliver Phase 10 publishing/export integration, Phase 11 monitoring and content refresh, and Phase 12 differentiation/commercial readiness.

Execution rules:
1. Work from the live critical path and current source, not stale chronological handovers.
2. Prefer complete, user-observable vertical slices over isolated scaffolding or documentation-only milestones.
3. Parallelize only independent work behind explicit contracts; keep one primary implementation lane for shared UI, domain types and database boundaries.
4. Preserve all security, provenance, role, regression, accessibility, exact-head CI and release gates. Faster delivery never means weaker acceptance.
5. Mark a phase complete only when its own documented acceptance criteria are evidenced; passing CI or completing a related track is not sufficient.

### Live execution checkpoint — 2026-12-31

- **Phase 0:** baseline and product scope are documented; historical database/migration provenance and several operational acceptance claims remain evidence-gated.
- **Phase 1:** manual-first research workspace implementation exists in the active PR stack, but authenticated non-production browser acceptance and migration/security provenance gates remain open. Do not mark Phase 1 complete.
- **Phase 2:** active. Draft PR #153 now contains an integrated acceptance candidate combining the shared SearchContext, keyword/SERP evidence-scope validators, workspace readiness, explicit persisted target-market and tablet support, related-term/question candidates, and deterministic schema-drift checks. It remains open/unmerged and is not on `main`.
- **Phase 3–12:** not started. Preserve their full scope; do not begin provider-dependent work ahead of Phase 2 evidence and acquisition controls.

Current Phase 2 evidence:
- PR #139 adds the manual-first related-term/question candidate panel to the existing workspace; open and unmerged.
- PR #141 adds intent and whole-catalog acceptance coverage; open and unmerged.
- PR #143 adds full-workspace acceptance tests; open/draft and unmerged.
- PR #145 defines the shared search context; open/draft and unmerged.
- PR #147 integrates keyword metrics, SERP observations and snapshots with that shared context; open/draft and unmerged.
- PR #149 adds the workspace SearchContext readiness panel; open/draft and unmerged. Its UI/domain code is incorporated into the integrated PR #153 candidate.
- PR #151 adds the deterministic PostgreSQL catalog exporter, semantic diff helper and pinned snapshot gate; open/draft and unmerged. Its code is included in PR #153's integrated stack.
- PR #153 is the current integrated acceptance candidate, draft/open/unmerged. Its earlier exact head `7ca4a53d1b34d565405114e5a14e0baa35b3425a` passed all **5/5 CI jobs** in run [#53026910555](https://github.com/beteh2121-prog/hageez/actions/runs/53026910555). Current head `cd90906e33174e7ade64665f0295dd8bcb030963` also passed **5/5 jobs** in exact-head run [#53027598562](https://github.com/beteh2121-prog/hageez/actions/runs/53027598562), including create/edit UI tests, lint/TypeScript, unit tests, isolated PostgreSQL replay/market-tablet acceptance/schema manifest/snapshot hash, isolated B2 build, and application/Cloudflare build.
- The reviewed snapshot pin is `4663d79aba44b2d39e86e33189dddf7691be4b506b334f2605fdf489e97ccc80`. The only catalog differences from the prior baseline are the appended nullable `target_market` field, its validation constraint, tablet added to the device check, and expected column grants.
- PR #152 remains validation-only and must not be merged. PR #153 is a draft integration candidate, not authorization to merge or deploy.

**Remaining Phase 2 gates:** complete exact-head CI and authenticated non-production browser acceptance; finish historical migration-ledger/provenance reconciliation; review the candidate forward-only SQL against the complete persistent-schema baseline; then obtain explicit authorization before any write to either Supabase project. The migration artifact is executed only in ephemeral CI PostgreSQL. Production `ppyvxclxdyyvtrmeklqq` and isolated Supabase project `bqqyypubmndfvonortbr` remain untouched. Do not infer target market from locale/language/audience or display unsaved values as persisted.

**Next critical-path task:** finish PR #153 exact-head CI, review project create/edit/reload behavior and the integrated acceptance matrix, then continue credential-safe authenticated non-production browser acceptance only after the migration/provenance gate. Phase 2 remains In Progress.


### Work lifecycle required in every phase

1. **Requirements:** map each original requirement to an explicit deliverable or documented deferral.
2. **Repository discovery:** inspect current files, architecture, tests, integrations and current branch; never assume prior code state is unchanged.
3. **Architecture:** define data flow, ownership, trust boundaries, failure modes, runtime compatibility and reuse of existing components.
4. **Technical design:** define API contracts, data model, UI states, validation, observability, migrations and rollback approach where relevant.
5. **Implementation:** make the smallest coherent additive change on a dedicated branch.
6. **Verification:** unit, integration, RLS/security, accessibility, regression, build and runtime checks appropriate to the change.
7. **Independent review:** use a second reviewer/tool only when a concrete risk or specialized capability justifies it.
8. **Release gate:** inspect exact-head CI, diff, migration plan and deployment behavior. Do not equate CI success with production acceptance.
9. **Documentation:** update status, evidence, decisions, risks and next task in the project-control documents.

Every phase must include a scope boundary, dependencies, deliverables, risks, test plan and objective acceptance criteria.

## 2. Phase 0 — Project recovery, vision preservation and engineering baseline

**Objective:** establish one accurate source of truth and a verified map of the existing HaGeez system before further development.

### Work packages
- Reopen and compare the original user-uploaded HaGeez business instructions and AI product blueprint with their GitHub counterparts.
- Preserve original language and requirements; record additions, omissions, adaptations and deferred items in a traceability matrix.
- Read the existing project master, AI blueprint, implementation roadmap, Phase 0/Phase 1 audits, product SEO audit, CMS documentation and relevant operational docs.
- Map current architecture: Next.js routes/components, admin authentication/roles, native Blog CMS editor/content format, product/book/download/category models and editors, SEO metadata/schema helpers, public rendering, preview/publish flow, media, internal linking and analytics.
- Reconcile GitHub main, active branches, PRs, exact commit heads, CI and deployment runs.
- Reconcile Supabase project identity, schema, RLS, migration history and repository SQL. Keep historical migration reconstruction distinct from current-state baseline reconstruction.
- Identify Cloudflare/OpenNext runtime boundaries, workflows, secrets handling and current deployment smoke tests.
- Record completed features, partial features, incidents, open defects, security risks, migration gaps and unverified claims.

### Deliverables
- Product requirement traceability matrix.
- Current architecture and data-flow map.
- Existing-feature reuse map.
- Security/integration/migration gap register.
- Verified baseline with exact repository, PR, CI and deployment references.
- This master specification, roadmap and project-control handover.

### Risks and controls
- Stale docs: verify against current branch and services.
- Conflicting migration history: do not repair production history during audit.
- Duplicate features: reuse current systems.
- Hidden runtime incompatibility: verify Cloudflare Worker build and behavior.
- Scope drift: retain one authoritative current task in project control.

### Acceptance
- Original requirements are traceable.
- Whole-catalog coverage is explicit.
- Existing authoring, publishing, catalog and checkout boundaries are mapped.
- Active PRs and their exact-head verification are recorded.
- Production database and deployment state are not changed by the audit.

**Known status:** The repository already documents a read-only Phase 0 audit and a Phase 1 architecture audit. This continuity-document work supplements those records; it does not restart them.

## 3. Phase 1 — Product architecture and manual-first technical foundation

**Objective:** establish a secure, extensible, content-type-neutral research workspace that works without paid providers.

### Work packages
- Define content-type registry and templates for blog, merchandise, KDP book, digital download/eBook, collection/category and future types.
- Define project, source, brief and research-job lifecycle contracts; distinguish user-entered data from provider-derived and model-generated data.
- Reuse existing HaGeez authentication, editor/admin roles, layout, design system, SEO utilities and catalog references.
- Implement create/list/detail/edit/archive or delete flows with explicit ownership and cascade behavior.
- Implement URL normalization/validation and source provenance without fetching arbitrary URLs.
- Implement editable briefs and intent/context notes per content type.
- Define API validation, audit fields, safe errors, duplicate handling and state transitions.
- Prepare Supabase schema/RLS tests in isolated CI; separately establish a reviewed Supabase CLI baseline and migration plan before any production migration.
- Test admin/editor access and deny anonymous/customer access.
- Perform authenticated non-production UI acceptance.

### Deliverables
- Research workspace, project/source/brief persistence, content-type-aware brief templates, source provenance, role/RLS tests, documented migration plan and operational handover.

### Risks
- Existing role helper semantics; schema drift; accidental content mutation; RLS bypass; unsupported migration baseline; duplicate editor/publisher; Worker runtime incompatibility.

### Acceptance
- Authorized editors/admins can perform intended CRUD; unauthorized roles cannot.
- Sources are stored but not fetched.
- Briefs reference existing content without duplicating it.
- No existing blog/product/book/download/category, checkout or publishing behavior regresses.
- No paid provider is required.
- Isolated tests, lint/type checks and application/Worker builds pass on exact PR head.
- Authenticated non-production acceptance and migration review are documented.
- No production migration/deployment until separately approved.

## 4. Phase 2 — Search-intent validator and keyword intelligence

**Objective:** prevent wasted work by identifying likely query intent and content format before drafting.

### Work packages
- Define intent taxonomy: informational, navigational, commercial investigation, transactional and mixed.
- Build provider-neutral SERP/keyword interfaces and manual evidence input.
- Evaluate free-first SERP providers for free-tier limits, locale coverage, freshness, terms, privacy and Cloudflare compatibility.
- Capture timestamped SERP snapshots and result types only when a provider is configured.
- Classify dominant formats and show confidence, source links and sample size.
- Collect primary, secondary, related and question-style terms.
- Show provider-reported search volume/KD only with provenance and metric definitions; otherwise omit numeric metrics.
- Provide warnings when chosen content type conflicts with observed intent.

### Deliverables
- Search-intent breakdown, evidence list, keyword clusters and editable target selection.

### Acceptance
- Every live claim is tied to a timestamped source/provider response.
- Heuristics are labelled as heuristics.
- Missing metrics are not fabricated.
- Provider errors and rate limits produce usable manual fallback states.

## 5. Phase 3 — Deep analysis and research intelligence

**Objective:** collect structured research evidence for an editorial decision, not merely generate unverified AI prose.

### Work packages
- Define asynchronous research-job lifecycle only when real provider latency requires it.
- Gather accessible source pages using bounded, compliant extraction.
- Extract titles, headings, key topics, entities, questions and candidate facts.
- Build source provenance and evidence ledger with verification state.
- Distinguish source-observed facts, provider metrics, AI-discovered candidates and editor conclusions.
- Support first-party HaGeez catalog/content context.
- Add community research adapters only after terms/access and privacy review.

### Deliverables
- Research report, competitor/source set, topic map, evidence ledger and job history.

### Acceptance
- Every factual recommendation has traceable evidence or is labelled unverified.
- Extraction is bounded and resilient to malformed pages.
- Robots/terms, copyright, privacy, rate and retention controls are enforced.
- No source content is presented as HaGeez-owned original copy.

## 6. Phase 4 — Competitor research, outline intelligence and content strategy

**Objective:** turn research into a differentiated, editable content plan.

### Work packages
- Compare accessible competitor headings and content structures.
- Cluster common user-expectation coverage.
- Identify meaningful gaps, unanswered questions, audience pain points and unique angles.
- Implement the original 70/30 principle without copying competitor language.
- Generate type-specific outlines: article, product page, book description, download landing page, category/collection page and future templates.
- Allow editors to add, remove, reorder and approve headings.
- Keep notes, source links and evidence attached to outline sections.

### Deliverables
- Editable brief, content map, outline versions, unique-angle recommendations and supporting evidence.

### Acceptance
- Outline matches intent and content type.
- Unique recommendations are explained and sourced.
- No competitor text is copied.
- Outline changes are versioned and editor-controlled.

## 7. Phase 5 — Professional content editor and AI writing assistant

**Objective:** provide high-quality writing assistance without replacing HaGeez authoring systems.

### Work packages
- Map capabilities to existing Blog CMS editor and existing product/book/download editing flows.
- Add inline assistance, section drafting, rewrite, expansion, shortening, tone/style and answer-first structure where compatible.
- Use persistent brand knowledge and user-provided instructions with explicit scope.
- Support language and locale constraints.
- Add versioning, diff previews, accept/reject, undo/recovery and clear AI-generated provenance.
- Preserve Portable Text or other current content formats; do not introduce a second editor or unplanned schema migration.
- Validate link, image, table, embed and media preservation.

### Deliverables
- Editor-integrated writing assistance, safe diff workflow, version history and content-type-specific writing templates.

### Acceptance
- User-authored content is not silently overwritten.
- Every AI change is reviewable and explicitly accepted.
- Draft, preview and published rendering parity remains intact.
- Existing editors and publish flows pass regression tests.

## 8. Phase 6 — SEO entity intelligence and AI-search fact engine

**Objective:** provide evidence-aware diagnostics that explain content coverage and factual support.

### Work packages
- Define entity extraction and editorial relevance rules by content type.
- Track entity usage in body/headings where meaningful; do not force unnatural repetition.
- Create fact ledger groups with claim, evidence, source, date, verification state and coverage status.
- Use semantic similarity only as a candidate coverage signal.
- Add entailment/contradiction checks only after quality evaluation and human review design.
- Define transparent versioned diagnostic formulas and confidence.
- Evaluate AI answer-system research carefully; model answers are not ground truth.
- Present missing evidence and unsupported claims distinctly from missing topical coverage.

### Deliverables
- Entity coverage panel, evidence/fact panel, source traceability and transparent diagnostic report.

### Acceptance
- No fabricated entities/facts/citations.
- Semantic match is not described as proof.
- Scores expose inputs, formula/version and limitations.
- False-positive/false-negative fixtures are tested.
- Editors can inspect the evidence behind each recommendation.

## 9. Phase 7 — Auto-Optimize agent

**Objective:** safely improve content using localized, reviewable changes.

### Work packages
- Convert diagnostics into prioritized actions with rationale and expected benefit.
- Generate localized AST-aware edits, not blind whole-document replacement.
- Preserve user voice, facts, citations, links, media, tables and embeds.
- Show side-by-side diff and per-change accept/reject.
- Keep optimization idempotent where possible and prevent repeated loops.
- Record before/after snapshots and accepted change history.
- Require explicit human confirmation before persistence and publishing.

### Deliverables
- Recommendation queue, optimization preview, diff review, accepted-edit history and rollback path.

### Acceptance
- No automatic publishing.
- No silent content mutation.
- No lost links/media/formatting.
- Tests cover malformed AI output, partial failure, retries, conflicts and rollback.
- Optimization never encourages keyword stuffing or unsupported claims.

## 10. Phase 8 — Bidirectional internal linking

**Objective:** improve contextual discovery across the whole HaGeez catalog.

### Work packages
- Build a searchable index of eligible public HaGeez pages and content records.
- Generate outgoing suggestions for the current item.
- Generate incoming opportunities from existing content to the current item.
- Use embeddings only if justified by quality, cost and operational constraints; provide a deterministic fallback.
- Show exact source/target, anchor, context, URL, rationale and publication state.
- Validate target availability, canonical URLs, visibility, locale and content type.
- Use existing editor APIs for changes; require review/approval for each write-back.

### Deliverables
- Outgoing and incoming link workspace, link validation and approved change flow.

### Acceptance
- No broken, private, duplicate or irrelevant links.
- Suggestions never change live content silently.
- All links use verified canonical destinations.
- Tests cover stale targets, unpublished content and authorization.

## 11. Phase 9 — Pre-publish quality assurance

**Objective:** give editors a reliable quality gate before publishing.

### Work packages
- Check metadata completeness, title/description quality, canonical, Open Graph/Twitter and indexation rules.
- Validate schema against visible content and real catalog facts.
- Check links, image availability/alt text, headings, readability and basic accessibility.
- Verify source/citation integrity and flag unsupported factual claims.
- Add plagiarism checking only after selecting a real licensed provider; otherwise show unavailable.
- Add AI extractability/readability guidance as non-guaranteed heuristics.
- Validate rendering parity and mobile layouts.

### Deliverables
- Pre-publish checklist, issue severity, fix guidance and QA report.

### Acceptance
- No fabricated test result.
- Critical errors block only when justified by explicit publishing policy.
- Warnings explain impact and how to resolve.
- Existing preview and publishing routes remain healthy.

## 12. Phase 10 — Publishing, export and distribution

**Objective:** connect approved work to existing publishing and distribution channels.

### Work packages
- Reuse native HaGeez publishing workflows for blog content.
- Respect existing product/book/download editing and publishing contracts.
- Generate content-type-specific metadata and social copy.
- Provide appropriate rich-text/Markdown/HTML exports where useful.
- Integrate external CMS channels only after provider, auth, security and user-demand review.
- Add audit trail and explicit confirmation for publish/export actions.

### Deliverables
- Approved publishing handoff, export options, metadata package and social distribution drafts.

### Acceptance
- No duplicate publisher or content model.
- No publish action without explicit editor intent.
- Preview/published parity and catalog integrity pass.
- Metadata/schema accurately reflect visible content.

## 13. Phase 11 — Post-publish monitoring and content refresh

**Objective:** use real performance and source changes to recommend timely updates.

### Work packages
- Integrate Google Search Console only after OAuth scopes, property ownership, data retention and access boundaries are approved.
- Capture timestamped impressions, clicks, queries and average position with property and URL scope.
- Compare performance over meaningful time windows, including the original 30/60/90-day concept.
- Detect material SERP/source changes where provider data is available.
- Recommend refresh tasks with supporting evidence and priority.
- Reopen the content in the existing editor; never auto-edit or republish.

### Deliverables
- Performance dashboard, change alerts, refresh queue and historical snapshots.

### Acceptance
- Every metric has source, timestamp and property scope.
- No ranking or AI citation guarantees.
- No scheduled job without reviewed operational controls.
- Refresh recommendations do not modify content automatically.

## 14. Phase 12 — Advanced differentiation and commercial readiness

**Objective:** turn the product into a trusted, maintainable and potentially monetizable advantage for HaGeez.

### Work packages
- Community signal research across allowed sources (e.g. relevant forums and public video discussions), subject to terms and privacy review.
- Evidence and media discovery for real-world examples, charts and relevant video references.
- Hook/angle generator with editorial presets.
- Content-type-specific template library and brand knowledge management.
- Usage analytics, quality feedback and feature adoption metrics.
- Performance, cost, reliability, security and accessibility hardening.
- Consider multi-user/team workflows and pricing only after actual product usage and business validation.
- Document operational support, provider fallback and incident procedures.

### Deliverables
- Differentiation modules, quality feedback loop, operational readiness and evidence-based commercial proposal.

### Acceptance
- Each advanced capability has measurable user value.
- Provider costs and terms are transparent.
- Reliability, privacy, accessibility and security gates pass.
- Monetization is based on validated demand, not assumption.

## 15. Cross-phase quality gates

Every phase must pass relevant checks:
- TypeScript, lint, unit and integration tests.
- Supabase RLS and role/ownership tests for data features.
- API validation, abuse/rate-limit and secret-handling review.
- Accessibility and responsive UI review.
- Existing blog, merchandise, book, download, category, storefront and checkout regression checks when touched.
- Application and Cloudflare Worker build.
- Exact-head GitHub Actions CI.
- Production smoke checks for changed live routes after authorized deployment.
- Diff review and documentation update.

## 16. Current phase tracking

The live repository already contains a Phase 0 read-only audit and Phase 1 architecture audit. Phase 1A implementation is represented by PR #118 and remains subject to its own acceptance gates. This roadmap is the long-term product sequence; do not mislabel the existing technical SEO foundation as completion of the entire AI assistant.

Update the current task and evidence in [HAGEEZ_PROJECT_CONTROL.md](HAGEEZ_PROJECT_CONTROL.md). Do not change status based only on a previous chat summary.

**Live status — 2026-12-31:** Phase 2 remains **In progress**. P2.1–P2.6 domain slices, P2.7 editor workflow, P2.8 durable decision history, P2.9 manual related-term/question capture and P2.10 intent/keyword-planning acceptance tests are exact-head CI-verified. P2.10 run [#52980486308](https://github.com/beteh2121-prog/hageez/actions/runs/52980486308) passed all five jobs at head `475c91904b47bf153446472d64277364ee265e12`. Automated keyword autocomplete, search-volume/difficulty metrics and provider-generated suggestions remain unavailable. Integration-level acceptance across all six catalog types and project/evidence refresh behavior remains open.


## 16. Revised delivery sequencing — quality-preserving parallel milestones

This section governs execution cadence across the roadmap. It does not change phase outcomes, deliverables or acceptance criteria.

### 16.1 Two-lane progression

**Lane A — close Phase 1A safely.** Continue authenticated non-production acceptance, production schema/migration provenance reconciliation and separate security review. These gates remain mandatory for Phase 1A completion and any production rollout.

**Lane B — advance independent later-phase work.** Begin Phase 2 work that can be implemented and tested without assuming unaccepted Phase 1A persistence, production schema or permissions. The first candidate milestone is a provider-neutral intent taxonomy/classifier and deterministic test fixtures, followed by keyword grouping/manual evidence capture once the repository contracts are confirmed.

Do not wait for Lane A where there is no dependency. Do not bypass Lane A where a dependency exists.

### 16.2 Dependency classification

Before selecting a milestone, label each dependency:
- **Hard dependency:** implementation cannot be correct or secure without it. Block that slice until satisfied.
- **Contract dependency:** can proceed against an explicit interface/fixture, but integration must wait for the real contract to be verified.
- **Operational/release gate:** does not prevent isolated development or tests, but blocks merge, migration, deployment or production use as specified.
- **Independent:** no material dependency; proceed in parallel.

A blocked gate must block only the work that actually depends on it—not the entire product roadmap.

### 16.3 Milestone sizing and batching

- Deliver one meaningful vertical slice per work cycle, including domain logic, user-visible behavior where appropriate, tests and documentation.
- Batch tightly related work that shares a contract or trust boundary. Do not create a succession of tiny PRs for pieces that cannot be independently accepted.
- Keep database/security changes, provider integrations, content write-back and deployment changes separately reviewable when their risk profile differs.
- Prefer manual-first and deterministic behavior before provider-backed automation.
- Keep branches scoped and avoid concurrent edits to shared contracts or the same files.

### 16.4 Verification and quality

Every milestone retains phase-specific acceptance criteria and must include relevant:
- unit and integration tests, role/RLS checks where data access is involved;
- accessibility, responsive and content-type regression checks for UI;
- source/provenance, privacy, copyright and provider-terms checks for research;
- Cloudflare/OpenNext compatibility and exact-head CI;
- failure, empty, timeout, malformed-input and unavailable-provider states;
- a full diff review and precise completion-state labels.

Do not lower coverage or skip security to increase speed. Efficiency comes from coherent batching, eliminating redundant discovery, and running the right checks at the right time.

### 16.5 Current execution order

1. Keep Phase 1A open and continue only safe, evidence-backed closure work in Lane A.
2. Inspect current main source and identify a Phase 2 domain slice independent of Phase 1A database/UI state.
3. Implement that slice with fixtures and focused tests in one dedicated PR.
4. Integrate it with the research workspace only after the real Phase 1A contract is reviewed and available.
5. Continue subsequent Phase 2 work in coherent milestones; re-evaluate Phase 3/4 parallel opportunities after their inputs are stable.

No PR merge, production SQL/DDL, data/permission changes, provider billing, secrets changes or deployment is implied by this sequencing policy.


## 17. Phase 2 milestone tracking

### P2.1 — provider-neutral search-intent domain analysis

**Status:** implemented and exact-head CI-verified in PR #122; run [#52703048870](https://github.com/beteh2121-prog/hageez/actions/runs/52703048870) passed all five jobs. PR remains open/unmerged.

**Scope delivered in the PR:**
- Pure deterministic English-language query normalization and intent signal classification.
- Informational, navigational, commercial-investigation, transactional, mixed and unclear outcomes.
- Explainable signal phrases, confidence labels and explicit limitations.
- Unsupported locale and no-signal fallbacks that remain unclear rather than guessing.
- Unit tests for normalization, each major intent family, mixed intent, brand-supplied navigational evidence, unsupported locale, empty input and no fabricated metrics.

**Deliberate non-goals:**
- No SERP provider, crawler, external network call, keyword volume/KD estimate, AI API, database schema, persistence, admin UI or content mutation.
- No integration against unaccepted Phase 1A runtime/API contracts.
- No claim that heuristic signals establish actual search intent; current SERP observations and editor review remain necessary.

**Dependencies:** independent of Phase 1A persistence and production schema. Integration into the workspace is a contract dependency and remains deferred until Phase 1A contracts and acceptance are reviewed.

**Next milestone:** P2.2 is implemented in PR #123 (stacked on PR #122) and awaiting exact-head CI run #52715013689. It adds content-type fit and deterministic keyword clustering against the six Phase 1A content-type values. See the project-control handover for the exact head, changed files and CI state.


### P2.2 — content-type fit and provider-neutral keyword grouping

**Status:** implementation remains open in PR #123. Current head is `de6fcb4e257de67b267e41f290cfd99b85f751f1`, stacked on PR #122. Exact-head run #52715443677 tested the preceding head and failed one unit test: the Jaccard boundary expectation used 0.5 instead of the actual 0.4 (2 shared tokens / 5 union tokens). The test is corrected in the current head to assert the 0.4/0.41 boundary. No exact-head run is yet recorded for the corrected SHA. Do not mark CI-verified.

**Scope delivered in the PR:**
- Deterministic normalization and deduplication of keyword candidates.
- Stable lexical grouping with a configurable Jaccard similarity threshold and optional editor/provider provenance labels.
- Explainable grouping rationale requiring current SERP/intent validation before targeting terms together.
- Content-type fit guidance for blog articles, merchandise, KDP books, eBooks, digital downloads and collections/categories.
- Mixed/navigational intent remains conditional; unclear intent remains unresolved.

**Deliberate non-goals:** no provider integration, live SERP evidence, metrics, database, persistence, UI, automatic content changes or paid dependency. PR #123 remains stacked on PR #122.

### P2.3 — keyword evidence and metric provenance

**Status:** draft PR [#124](https://github.com/beteh2121-prog/hageez/pull/124), branch `feat/phase-2-keyword-evidence-core`, head `87f5842df6db68eeb4abed3c33267701b5b9da39`, based directly on main so this provider-neutral record model can be reviewed independently of P2.2. No exact-head CI run is yet visible; tests are authored but not claimed as executed.

**Scope implemented so far:**
- Typed manual-first evidence records distinguish editor-entered, first-party, provider-result and model-discovered candidates.
- Evidence fields retain URL, title/domain, retrieval/publication dates, excerpt/editorial note, verification state, provider identity and reviewer.
- Metric records distinguish observed, provider-reported, estimated and unavailable values and preserve capture time, locale, market, device, unit and evidence reference.
- Validation requires traceable evidence for available metrics, provider identity for provider-reported metrics and methodology for estimates. Unavailable metrics require null values; zero remains a valid numeric value.
- URL validation rejects unsafe schemes and embedded credentials. Date, timestamp, locale, market and numeric boundaries are checked.

**Deliberate non-goals:** no URL fetching, crawler, SERP provider, metric estimation, provider verification, database, persistence, UI, background job or paid dependency. The module validates supplied records; it does not claim their facts are true.

**Next actions:** verify corrected P2.2 exact-head CI, then review and test the P2.3 slice. Provider selection remains a separate free-tier, terms, privacy, locale-coverage and Cloudflare-compatibility evaluation.


## 2026-12-30 — verified Phase 2 milestone update

This section supersedes earlier pending-status notes for P2.3 where they conflict.

### P2.3 — keyword evidence and metric provenance
**Status:** implemented and exact-head CI-verified; PR #124 remains open/draft and unmerged.

- Current head: `9edfb598ad0f20144bf97e265ddd495b26c2d325`.
- Exact-head run [#52719629054](https://github.com/beteh2121-prog/hageez/actions/runs/52719629054) passed all 5/5 jobs.
- Includes typed evidence and metric provenance records, source/provider/reviewer identity, timestamp and scope validation, safe URL checks, and explicit unavailable/estimated/provider-reported states.
- Calendar-date validation rejects impossible dates.
- No URL fetching, crawler, metric estimation, provider verification, persistence, database, UI, background job or paid dependency.

### P2.4 — manual-first SERP observation records
**Status:** implementation in draft PR #125; exact-head CI pending.

- PR: https://github.com/beteh2121-prog/hageez/pull/125
- Branch: `feat/phase-2-serp-observation-core`; implementation head at this checkpoint: `5fff73864caa29a7b243e0ddfd87cf0c7faa96e2`.
- Captures supplied search-result observations with query, locale, market, device, observation time, source/provider, position, result type, title, optional URL/domain, bounded snippet and verification/reviewer fields.
- Supports organic and selected non-organic SERP feature categories without requiring a URL for every feature.
- Validation includes safe HTTP(S) URLs, source/provider and reviewer requirements, scope, position, text bounds and impossible calendar dates.
- Focused unit tests are included; exact-head CI has not yet been confirmed.

**Deliberate non-goals:** no live SERP integration, crawler, URL fetching, metric inference, database, persistence, UI, background jobs or paid dependency. Manual entry and editor verification remain first-class.

### Remaining Phase 2 sequence
- Obtain exact-head CI for corrected P2.2; do not treat its preceding failed run as evidence for the corrected commit.
- Complete P2.4 exact-head CI and review its domain boundaries.
- Then define the next research slice for grouping observations into comparable query/locale/market/device snapshots and deriving transparent, evidence-linked summaries. Do not infer ranking changes or competitor performance from incomplete or incomparable observations.


## 2026-12-30 — Phase 2 delivery status (supersedes earlier pending notes)

The following implementation milestones now have exact-current-head CI evidence:

| Milestone | PR | Current head | CI result |
|---|---:|---|---|
| P2.1 intent classifier | [#122](https://github.com/beteh2121-prog/hageez/pull/122) | `4eb4175e37364ab4309c3858e801e4c129a2e8a3` | [#52722728548](https://github.com/beteh2121-prog/hageez/actions/runs/52722728548) — 5/5 passed |
| P2.2 keyword clustering/content-type fit | [#123](https://github.com/beteh2121-prog/hageez/pull/123) | `de6fcb4e257de67b267e41f290cfd99b85f751f1` | [#52722858778](https://github.com/beteh2121-prog/hageez/actions/runs/52722858778) — 5/5 passed |
| P2.3 evidence/metric provenance | [#124](https://github.com/beteh2121-prog/hageez/pull/124) | `9edfb598ad0f20144bf97e265ddd495b26c2d325` | [#52719629054](https://github.com/beteh2121-prog/hageez/actions/runs/52719629054) — 5/5 passed |
| P2.4 SERP observation records | [#125](https://github.com/beteh2121-prog/hageez/pull/125) | `743b9b43aae19e9360ee1e9e3b83932f135dcb5c` | [#52720824589](https://github.com/beteh2121-prog/hageez/actions/runs/52720824589) — 5/5 passed |

All four PRs remain open and unmerged. P2.2 is stacked on P2.1. Temporary validation PR #126 is closed unmerged after its exact-head validation run succeeded. PR #122's CI workflow change enables validation for pull requests targeting feature branches as well as main.

### Next Phase 2 work package — comparable SERP snapshots and evidence-linked summaries

Build a deterministic, provider-neutral domain layer that groups observations only when query, locale, market, device and capture context are comparable. Produce summaries that link every statement to its supporting observations and explicitly disclose missing, stale, rejected or incomparable data.

Do not infer ranking movement, competitor performance, search volume, difficulty or causal SEO impact from incomplete or mismatched observations. Keep this slice manual-first and independent of Phase 1A persistence. Inspect the current implementation and Phase Execution Specification before fixing the final contract; do not add a live provider, crawler, database, UI or paid dependency as an assumed prerequisite.

Phase 1A remains open pending its separate authenticated non-production acceptance and production schema/migration provenance gates. Phase 2 progress does not waive those release gates.


## 17. Phase 2 implementation checkpoint — 2026-12-30

Phase 2 is actively implemented through five independently scoped domain work packages. All listed exact-head runs passed the repository's five required CI jobs; PRs remain open/unmerged.

| Work package | PR | Exact head | Exact-head CI | Scope |
|---|---:|---|---|---|
| P2.1 intent classification | [#122](https://github.com/beteh2121-prog/hageez/pull/122) | `4eb4175e37364ab4309c3858e801e4c129a2e8a3` | [#52722728548](https://github.com/beteh2121-prog/hageez/actions/runs/52722728548), 5/5 | Provider-neutral, explainable intent domain |
| P2.2 keyword clustering/content-type fit | [#123](https://github.com/beteh2121-prog/hageez/pull/123) | `de6fcb4e257de67b267e41f290cfd99b85f751f1` | [#52722858778](https://github.com/beteh2121-prog/hageez/actions/runs/52722858778), 5/5 | Deterministic grouping and six content-type compatibility |
| P2.3 evidence/metric provenance | [#124](https://github.com/beteh2121-prog/hageez/pull/124) | `9edfb598ad0f20144bf97e265ddd495b26c2d325` | [#52719629054](https://github.com/beteh2121-prog/hageez/actions/runs/52719629054), 5/5 | Typed evidence and honest metric availability/provenance |
| P2.4 manual SERP observations | [#125](https://github.com/beteh2121-prog/hageez/pull/125) | `743b9b43aae19e9360ee1e9e3b83932f135dcb5c` | [#52720824589](https://github.com/beteh2121-prog/hageez/actions/runs/52720824589), 5/5 | Validated manual observation records |
| P2.5 comparable snapshot analysis | [#127](https://github.com/beteh2121-prog/hageez/pull/127) | `0d4d06a2e5d952bf485e20bc477e3069734a90df` | [#52724741121](https://github.com/beteh2121-prog/hageez/actions/runs/52724741121), 5/5 | Comparable snapshots, evidence-linked summaries and cautious observed-difference reporting |

The CI suite comprises Blog CMS RLS tests, lint/TypeScript, isolated B2 diagnostic Worker build, unit tests and application/Cloudflare Worker build verification. Green CI verifies the tested commit; it does not by itself mean the PR is reviewed, merged, accepted for production or deployed.

### Current Phase 2 boundary and next decision

P2.1–P2.5 establish deterministic/manual-first domain foundations. No live SERP provider, crawler, arbitrary URL fetching, paid API, database persistence, production schema or editor UI has been added by these work packages. The next design checkpoint is the explicit pre-writing editor decision required by the Phase 2 execution spec: proceed, revise target/content type, gather more evidence or stop, with an override and rationale. Before coding it, verify whether existing Phase 1A project/brief contracts already represent this decision; avoid duplicating fields or workflows. Phase 1A acceptance remains a separate gate.

PR #127 is stacked on PR #125 and must be reviewed as part of that dependency chain. Temporary validation PR #128 has been closed unmerged after exact-head CI passed. PR #120's prior exact-head run #52724072125 passed 5/5; this documentation commit requires a new exact-head run.

## 18. P2.6 — editor-controlled pre-writing decision domain (2026-12-31)

**Status:** pure domain implementation exact-head CI passed; PR open/draft/unmerged. This is a domain milestone, not Phase 2 exit acceptance.

- PR: [#129](https://github.com/beteh2121-prog/hageez/pull/129)
- Branch/head: `feat/phase-2-prewriting-decision` / `be064a0ca63c9339994b93de35c7d48906d0827d`
- Base: PR #123 branch at `de6fcb4e257de67b267e41f290cfd99b85f751f1`.
- Exact-head CI: [run #52950430365](https://github.com/beteh2121-prog/hageez/actions/runs/52950430365), 5/5 jobs passed.
- Scope: deterministic recommendation from intent, confidence, content-type fit and explicit evidence-readiness assessment; editor-selected proceed/revise/gather-more-evidence/stop; required rationale and override reason; actor/time attribution; defensive runtime validation.
- Tests cover recommendation paths, no automatic stop, editor override, malformed enums, non-string timestamps, non-object records and tampered override fields.
- No UI, persistence, provider, crawler, database, production change or deployment.

### Remaining Phase 2 exit requirements

The Phase 2 execution specification requires more than this domain record. Still outstanding: integrate the workflow into the existing editor/research workspace; show explainable intent/confidence and evidence provenance; surface related terms/questions where supported by existing data; preserve a useful manual-only path; and exercise missing metrics, unsupported locale, provider outage/quota exhaustion and partial/malformed provider responses. Do not claim Phase 2 complete until those requirements and full phase exit tests are met.

**Next work package:** inspect existing Phase 1A UI and Phase 2 domain interfaces, then implement a minimal editor-facing integration using the existing workspace and content contracts. Keep provider selection/integration and persistence separate until their architecture and free-tier/terms/security gates are reviewed.


## 19. Phase 2 pre-writing editor workflow integration (2026-12-31)

**Status:** UI/domain vertical slice implemented; exact-head CI pending; PR #133 open/draft/unmerged and stacked on Phase 1A PR #118.

- PR: [#133](https://github.com/beteh2121-prog/hageez/pull/133)
- Branch/head: `feat/phase-2-prewriting-editor-workspace` / `60a3e516d04c98f3cd593b683bcf8a2a1c574d79`
- Base: Phase 1A PR #118 branch at `72fe2d86320f3d1958b72dac3ee9f775fe763359`.
- Temporary exact-head CI PR: #134. Run [#52960251765](https://github.com/beteh2121-prog/hageez/actions/runs/52960139664) was queued at checkpoint; run #52960098696 targeted the preceding head.
- The existing research workspace now displays deterministic/manual-only intent analysis, confidence, signals/explanation, content-type fit, explicit evidence-readiness assessment, recommendation and editor-controlled action selection. It requires rationale and override explanation.
- Existing brief confidence remains a separate editor assessment. Source counts are contextual only and never determine evidence readiness.
- The prepared decision record is local to the current browser session. The UI explicitly states it is not persisted. No database schema or RLS changes are included.
- The prior adapter test assertion expecting `high` was corrected to `moderate`, matching the actual deterministic analyzer output. Run #52959513775 is a failed historical head and must not be treated as current verification.

### Remaining Phase 2 requirements
Related-term/question presentation, durable decision history, provider error/quota/partial-response handling if/when a provider is selected, and the full phase acceptance matrix remain outstanding. Manual mode works without a provider; unsupported locales remain explicitly unclear. Phase 2 is not complete.

No production Supabase changes, merges, deployments, or paid provider integrations occurred.


## 20. Append-only pre-writing decision-history contract (2026-12-31)

**Status:** Design documented; no SQL or client persistence implemented.

- Contract: [AI_PRODUCT_DECISION_HISTORY_DATA_CONTRACT.md](./AI_PRODUCT_DECISION_HISTORY_DATA_CONTRACT.md).
- Preserve Phase 1A `seo_content_briefs.intent_confidence` as the editor's brief assessment. Phase 2 analyzer confidence remains a separate enum and is not translated into that column.
- Proposed separate `seo_prewrite_decisions` event table with project and evidence snapshots, analyzer version, intent/fit/evidence assessments, recommended/selected actions, rationale and override reason.
- Actor and timestamp are assigned by database trigger from `auth.uid()` and `clock_timestamp()`. Authenticated editor/admin SELECT/INSERT only; no UPDATE/DELETE/TRUNCATE app grants or policies; defensive mutation trigger.
- Project UUID is a snapshot identifier without an FK so project deletion cannot erase decision history. Project and source metadata are snapshotted.
- Read-only isolated test-project review confirms the existing three test-only migrations, SEO tables, RLS policies, audit triggers and grants. The minimal test `profiles` table is synthetic and must not be treated as production baseline.
- Repository delivery convention is `supabase/sql/` plus SQL tests included from `supabase/tests/blog_cms_rls.sql`; no `supabase/migrations/` baseline is assumed.
- PR #133 test correction head: `7142089febf3618e500e94b7c4a1eb87b8f1f618`; exact-head run #52960724257 pending at checkpoint. Prior run #52960251765 failed due to label casing and native required-field blocking of the custom override validation; both are corrected.
- PR #131 adapter branch has all five CI jobs passing on head `a71d595323c9fb3d3606ef3cdaf273f0194b8085`, run #52959941683.

**Next:** exact-head CI for PR #133, then implement/test the additive append-only SQL contract against isolated test only. No production migration, merge or deployment.


## 21. P2.7 editor integration and P2.8 decision-history persistence foundation (historical checkpoint; superseded)

### P2.7 — editor-facing workflow
- PR [#133](https://github.com/beteh2121-prog/hageez/pull/133), branch `feat/phase-2-prewriting-editor-workspace`, exact head `eae17f3a16f8747f6982d9917fc3c658e009fe8a`.
- Exact-head run [#52961125458](https://github.com/beteh2121-prog/hageez/actions/runs/52961125458) passed all five required CI jobs, including the full application/Cloudflare Worker build.
- Existing workspace UI displays manual-first intent and confidence, rule explanation/signals, content-type fit, explicit evidence readiness, recommendation, editor-selected action, rationale and override reason. Brief confidence is kept distinct from analyzer confidence.
- Decision draft is session-local and clearly labeled as not persisted. P2.7 is implementation/CI-verified, not yet merged or production-accepted.

### P2.8 — append-only persistence foundation
- PR [#135](https://github.com/beteh2121-prog/hageez/pull/135), branch `feat/phase-2-prewriting-decision-history-schema`, exact head `2535fb9f231db1488e688a9a6788d918347b1ec4`.
- Exact-head run [#52961346402](https://github.com/beteh2121-prog/hageez/actions/runs/52961346402) had four of five jobs passed; full Build verification was still in progress at the latest check. P2.8 remains CI-pending until all five jobs complete successfully.
- Test-only SQL artifact and RLS/immutability tests are in `supabase/sql/seo_prewrite_decision_history.sql` and `supabase/tests/seo_prewrite_decision_history.sql`. The test harness includes the new suite.
- The table stores immutable project, intent and evidence snapshots; records analyzer version and editorial decision; assigns actor and timestamp in the database; grants authenticated app roles only SELECT/INSERT; enforces editor/admin RLS; and blocks update/delete. No project FK is used so decision history survives project deletion.
- CI's disposable PostgreSQL RLS test job passed, including the new decision-history test suite. This does not yet validate the connected isolated Supabase test project.
- No SQL has been applied to isolated or production Supabase. After full CI and final review, the next validation target is isolated test project `bqqyypubmndfvonortbr`, never production.

### Next implementation sequence
1. Complete exact-head PR #135 CI.
2. Validate schema, grants, policies, triggers, indexes and behavior in the isolated test project.
3. Implement explicit durable save/reload and failure handling in the existing editor workflow, with actor/history display and regression tests.
4. Complete related-term/question UI and the full Phase 2 acceptance matrix; keep provider failure states conditional on selecting a real provider.
5. Preserve Phase 1A authenticated-browser and production-baseline gates as independent release blockers.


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


## 22. Current Phase 2 status — live GitHub and isolated-test evidence (2026-12-31)

### P2.1–P2.6 — domain foundations
- P2.1 PR #122: open/unmerged at `4eb4175e37364ab4309c3858e801e4c129a2e8a3`; exact-head run #52722728548 passed.
- P2.2 PR #123: open/unmerged at `de6fcb4e257de67b267e41f290cfd99b85f751f1`; exact-head run #52722858778 passed.
- P2.3 PR #124: open/draft/unmerged at `9edfb598ad0f20144bf97e265ddd495b26c2d325`; exact-head run #52719629054 passed.
- P2.4 PR #125: open/draft/unmerged at `743b9b43aae19e9360ee1e9e3b83932f135dcb5c`; exact-head run #52720824589 passed.
- P2.5 PR #127: open/unmerged at `0d4d06a2e5d952bf485e20bc477e3069734a90df`; exact-head run #52724741121 passed.
- P2.6 PR #129: open/draft/unmerged at `be064a0ca63c9339994b93de35c7d48906d0827d`; exact-head run #52950430365 passed.
- These are feature milestones, not accepted/merged Phase 2 delivery. Recheck all branch dependencies before any integration or merge.

### P2.7 — existing-workspace editor integration
- PR #133 is open/draft/unmerged at `eae17f3a16f8747f6982d9917fc3c658e009fe8a`; exact-head run #52961125458 passed 5/5.
- The existing research workspace displays manual-first intent analysis, analyzer confidence, content-type fit, explicit evidence readiness, recommendation, editor-selected action, rationale and override reason. The existing brief-confidence field remains separate.
- P2.7 by itself remains a UI slice; durable persistence is implemented in the follow-on PR #137.

### P2.8 — append-only decision-history schema and test acceptance
- PR #135 is open/draft/unmerged at `74b1ff5b0485eb305c8deb9215f452f50f96f191`; exact-head run [#52963340983](https://github.com/beteh2121-prog/hageez/actions/runs/52963340983) passed all five jobs.
- The SQL artifact defines project, intent and evidence snapshots; analyzer version; recommended/selected action; rationale/override reason; DB-assigned actor/time; editor/admin RLS; column-scoped INSERT; and UPDATE/DELETE/TRUNCATE defenses.
- The integration adds `submission_key` with a unique constraint on `(project_id, submission_key)` so a retry after an uncertain response can recover the already-created event.
- Isolated project `bqqyypubmndfvonortbr` has the test table with RLS/policies/grants/triggers/indexes. Transactional tests passed customer denial, editor insert, admin history visibility, invalid snapshots/evidence rejection, actor/time assignment, project-deletion retention, immutability and duplicate-key rejection. Tests rolled back; all feature tables have zero rows. Three test migration-history records remain unchanged; this artifact is not a migration.

### P2.8 editor persistence integration
- PR #137 is open/draft/unmerged on branch `feat/phase-2-prewriting-decision-history-persistence`, based on PR #133 head `eae17f3a16f8747f6982d9917fc3c658e009fe8a`.
- Current head: `419fe0b91ead1ec2d28f3cd36b35ca70c5e6b718`. Temporary validation PR #138 targets main to execute the complete CI workflow; exact-head run [#52965671902](https://github.com/beteh2121-prog/hageez/actions/runs/52965671902) is still in progress (Blog CMS RLS, lint/TypeScript and isolated B2 Worker build passed; Unit tests running; Build verification pending). The previous exact-head run exposed TypeScript test-indexing errors, which were corrected in this head.
- The branch adds the serializer, database insert, newest-first history query/display, DB-returned actor/time, and unique submission-key retry recovery. Tests cover snapshot serialization, whole-catalog content types, save/reload and duplicate recovery.
- No PR has been merged. The exact-head CI result and final diff review are required before treating this integration as verified.

### Remaining Phase 2 exit requirements
- Complete stale project/evidence context, request failure/retry, authorization denial and refresh/reload acceptance on the final UI branch.
- Complete related-term/question behavior without inventing provider data; keep it explicitly unavailable until a real source exists.
- Cover unsupported locales, unclear/mixed intent, all six content types, missing metrics and manual-only mode.
- Provider quota/outage/partial-response handling remains conditional on a provider being selected and approved.
- Phase 1A authenticated-browser acceptance and production migration/schema provenance remain separate release gates.
- Phase 2 remains **In progress**. The next action is to finish exact-head PR #137 CI and resolve any failures before further feature work.



## 23. P2.8 durable editor integration — exact-head CI closure (2026-12-31)

This section supersedes the earlier pending-CI statements in the Phase 2 checkpoint above.

- PR #137 remains open/draft/unmerged at `419fe0b91ead1ec2d28f3cd36b35ca70c5e6b718`, stacked on PR #133 head `eae17f3a16f8747f6982d9917fc3c658e009fe8a`.
- Temporary validation PR #138 targets main only. Exact-head Actions run [#52965671902](https://github.com/beteh2121-prog/hageez/actions/runs/52965671902) completed successfully with all five jobs passed: lint/TypeScript, Blog CMS RLS, isolated B2 diagnostic Worker build, unit tests and Build verification.
- PR #137 changes seven files: serializer/unit tests; existing SEO research workspace and component tests; append-only decision-history SQL; decision-history RLS tests; and the existing SEO research RLS test harness.
- The workspace now persists a prepared decision only after an explicit editor action, reloads newest-first immutable history, and displays actor/time returned by the database. Submission-key uniqueness supports safe retry recovery after an uncertain response. The payload does not supply database-owned actor/time/ID.
- Component tests cover save/reload and duplicate-key recovery; serializer tests cover six content types and snapshots. No current PR review threads or review submissions were present at checkpoint.
- PR #135 remains a separate open/draft schema-foundation branch at `74b1ff5b0485eb305c8deb9215f452f50f96f191`, CI 5/5 (run #52963340983). Its SQL file is the earlier schema-only version; the idempotent `submission_key` extension is present in PR #137's SQL and isolated test project. Keep that branch distinction accurate.
- PR #120 documentation branch is open/unmerged at `1878e76ecc27ae98babea511f558b87446458735`; exact-head CI run #52966028899 passed 5/5.
- Main remains `ca257b7721a91335a05c830a0720cd9487bac4ab`. No PR was merged and no production database, migration or deployment was changed.

### Next work package
P2.8 is implementation/CI-verified but not yet accepted for release. Review stale project/evidence context invalidation, authorization denial and network/database error/retry behavior; add missing component tests; rerun exact-head CI. Then finish related-term/question requirements and the full Phase 2 exit matrix. Phase 1A authenticated browser acceptance and production migration provenance remain separate blockers.


## 2026-12-31 — P2.8 expanded failure/stale-context tests (latest pending CI checkpoint)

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


## 2026-12-31 — P2.9 manual related-term/question capture checkpoint

PR #139 adds a manual-first candidate panel to the existing research workspace, backed by project-scoped persistence, provenance snapshots, editor/admin RLS, DB-owned audit fields, normalized duplicate protection and review status. Exact-head validation run [#52978624721](https://github.com/beteh2121-prog/hageez/actions/runs/52978624721) passed all five CI jobs at `406bf6272f584d412c710664c5954d4e4a65cd5b`. PR #139 remains open/unmerged and is stacked on PR #137. Temporary validation PR #140 is validation-only and must not be merged.

This is not automated keyword discovery: manual notes are explicitly distinguished from provider results and verified search intent. Do not fabricate keyword volume, difficulty, SERP, ranking or competitor data. Automated autocomplete and provider-powered suggestions remain deferred pending provider selection, free-tier review and a provenance contract.

**Next work package:** finish the Phase 2 acceptance matrix across all six HaGeez catalog content types, unsupported locales, ambiguous/mixed intent, missing metrics, evidence readiness and manual-only behavior. Keep Phase 1A authenticated-browser acceptance and production migration provenance as separate release gates. Production remains untouched.


## 2026-12-31 — P2.10 intent and keyword-planning acceptance tests

PR #141 adds direct unit coverage for the deterministic intent classifier and provider-neutral keyword-planning domain. The suite tests supported English intent categories, mixed/unclear/empty intent, whole-phrase boundaries, explicit brand signals, normalization, unsupported locales and the no-fabricated-metrics contract. Keyword-planning tests cover lexical deduplication/grouping, thresholds and the full six-content-type fit matrix across all six intent states.

Exact-head validation run [#52980486308](https://github.com/beteh2121-prog/hageez/actions/runs/52980486308) passed all five CI jobs at `475c91904b47bf153446472d64277364ee265e12`; the full suite passed 33 test files / 218 tests. PR #141 remains open/unmerged and is stacked on PR #139. Temporary PR #142 is validation-only and must not be merged.

**Remaining Phase 2 work:** integration-level acceptance of all six catalog types through the full workspace, project/evidence change invalidation and refresh/reload, unsupported locales and manual-only operation. Provider outage/quota/partial-response behavior remains conditional on selecting an actual provider. No production changes occurred.



## 2026-12-31 — P2.11 full-workspace acceptance suite (pending)

PR #143 adds test-only integration coverage through the existing research workspace for all six HaGeez catalog content types. For each type, the test creates a project, checks deterministic English intent and content-type fit, sets editor evidence readiness, persists a pre-writing decision, captures a manual related-term candidate, unmounts/remounts the workspace, and checks that the decision and candidate reload. The test uses a manual heuristic and makes no live SERP, ranking, volume or difficulty claims.

- Branch: `test/phase-2-workspace-integration-acceptance`
- Head: `7fdf7d9339b368469b98340903ccdb17014d5571`
- PR #143 is open/draft and stacked on PR #141; PR #144 is validation-only against main.
- Exact-head CI run #52981912109 is in progress. Do not mark P2.11 complete until all five jobs pass and the final diff is reviewed.
- The authorized isolated test database has the candidate and decision-history tables, five test migration records, and zero candidate/project/source rows after rollback acceptance. Production remains untouched.

**Next:** complete exact-head CI and focused review, then verify whether any remaining integration gaps require another test-only slice before Phase 2 exit. Phase 1A authenticated-browser acceptance and production migration/schema provenance remain separate release gates.


## 2026-12-31 — P2.11 evidence/project invalidation coverage update (current pending head)

- PR #143 remains open/draft and stacked on PR #141. Its current head is `716d8a9540066351a431bf293fc47f24c06facb4`; it extends the all-six-catalog workspace test with explicit assertions that adding a source invalidates a prepared decision and resets evidence readiness, and that switching projects clears the prepared decision and resets evidence readiness.
- The previous head `7fdf7d9339b368469b98340903ccdb17014d5571` passed all five jobs in run #52981912109 (33 test files / 219 tests). This result does not certify the newer head.
- Exact-head run #52982982279 for `716d8a9540066351a431bf293fc47f24c06facb4` is in progress. Blog CMS RLS, lint/TypeScript and isolated B2 Worker build have passed; unit tests are in progress; application/Cloudflare build is not yet complete. Do not mark the new head CI-verified until all five jobs pass.
- PR #144 validation-only branch was fast-forwarded to the same current head and targets main only; do not merge. PR #143 and #144 contain test-only changes.
- PR #120 docs branch head `8339c0018d90fc6d54e49240925bbce117e9232c` passed exact-head CI 5/5 in run #52982214942 before this documentation revision.
- The isolated test DB still has five test migration records and zero project/source/candidate/decision-history rows after rollback tests. Production remains untouched.

**Next action:** finish exact-head run #52982982279, review the final test diff and update this handover with the final CI result. Phase 2 remains In progress.


## 2026-12-31 — P2.11 exact-head integration acceptance completed

- PR #143 head `716d8a9540066351a431bf293fc47f24c06facb4` passed exact-head CI run [#52982982279](https://github.com/beteh2121-prog/hageez/actions/runs/52982982279): **5/5 jobs passed**, including application build and Cloudflare Worker build verification.
- Unit suite: 33 test files / 219 tests.
- The only changed file is `src/components/admin/SeoResearchWorkspace.test.tsx`. Coverage exercises all six catalog content types through project creation, intent/fit display, evidence readiness, durable decision save, manual related-term capture, unmount/remount and saved-state reload. Focused cases confirm that adding evidence or switching projects invalidates a prepared decision and resets evidence readiness.
- PR #143 remains open/draft/unmerged. PR #144 is a temporary validation-only PR against main and remains unmerged. PR #120 documentation head `d5cbe8c752953266b23e7266108aace7f97856b6` passed run [#52983431705](https://github.com/beteh2121-prog/hageez/actions/runs/52983431705), 5/5; its PR description now reflects the current head and CI.

**Phase 2 remains In progress.** P2.11 automated integration coverage is complete, but the phase exit review must still verify all explicit requirements and identify any missing acceptance cases. In particular, confirm unsupported-locale behavior, mixed/unclear intent, evidence-readiness transitions and manual-only behavior are covered before declaring Phase 2 complete. Provider outage/quota/partial-response cases remain conditional on selecting a real provider. Phase 1A authenticated browser acceptance and production schema/migration provenance remain separate release gates. No merge, production SQL, migration or deployment occurred.


## 2026-12-31 — Phase 1 naming and completion clarification

The AI product roadmap currently defines one Phase 1, “Product architecture and manual-first technical foundation.” The implementation work is tracked as Phase 1A for the initial research-workspace foundation. **There are no separately scoped Phase 1B or Phase 1C milestones in the current roadmap or execution specification.** They must not be represented as completed or pending. If the product owner wants A/B/C subdivisions, define their outcomes, dependencies and exit criteria first, then update all controlling documents consistently.

Phase 1A PR #118 remains open/unmerged. Its current implementation head `72fe2d86320f3d1958b72dac3ee9f775fe763359` passed exact-head CI run [#52687119927](https://github.com/beteh2121-prog/hageez/actions/runs/52687119927), 5/5. However, Phase 1A is **not complete**: credential-safe authenticated non-production browser acceptance remains unverified, and the production schema/migration baseline and historical provenance—including the original Storage bucket-creation migration—remain unresolved. PR #119 is a separate draft security-hardening proposal and does not close these gates. No production migration or deployment is authorized.

Phase 2 continues independently where dependencies permit. PR #143 head `bca438c589c611090758629435c3d6463bee92c2` passed exact-head CI run [#52985037299](https://github.com/beteh2121-prog/hageez/actions/runs/52985037299), 5/5. Phase 2 remains In progress pending its explicit exit review.


## 2026-12-31 — Important distinction: historical SEO Phase 1A–1D vs AI Assistant phases

The repository contains two related but distinct roadmaps. They must never be conflated:

1. `docs/seo-ai-search-implementation-roadmap.md` is the earlier **technical SEO implementation roadmap**. It explicitly defines:
   - **Phase 1A — shared technical SEO foundation** (complete/deployed).
   - **Phase 1B — product SEO** (technical layer complete for merchandise, KDP books, downloads/eBooks and public collection/category pages).
   - **Phase 1C — blog SEO** (technical layer complete for public articles).
   - **Phase 1D — SEO quality dashboard** (implemented/deployed; editorial metadata completion and authenticated visual acceptance still have separate outstanding work).
2. This document is the later **HaGeez AI SEO & AI-Search Assistant product roadmap**, with Phase 0 through Phase 12 (13 numbered phases). It defines a single Phase 1, “Product architecture and manual-first technical foundation.” Its implementation was informally tracked as Phase 1A in project-control history, but that label is not a claim that the earlier technical roadmap's 1A, 1B or 1C are the same work. Do not use the AI roadmap's single Phase 1 to erase or rename the historical 1A–1D milestones.

For clarity, future status reports must identify the roadmap by its full name. The earlier technical SEO milestones A–D have their own completion evidence; the later AI assistant Phase 1 research-workspace package remains open pending its acceptance gates. The AI assistant's Phase 2 is the current active development lane. No AI assistant Phase 1B or Phase 1C work packages have yet been formally approved in its 13-phase specification; do not infer their completion from the historical technical SEO 1B/1C milestones.


## 2026-12-31 — Phase 2 exit-review status

Phase 2's manual-first deterministic core is substantially implemented and CI-verified, but **Phase 2 remains In progress**. The current code covers the intent taxonomy, mixed/unclear handling, unsupported-locale fallback, six catalog content-type fit, lexical keyword clustering, editor-entered related terms/questions, explicit evidence readiness, pre-writing recommendations and all four editor decision actions, durable decision history, stale-decision invalidation and honest manual-only/no-metrics UI.

The exit review identified integration gaps: PR #145 defines shared search scope but it is not wired into the workspace or persisted; existing keyword evidence and SERP observation/snapshot contracts in PRs #124, #125 and #127 are not integrated into PR #143's workspace stack. Preliminary provider research is recorded, but no provider is approved. Live SERP/volume/KD and provider outage/quota/partial-response behavior remain unavailable. Authenticated non-production browser acceptance remains outstanding.

Next work package: reconcile the migration baseline and provenance, then plan integration of the existing PR #124/#125/#127 evidence models and shared PR #145 search context into the workspace. Do not duplicate observation contracts, create an ephemeral market field or apply a migration before the baseline is reproducible. Phase 2 is not complete and Phase 3 must not be declared active until Phase 2 exit criteria are satisfied.


## 2026-12-31 — Search-context contract review refinement

PR #145 now contains only the shared search-context contract (query, BCP-47 locale, language, market, device and content type); its final head `e99b51e528e62b614cfc2575c1301ad2ad8eb6fc` passed 5/5 in run #52991816916. PR #146 is validation-only and must not be merged. The shared context is not yet wired to workspace state or persistence.


## 2026-12-31 — Superseding correction: reuse existing P2.4/P2.5 records

The earlier Phase 2 exit review incorrectly described the manual-first SERP observation contract as absent. PR #125 already defines the result-observation record and PR #127 defines snapshot validation/comparison; their exact heads passed 5/5 CI (runs #52720824589 and #52724741121). PR #124 keyword evidence/metric provenance also passed 5/5 (run #52719629054). All remain open/unmerged and outside the PR #143 workspace stack.

PR #145 has been narrowed to a shared search-context domain contract (query, locale, language, market, device and catalog content type) and no longer adds a duplicate observation model. The remaining gap is composition/integration of the shared context and existing evidence/observation records into the editor workspace, plus target-market persistence and the separate provider-acquisition/keyword-suggestion adapter decisions.


## 2026-12-31 — Provider evaluation checkpoint

Preliminary free-first research found SearchApi.io advertises 100 free Google SERP requests with no card, but its third-party content rights, default result retention, US processing and Ethiopia/Amharic/Ge'ez quality need review before any use. SerpApi advertises 250 free searches/month but retains results 31 days by default and ZeroTrace is Enterprise-only; Brave requires a card; Google Custom Search JSON API is closed to new users and existing customers must transition by 2027-01-01. Google Search Console and Bing Webmaster APIs are free first-party monitoring sources, not competitor SERP substitutes. No provider is selected or integrated. Manual-first mode remains mandatory. See the detailed evaluation record in the Phase Execution Spec.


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


### Additional storage migration provenance findings

The earlier native CMS history was checked directly:

- PR #21 introduced `supabase/sql/blog_cms_initial_schema.sql`; it creates the `blog_media` metadata table but contains no `storage.buckets`, `storage.objects` or bucket-creation SQL.
- PR #28's editor image-upload change explicitly relied on a pre-existing `blog-media` bucket and contains no SQL migration.
- PR #29's Cloudflare R2 implementation and PR #30's Google Drive implementation changed application code/configuration only; neither contains a Supabase bucket migration.
- PR #31's B2 multi-account SQL and PR #36's B2 deletion SQL do not reference Supabase Storage buckets or objects.

This evidence makes it less likely that the missing `20261224153134_create_blog_media_storage_bucket` body is in the reviewed native-CMS PR history. It does not establish whether the bucket was created manually in the Supabase dashboard, by a separate unlocated SQL execution, or through another source. Keep its origin classified as **unrecovered/unknown**; do not fabricate a migration file or claim a complete baseline.


## 2026-12-31 — Superseding checkpoint: evidence-context integration verified

- PR #147 composes the existing Phase 2 keyword metric, SERP observation and snapshot contracts with shared `SearchContext` in `src/lib/seo/search-evidence-context.ts`; its focused tests are in `src/__tests__/lib/seo/search-evidence-context.test.ts`.
- Exact validated head: `334bc38d550117e85c2eee78722c3f04d37efd4f`. Validation-only PR #148 run [#52996513051](https://github.com/beteh2121-prog/hageez/actions/runs/52996513051) completed 5/5, including unit tests, lint/TypeScript, Blog CMS RLS, isolated B2 diagnostic Worker build, application build and Cloudflare Worker build verification.
- PR #147 remains open/draft and stacked on PR #145. PR #148 is validation-only and must not be merged. Existing PRs #124/#125/#127 remain open; reconcile their stacking/review state before any merge or closure.
- This package is pure domain integration. It does not wire the workspace UI, persist target market, call providers, scrape pages or change production data/schema.
- Phase 2 remains In Progress. Workspace integration is blocked on a durable target-market source: current Phase 1A project schema has locale, language and device but no market. Do not substitute locale/audience or use an ephemeral field. Phase 1 also remains open pending credential-safe authenticated non-production browser acceptance and a reproducible, reviewed migration baseline.
- Next: continue read-only migration provenance reconciliation for the unrecovered `20261224153134_create_blog_media_storage_bucket` and other baseline gaps. Only after baseline review should a test-only target-market migration and workspace wiring be designed.
- No production database changes, PR merges, deployments or provider integrations occurred.


## 2026-12-31 — Superseding live engineering checkpoint

PR #120 documentation branch head `09db5a6c4909a18ed1a915fbbcfeca863dcd626e` passed exact-head CI run [#53001071828](https://github.com/beteh2121-prog/hageez/actions/runs/53001071828), 5/5. PR #120 remains open/unmerged; no merge or deployment is implied.

PR #147's evidence-context composition remains open/draft/unmerged at `334bc38d550117e85c2eee78722c3f04d37efd4f`; validation-only PR #148 run [#52996513051](https://github.com/beteh2121-prog/hageez/actions/runs/52996513051) passed 5/5. PR #145 remains open/draft/unmerged at `e99b51e528e62b614cfc2575c1301ad2ad8eb6fc`. The evidence/context domain contracts are composed in PR #147, but not wired into workspace UI or project persistence.

**Phase 2 remains In progress.** The next feature integration is the existing evidence/observation/context contracts in the current research workspace. Persisted target-market context remains blocked on reproducible migration provenance; do not use locale/audience as a substitute or add ephemeral UI-only market state. No provider is selected and manual-first operation remains required. Phase 1 authenticated browser acceptance and production schema/security gates remain separate blockers.

The production read-only inventory was reconfirmed at 19 public tables (all RLS-enabled), 2 views, 19 public functions, 68 indexes, 39 policies, 18 non-internal triggers, 84 constraints and 5 extensions. Four Storage buckets currently exist: `avatars`, `blog-media`, `covers`, `downloads`. Eleven tracked SQL files provide base CREATE TABLE sources for only 11 of 19 production tables; the eight source-gap tables are `affiliate_clicks`, `download_purchases`, `downloads`, `kdp_books`, `merch`, `orders`, `profiles` and `webhook_logs`. The categories scripts represent different schema generations, and the original `20261224153134_create_blog_media_storage_bucket` migration body remains unrecovered. These files are not a verified ordered bootstrap.

**Next action:** finish read-only object-level reconciliation of tracked SQL versus the live production catalog, recording source-only/live-only differences. No production or isolated-test schema writes, PR merges or deployments occurred.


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


## 2026-12-31 — Coordinated delivery tracks (execution overlay)

The four tracks below coordinate parallel work; they do not replace or renumber the 13 phases.

| Track | Phase coverage | Delivery focus |
|---|---|---|
| A — Foundation and search intelligence | Phase 1 closure; Phase 2 | Existing research workspace, search context, intent/keyword intelligence, evidence contracts, manual-first UX |
| B — Research and content intelligence | Phases 3–4 | Deep research, competitor analysis, evidence-backed briefs and outlines |
| C — Writing and optimization | Phases 5–9 | Existing-editor assistance, entity/AI-search intelligence, diff-based optimization, internal links, pre-publish QA |
| D — Publishing and growth | Phases 10–12 | Existing publishing/export, monitoring and refresh, advanced differentiation |

### Acceleration without quality reduction
- Select work by critical-path dependency and user-visible value, not by phase-number ceremony.
- Deliver complete vertical slices with UI/domain behavior, authorization, error/empty/retry/reload handling and tests.
- Batch cohesive implementation and verification into fewer, well-scoped PRs. Avoid repeated documentation-only or validation-only PRs unless they isolate a real risk.
- Parallelize only work that has stable interfaces and no unresolved shared schema/runtime dependency.
- Keep database provenance/migration, production ACL/Auth hardening and deployment approvals as explicit gates. Continue safe provider-neutral/UI work in parallel when it does not depend on those gates.
- Keep all original phase deliverables and acceptance criteria intact. Report engineering progress separately from editor-visible product completion.
- Reuse the existing HaGeez research workspace, native Blog CMS editor, catalog models and publishing flows; do not build duplicate systems.

### Resume protocol
At every new session, verify the live main SHA, current PRs and branch heads, exact-head CI and the latest project-control checkpoint. Continue from its single next action. Treat ChatGPT memory as a reminder only; GitHub project-control is authoritative.


## 2026-12-31 — Phase 2 CI and schema-provenance checkpoint

### Exact-head verification
PR #149 implementation head `beec41cb596cfc3d0dc4b25fdec5adff09288927` passed exact-head run [#53010774773](https://github.com/beteh2121-prog/hageez/actions/runs/53010774773), 5/5 jobs. PR #149 remains open/draft/unmerged; PR #150 is a validation-only mirror and must not be merged.

### Database findings (read-only)
- Production project `ppyvxclxdyyvtrmeklqq` has five recorded blog/media migrations and no public `seo_%` tables. The research workspace schema is not installed in production.
- Isolated test project `bqqyypubmndfvonortbr` has five SEO tables with RLS enabled: projects, sources, briefs, candidates and pre-writing decisions.
- The test migration history does not include a matching `seo_prewrite_decision_history` entry even though that table exists and its tracked SQL artifact is available. Treat its application provenance as unresolved/out-of-band until proven otherwise.
- Target market remains absent from the persisted project schema; stored device values remain `all`, `desktop`, `mobile`.

### Phase status and next action
Phase 2 remains **In progress**. Do not treat the production task as a single-column market migration: production has no SEO research foundation. Continue read-only reconciliation of the test decision-history schema provenance and the complete production baseline. Then prepare one ordered, reviewed SEO schema rollout contract covering the full workspace foundation plus target-market/device requirements. No database writes, migrations, merges or deployments were made.


## 2026-12-31 — Isolated SEO schema drift discovered

The persistent isolated Supabase project is not yet a reproducible source baseline. Read-only comparison found that its SEO foundation tables contain profile foreign keys with `ON DELETE SET NULL`, despite the tracked foundation SQL explicitly requiring audit actor UUIDs to survive profile deletion without profile FKs. Its live source URL checks also omit the tracked embedded-credential rejection clauses. The `seo_prewrite_decisions` table exists with append-only protections but lacks a corresponding entry in the test project's migration history.

The ephemeral PostgreSQL CI suite executes tracked SQL artifacts separately; its green result does not establish that the persistent test project matches those artifacts. Do not repair or extend either Supabase project in place. Reconcile the untracked test setup and schema differences first, then establish a deterministic, reviewed replay source. Phase 2 remains In Progress; no database changes were made.


## 2026-12-31 — Superseding integrated Phase 2 candidate checkpoint

PR #153 now integrates persisted search scope (nullable target market and tablet device support) with the shared SearchContext, evidence and readiness contracts. Its exact head `cd90906e33174e7ade64665f0295dd8bcb030963` passed all 5/5 CI jobs in [run #53027598562](https://github.com/beteh2121-prog/hageez/actions/runs/53027598562). This supersedes earlier roadmap notes that said the integrated candidate had no persisted market/device fields. PR #153 is still draft/open/unmerged, and its SQL has only been exercised in ephemeral CI PostgreSQL.

The persistent isolated test project remains on the earlier schema: the live project table has no `target_market`, and its device check remains `all | desktop | mobile`. Its ledger contains five rows (identity baseline, SEO foundation, test auth bootstrap, candidate normalization, candidate evidence-host validation), but no table-creation migration for candidates or pre-write decisions. The recorded foundation has profile actor FKs with `ON DELETE SET NULL` and weaker source URL checks than the current hardened tracked artifact. Production still has only five blog/media migrations and no SEO workspace tables. The documentation branch exact head `e811245e98549f934f0a9b1869057655fbb839dd` passed 5/5 CI in [run #53028329851](https://github.com/beteh2121-prog/hageez/actions/runs/53028329851).

**Decision:** Phase 2 remains **In Progress**. Keep both persistent Supabase projects read-only. Do not apply the candidate market/tablet SQL, repair historical drift in place, create paid/chargeable database branches, merge PRs or deploy. Continue read-only migration-source reconciliation and prepare credential-safe authenticated non-production browser acceptance. Phase 1A browser acceptance and production schema/security provenance remain separate release gates.


## 2026-12-31 — Phase 2 vertical-slice checkpoint: manual SERP observations

PR #153 now includes a candidate end-to-end manual SERP observation capture/review panel backed by an additive RLS-protected SQL artifact. It records explicit query, locale, market, concrete device, timestamp, source/provider, position, result type and supplied result details. The saved project's `all` device setting requires an explicit actual capture device. New rows are forced to unverified; reviewer identity is assigned server-side from the authenticated user, and captured result facts are immutable after insertion through column-scoped grants.

The new table and trigger are included in ephemeral clean replay and deterministic catalog snapshot coverage. Snapshot SHA-256 is pinned as `0c6c6e9cc30e5dd693c483a569bfbb1a159b1ef4c4285fa1ab902a89ea1761d4`. Exact-head CI run #53031510032 for head `3f548f778a6ec0fa12076f9b4428f9d1ffbd59e2` has passed lint/TypeScript, isolated PostgreSQL schema/RLS/grant checks and the isolated B2 Worker build; unit tests were still running at this checkpoint. Overall CI must not be marked green until all jobs, including application/Cloudflare build, complete successfully.

This slice is manual/provider-entered only; no live search provider API or scraping is implemented. Keyword metric capture/persistence is still unfinished. Persistent Supabase projects remain read-only, and authenticated browser acceptance plus migration-provenance reconciliation remain release gates. Phase 2 remains **In Progress**; do not merge, apply SQL or deploy.


## 2026-12-31 — Phase 2 evidence capture vertical slices

The integrated PR #153 candidate now contains manual SERP observation capture/review and append-only keyword metric capture. SERP observations preserve query, locale, market, concrete device, timestamp, provider/source and result details; new rows start unverified, and reviewer identity is database-assigned. Keyword metrics support search volume, keyword difficulty, CPC, competition, impressions and clicks, with observed/provider-reported/estimated/unavailable statuses. Unavailable values are NULL; zero is valid; negative/non-finite values are rejected. Available values require a saved same-project evidence source, whose URL/title/publisher/capture time is snapshotted by the database. Metric facts are append-only.

Both panels are integrated with saved SearchContext and use explicit target-market and device scope. No search provider API, scraping, invented metric, persistent database change or deployment is involved.

Exact-head CI [#53033767935](https://github.com/beteh2121-prog/hageez/actions/runs/53033767935) for `e573290b229e43df8c103263bff9502cd7a52caf` has passed lint/TypeScript, isolated PostgreSQL replay/RLS/grant/provenance checks, schema snapshot verification and isolated B2 Worker build; unit tests and dependent application/Cloudflare build are still running at this checkpoint. Do not mark complete until all jobs pass. Persistent Supabase projects remain read-only. Authenticated browser acceptance and historical migration provenance remain open. Phase 2 stays **In Progress**.


## Superseding live execution checkpoint — 2026-12-31 (latest)

This section supersedes earlier pending statuses and stale candidate-head references above. It does not change or renumber the 13-phase roadmap.

### Current verified implementation
- **Phase 2 remains In Progress.** PR [#153](https://github.com/beteh2121-prog/hageez/pull/153) is the integrated draft/open/unmerged candidate at exact head `e573290b229e43df8c103263bff9502cd7a52caf`.
- Exact-head CI [#53033767935](https://github.com/beteh2121-prog/hageez/actions/runs/53033767935) passed **5/5**: lint/TypeScript; isolated PostgreSQL RLS + clean SEO replay + deterministic catalog snapshot; isolated B2 diagnostic Worker build; unit tests; application and Cloudflare Worker build.
- The integrated candidate includes persisted target-market and tablet scope, shared SearchContext, evidence/readiness contracts, related-term/question capture, pre-writing decision history, manual SERP observation capture/review, and append-only source-backed keyword metrics.
- Pinned clean-replay catalog snapshot SHA-256: `ef54ec555e0f0c61eacfe16bff929ec04b8d71750aae926f9d230259c1abc672`.
- CI validates the tracked SQL only in ephemeral PostgreSQL. It does not prove either persistent Supabase project's schema equivalence or authorize applying the SQL.

### Documentation CI
- PR #120's previous docs head `a3dc2f42e57fcdedfacc106c70f12618e6013894` passed **5/5** in [run #53034068095](https://github.com/beteh2121-prog/hageez/actions/runs/53034068095).
- A detailed provenance/CI checkpoint was added in commit `83797e3ce750c5111bc02f1e3b83b29a00d97e61`. New exact-head CI [#53034997320](https://github.com/beteh2121-prog/hageez/actions/runs/53034997320) is in progress; the prior docs run does not validate this newer commit.

### Persistent migration provenance
- Git first-add commits are foundation `763d021`, decision history `7e0c0d6`, and related-term candidates `1d041ab`.
- PR #137 records applying the decision-history schema to the isolated test project in rollback-tested acceptance.
- PR #139 records that the candidate table already existed in the isolated test project without a matching migration-ledger entry; the table was not recreated, while later hardening changes were recorded as test migrations.
- The live test ledger still lacks creation entries for both tables. Their creation events are out-of-band/unrecorded. Do not infer exact timestamps, rewrite history, or treat Git commits as database migrations.
- Production `ppyvxclxdyyvtrmeklqq` has no SEO workspace tables. Both persistent projects remain read-only.

### Remaining exit gates and next action
1. Complete the new documentation exact-head CI.
2. Finish read-only provenance reconciliation; if the original creation operation cannot be recovered, record it as an irrecoverable history gap and design a forward-only, reviewable bootstrap path.
3. Complete authenticated non-production browser acceptance for project/search-scope persistence, sources, SERP observations, keyword metrics and role restrictions. No persistent DB writes without explicit authorization.
4. Continue research-to-content-brief integration after these acceptance contracts are verified.

Do not mark Phase 2 complete, merge PRs, apply candidate SQL, deploy, or publish. The 13-phase roadmap and four-track accelerated delivery model remain unchanged.

## Superseding live implementation checkpoint — 2026-12-31

Live verification confirms Phase 2 remains **In Progress** on Track A. main is ca257b7721a91335a05c830a0720cd9487bac4ab. PR #153 remains draft/open/unmerged at e573290b229e43df8c103263bff9502cd7a52caf; exact-head CI run [#53033767935](https://github.com/beteh2121-prog/hageez/actions/runs/53033767935) passed 5/5 jobs. PR #120 remains open/unmerged at d472d50b6d3d368c5d59e12d541fecb8c4b03613; exact-head CI run [#53036380781](https://github.com/beteh2121-prog/hageez/actions/runs/53036380781) passed 5/5 jobs.

The previous pending status for documentation CI is superseded. The older run #53035170857 passed for commit 1f552097884c877c4a3ec26f131add2885aca7bc, but it was not the current PR #120 head. The current PR head was separately validated by run #53036380781.

The Phase 2 candidate still requires authenticated browser acceptance and migration-provenance reconciliation. Candidate SQL remains ephemeral-CI-only. Production and persistent test Supabase projects remain read-only. No merge, migration, deployment or persistent write occurred.

**Next:** complete credential-safe browser acceptance planning/execution without persistent writes; recover or explicitly classify out-of-band test-schema creation provenance; then proceed to research-to-content-brief integration. Preserve the 13-phase roadmap and four-track delivery strategy.
## Provenance and acceptance correction — 2026-12-31

Read-only PostgreSQL log investigation recovered statement records for the two out-of-band test-schema creations. The tracked file `supabase/sql/seo_prewrite_decision_history.sql` creates table `public.seo_prewrite_decisions`; its SQL submission is logged at `2026-12-31T12:25:49.408Z`, followed by a `submission_key` alteration at `12:28:35.638Z`. The candidate table creation SQL is logged at `13:43:33.379Z`; a duplicate CREATE attempt at `14:26:03.459Z` failed with SQLSTATE 42P07 because the relation already existed. Both tables exist in the current catalog. Neither has a corresponding creation entry in the five-entry migration ledger. These log records provide timing evidence, not permission to fabricate migration history.

Authenticated browser acceptance remains open. Current Vitest/Testing Library tests mock the Supabase client; package.json has no Playwright dependency and CI has no browser/E2E job. Next, design a disposable authenticated browser test environment and suite. Keep persistent production and test Supabase projects read-only, and do not add persistent test users or schemas without explicit authorization.