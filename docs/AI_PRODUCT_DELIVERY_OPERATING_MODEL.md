# HaGeez AI Product — Accelerated Delivery Operating Model

**Status:** Mandatory delivery and collaboration guidance  
**Effective:** 2027-01-01  
**Applies to:** HaGeez Unified SEO & AI-Search Content Assistant and related HaGeez engineering work

## 1. Objective

Increase delivery speed without lowering engineering quality. Optimize for completed, integrated, usable product capabilities—not the number of audits, branches, commits, CI polls, or documentation pages.

The default approach is **build-first, evidence-led, risk-proportionate engineering**. Do not repeat investigations whose answer is already established in current code, tests, logs, or project records. Do not postpone implementation for documentation-only activity unless documentation is the actual deliverable or a safety/architecture decision is genuinely blocking.

## 2. Delivery balance

Use the following as a planning guide, not a time-tracking quota:

- **Build and integration: about 70%** — implement usable vertical slices, connect UI/API/data contracts, and remove the user's real workflow friction.
- **Verification and review: about 20%** — run the smallest relevant checks first, then the required security/regression/build gates.
- **Documentation and handover: about 10%** — record decisions and verified outcomes once, in the authoritative files.

Adjust the balance when a task is unusually security-sensitive, production-impacting, or primarily documentation work. The percentages never override required quality gates.

## 3. Work in complete vertical slices

Prefer a small number of coherent, end-to-end product increments over long sequences of preparatory audits or isolated scaffolding.

Each slice should define:
1. User-visible outcome and supported content types.
2. Existing architecture and components to reuse.
3. Data/API/UI contract and ownership boundaries.
4. Role, authorization, provenance, and failure behavior.
5. Automated acceptance tests.
6. Integration point and observable completion criteria.

Build the smallest complete slice that delivers meaningful user value. Avoid starting dependent features before their contracts are stable, but do not block independent work unnecessarily.

For the AI assistant, preserve the 13-phase roadmap and its four coordinated tracks:
- **Track A — Foundation and search intelligence:** Phases 0–2.
- **Track B — Research and content intelligence:** Phases 3–4.
- **Track C — Writing and optimization:** Phases 5–9.
- **Track D — Publishing and growth:** Phases 10–12.

These tracks are a coordination model, not a phase renumbering. Phase 2 remains In Progress until its documented acceptance gates pass. The next product increment should move toward a usable, integrated search-intent and keyword-intelligence workflow rather than expanding preparatory documentation indefinitely.

## 4. Parallel execution and integration

Use parallel work only when tasks are genuinely independent and have explicit contracts. Suitable parallel work may include:
- UI implementation against an agreed typed contract while isolated SQL tests are authored.
- Independent test coverage for separate components.
- A focused security review of a stable diff while implementation continues elsewhere.
- Documentation updates based on already verified results.

Before parallelizing, define shared interfaces, file ownership, dependencies, and integration order. Do not let parallel workers independently redesign the same schema, route, shared types, or document.

Prefer a coordinated feature branch/PR containing a coherent vertical slice. Split PRs only when changes are independently reviewable, have a clear dependency boundary, or need separate authorization/release treatment. Avoid creating multiple validation-only or overlapping PRs that increase merge and CI overhead without adding independent value.

Integrate continuously. Run targeted tests after each meaningful change; run the full required CI suite on the final exact head. Never infer that a newer commit is validated by an older successful run.

## 5. Verification without waste

Use a risk-based verification ladder:

1. Inspect relevant implementation and existing tests once.
2. Run the narrowest test that can falsify the change.
3. Add or update tests for the changed behavior and its failure/security boundaries.
4. Run type/lint/unit/integration/build checks required by the repository.
5. Check exact-head CI once it has had a reasonable opportunity to complete; poll only pending jobs that affect the decision.
6. Verify deployed behavior only when deployment is authorized and the task actually changes deployed behavior.

Do not repeatedly re-run successful checks without a new code change or new evidence. Do not repeatedly inspect the same unchanged logs. Maintain a concise evidence ledger: commit SHA, test command or CI run, result, and what that result proves—and does not prove.

The following are not interchangeable:
- Mocked UI tests do not prove real browser authentication.
- Ephemeral PostgreSQL tests do not prove a persistent Supabase project is a clean replay.
- CI success does not prove production behavior.
- A successful deployment does not prove every route or integration works.

## 6. Preserve mandatory quality and safety gates

Speed must not weaken:
- Authentication, authorization, RLS, grants, role boundaries, and least privilege.
- Evidence provenance, source ownership, metric status, audit identity, and immutable history where required.
- Input validation, safe URL handling, secret hygiene, and error handling.
- Regression tests for existing CMS, catalog, product, book, download, checkout, and SEO behavior.
- Reproducible schema/migration provenance and disposable test environments.
- Explicit approval before production SQL/DDL, persistent data writes, permission changes, merges, deployments, publishing, destructive changes, or paid services.

Use isolated CI PostgreSQL or a disposable local environment for database integration tests. Keep both persistent Supabase projects read-only unless the user explicitly authorizes a specific operation. Never claim a test database is disposable unless its lifecycle and reset mechanism are actually established.

## 7. AI tool coordination

ChatGPT remains the default lead for architecture, task decomposition, implementation, integration, verification, and handover when it can perform the work well.

Consider another tool only when a concrete task-specific advantage is likely:
- **Claude (free availability/limits must be checked):** independent review of a complex design, large diff, or security-sensitive implementation can provide a useful second perspective. Give it a bounded review brief and ask for findings with file/line evidence; do not delegate the entire project or assume its review is correct.
- **Codex or another coding agent:** consider it for a bounded repository implementation when its available free tier, repository access, and execution environment materially improve direct code editing/testing. Verify availability and limits before recommending it.
- **Other tools:** use only when they offer a demonstrated capability needed for the task and a free path is available.

Do not send the user away to another AI merely because a codebase is large. Do not claim one model is universally faster or better without task-specific evidence. Explain any proposed delegation before proceeding: why it helps, exact scope, free-tier uncertainty/limits, and what ChatGPT will continue to own. Treat external AI output as untrusted code/review; inspect, test, and integrate it.

## 8. Documentation discipline

Maintain one authoritative record for each kind of information:
- Project control: current phase, exact next task, blockers, and handover state.
- Master specification: durable product requirements and boundaries.
- Roadmap: phase dependencies and acceptance.
- Phase execution specification: detailed implementation contracts and quality gates.
- Delivery operating model: how work is organized and accelerated.
- Checkpoint documents: dated evidence snapshots, not a replacement for live verification.

Update the relevant document in the same task when a durable decision or verified status changes. Do not copy the same long status report into several files. Link to the detailed source instead. Preserve historical records and label superseded facts clearly.

## 9. New-chat continuity protocol

At the beginning of a new HaGeez AI-product chat, use the prompt below. The assistant must inspect the live repository and current PR/CI state; this document and old chat summaries are not proof of current status.

### Copy/paste starter prompt

> Continue the HaGeez Unified SEO & AI-Search Content Assistant as lead developer, architect, and AI-tool coordinator. First read these live GitHub files from `docs/ai-product-continuity-system` while PR #120 is open/unmerged; after it is merged, read them from `main`: `docs/HAGEEZ_PROJECT_CONTROL.md`, `docs/AI_PRODUCT_MASTER_SPEC.md`, `docs/AI_PRODUCT_IMPLEMENTATION_ROADMAP.md`, `docs/AI_PRODUCT_PHASE_EXECUTION_SPEC.md`, `docs/AI_PRODUCT_DELIVERY_OPERATING_MODEL.md`, `HAGEEZ_PROJECT_MASTER.md`, and `docs/seo-ai-search-blogging-assistant-blueprint.md`. Also inspect the current implementation and only the relevant supporting docs.
>
> Verify the live GitHub main SHA, active PRs and exact head SHAs, latest exact-head CI, and current phase before deciding what to do. Continue from the exact next unfinished task in Project Control; do not restart completed work, invent state, or ask me to repeat information already in the repo.
>
> Use the accelerated delivery model: build complete, user-visible vertical slices; aim for roughly 70% building/integration, 20% verification, 10% documentation as a flexible planning guide; parallelize genuinely independent tasks behind explicit contracts; minimize overlapping branches, duplicate audits, repeated CI polling, and documentation-only cycles. Keep the 13-phase roadmap and four tracks intact. Phase 2 remains In Progress until all acceptance gates are met.
>
> ChatGPT should own architecture, implementation, integration, testing, and handover where capable. Recommend Claude, Codex, or another tool only when there is a concrete task-specific advantage and a free path; explain the exact bounded delegation and what ChatGPT will retain. Do not assume paid plans or APIs.
>
> Preserve all existing quality gates: security/RLS/roles, evidence provenance, tests, migration reproducibility, regression protection, and exact-head CI. Production Supabase and persistent test Supabase remain read-only. No production SQL/DDL, persistent data writes, permission changes, merge, deploy, publishing, destructive action, or paid service without my explicit authorization. Cloudflare Workers only; do not reintroduce Vercel.
>
> Give concise, evidence-backed updates. Do not spend multiple turns re-reporting unchanged status. Start by identifying the exact next implementation task and proceed with the smallest safe, meaningful vertical slice.

## 10. Current handover reminder

This operating model changes how work is delivered; it does not change the product specification, phase acceptance criteria, architecture, security posture, or release authorization. When a faster path conflicts with a mandatory quality gate, keep the gate and improve the workflow around it.
