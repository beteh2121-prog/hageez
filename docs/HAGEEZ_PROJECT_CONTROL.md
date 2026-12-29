# HaGeez Project Control — AI Product Continuity and Handover

**Purpose:** durable handover for every new ChatGPT/developer session  
**Last verified:** 2026-12-29  
**Repository:** https://github.com/beteh2121-prog/hageez  
**Default branch:** main

> Read this file first in every new AI-product development chat. Then read the master specification and roadmap, verify live GitHub state, and continue from the exact next task. This file is a handover index, not a substitute for live verification.

## 1. Project identity and product boundaries

- **Parent project:** HaGeez Ethiopian Orthodox digital ecosystem and marketplace.
- **AI product:** unified whole-catalog SEO, research, content intelligence, optimization and AI-search readiness assistant.
- **Original product foundation:** user-uploaded Product Blueprint: AI-Powered SEO & AI-Search Blogging Assistant.
- **Whole-catalog extension:** blog articles, Fourthwall merchandise, Amazon KDP affiliate books, eBooks/digital downloads, collections/categories and future content types.
- Preserve the original blueprint. Do not reduce the product to a manual research workspace or blog-only tool.
- Reuse current HaGeez CMS, editors, catalog models, metadata/schema helpers and publishing workflows. No parallel CMS/editor/publisher.

## 2. Required reading order for every new chat

1. This file: current phase, next task, blockers and exact references.
2. [AI Product Master Specification](AI_PRODUCT_MASTER_SPEC.md): product vision and requirements.
3. [AI Product Implementation Roadmap](AI_PRODUCT_IMPLEMENTATION_ROADMAP.md): phases, dependencies and acceptance.
4. [Detailed Phase Execution Specification](AI_PRODUCT_PHASE_EXECUTION_SPEC.md): engineering work packages, workflows, architecture boundaries, security, tests, dependencies and exit criteria for all 13 phases.
5. [HaGeez Project Master](../HAGEEZ_PROJECT_MASTER.md): live application architecture, operational safety and integration rules.
6. [Original AI blueprint working reference](seo-ai-search-blogging-assistant-blueprint.md).
7. [Existing implementation roadmap](seo-ai-search-implementation-roadmap.md).
8. [Phase 1 architecture audit](seo-ai-search-phase-1-architecture-audit.md).
9. Read only the relevant feature, security, migration and PR files needed for the task.

At session start, verify:
- main SHA and target branch SHA;
- current PR state, exact head SHA and base SHA;
- latest CI for that exact head (not merely a prior commit);
- relevant deployment run and production smoke when the task touches deployed behavior;
- current Supabase project identity and live schema/migration state when database work is involved;
- relevant Cloudflare Worker configuration/runtime when applicable.

Never treat historical values in this document as current without checking.

## 3. Non-negotiable working rules

- Keep work on the current project and current roadmap; do not drift into unrelated tasks.
- Do not ask the user to repeat facts already recorded in the repository or accessible project context.
- Do not restart completed audits or duplicate existing features.
- Explain architecture and tradeoffs before major implementation.
- Prefer free tools/free tiers; verify limits and terms. Do not assume paid subscriptions.
- Recommend another AI coding tool only when it is materially better for a concrete task; explain the reason, exact delegation scope and what ChatGPT will continue doing.
- Preserve working functionality; make the smallest safe additive change.
- Clearly distinguish verified facts, assumptions, proposals and unverified items.
- Do not invent provider metrics, citations, test outcomes, deployments or completion claims.
- Use branches and PRs for repository changes; do not commit directly to main unless explicitly authorized.
- No production SQL/DDL, migration application, data writes, permission changes, deployment, merge, or destructive operation without explicit authorization.
- Never expose credentials, tokens or secrets.
- For Supabase, verify the exact HaGeez project reference in [HAGEEZ_PROJECT_MASTER.md](../HAGEEZ_PROJECT_MASTER.md); never substitute another project.
- For deployment, follow the current HaGeez Cloudflare architecture; do not reintroduce Vercel.

## 4. Current verified baseline at this handover

### Repository
- Repository: `beteh2121-prog/hageez`.
- Default branch: `main`.
- Main SHA verified from GitHub: `ca257b7721a91335a05c830a0720cd9487bac4ab`.
- Main commit records the unified whole-catalog research assistant architecture (PR #117).
- The four continuity documents are being introduced on a separate documentation-only branch (PR #120); they are not present on main until reviewed and merged.

### Existing documentation and architecture
- `HAGEEZ_PROJECT_MASTER.md` is the top-level application/operations handover.
- `docs/seo-ai-search-blogging-assistant-blueprint.md` is the existing product blueprint copy.
- `docs/seo-ai-search-implementation-roadmap.md` records the technical SEO foundation and earlier implementation status.
- `docs/seo-ai-search-phase-0-audit.md` records the read-only baseline audit.
- `docs/seo-ai-search-phase-1-architecture-audit.md` records the additive whole-catalog research architecture.
- Existing technical SEO work includes metadata/schema infrastructure and an SEO dashboard; do not rebuild it as part of the AI assistant.

### PR #118 — unified whole-catalog research workspace
- URL: https://github.com/beteh2121-prog/hageez/pull/118
- State verified: open, not merged, not draft.
- Branch: `feat/unified-seo-research-workspace-phase-1a`.
- Exact head verified on 2026-12-29: `3bfe0baa698c8dbb3e9fb1810bc50d4647904eb2`.
- Base: `main` at `ca257b7721a91335a05c830a0720cd9487bac4ab`.
- Latest exact-head CI verified on 2026-12-29: run `52483512674`, all five jobs passed against the exact head above.
- PR adds a manual-first research workspace, three additive research tables in isolated SQL, RLS policies/tests and protected admin UI. Source URLs are stored but not fetched.
- No production migration or deployment has occurred for this PR.
- Outstanding gates: authenticated admin/editor UI acceptance against a prepared non-production schema; reviewed Supabase CLI baseline/history reconciliation and migration preparation; full review before any separately authorized production rollout.
- Keep PR #118 open until gates and review are complete. Do not merge or deploy based only on CI success.

### PR #119 — separate production security-hardening proposal
- URL: https://github.com/beteh2121-prog/hageez/pull/119
- Last verified state: open, draft, unmerged.
- Branch: `security/production-rls-view-hardening`.
- Last verified head: `e01c6887c5be948fcd9f5084842ad9bf2d8ebc4e`.
- Review-only SQL and isolated tests; production not changed.
- Keep this security work separate from the AI product workspace. Reverify before acting.

### Supabase and migrations
- Authoritative project reference recorded in the master guide: `ppyvxclxdyyvtrmeklqq`.
- Prior read-only inventory found five production migration-history records and no complete repository Supabase CLI migration baseline.
- The three Phase 1A research tables are absent from the live schema as of the last recorded read-only check.
- Do not run production DDL, migrations, history repair or schema writes without explicit approval and exact target verification.
- Recheck live project and migration state before any future database decision.

## 5. Current roadmap position

| Phase | Name | Current position |
|---|---|---|
| 0 | Project recovery, original vision and engineering baseline | Existing read-only audits documented; continuity documents being formalized |
| 1 | Product architecture and manual-first foundation | Architecture audited; Phase 1A workspace PR #118 open and awaiting acceptance gates |
| 2 | Search-intent validator and keyword intelligence | Not started |
| 3 | Deep analysis and research intelligence | Not started |
| 4 | Competitor research, outline and content strategy | Not started |
| 5 | Existing-editor writing assistance | Not started |
| 6 | SEO entity and AI-search fact intelligence | Not started |
| 7 | Diff-based Auto-Optimize agent | Not started |
| 8 | Bidirectional internal linking | Not started |
| 9 | Pre-publish QA | Not started |
| 10 | Publishing, export and distribution | Not started |
| 11 | Post-publish monitoring and refresh | Not started |
| 12 | Advanced differentiation and commercial readiness | Not started |

**Important:** This is the AI-product roadmap. It is separate from the earlier technical SEO foundation phases recorded in the existing implementation roadmap. Do not confuse completion of product SEO metadata/dashboard work with completion of this AI assistant.

## 6. Documentation continuity PR — current verified status

- PR #120: https://github.com/beteh2121-prog/hageez/pull/120
- Title: `docs: establish AI product continuity and detailed roadmap`.
- Branch: `docs/ai-product-continuity-system`.
- Current verified state at the last live check (2026-12-29): open, unmerged, not draft; GitHub reported mergeable after the latest check update.
- Exact head verified on 2026-12-29: `49aede62673baf2352c9e0c1260c7714ed7570fa`; exact-head CI run `52413448850` completed successfully across all five jobs. This audit does not authorize merge.
- Base: `main` at `ca257b7721a91335a05c830a0720cd9487bac4ab`.
- Changed files: exactly four Markdown documents:
  1. `docs/AI_PRODUCT_MASTER_SPEC.md`
  2. `docs/AI_PRODUCT_IMPLEMENTATION_ROADMAP.md`
  3. `docs/AI_PRODUCT_PHASE_EXECUTION_SPEC.md`
  4. `docs/HAGEEZ_PROJECT_CONTROL.md`
- Exact-head CI run [#52413448850](https://github.com/beteh2121-prog/hageez/actions/runs/52413448850) completed successfully against head `49aede62673baf2352c9e0c1260c7714ed7570fa`. All five jobs passed: lint/TypeScript, Blog CMS RLS tests, unit tests, isolated B2 diagnostic Worker build, and application/Cloudflare Worker build.
- The previous statements that this PR contained three files, used head `d04b1ba63bbe4fee7556288f4a45f5e88d034e7d`, or was waiting for run `52408096328` are obsolete and must not be used as current status.
- PR #120 remains a documentation-only proposal. The successful CI validates this exact documentation head; it does not authorize merge. Do not merge automatically.

### Original-source comparison finding

The uploaded original AI blueprint (236 lines) was compared directly with the GitHub copy `docs/seo-ai-search-blogging-assistant-blueprint.md` on `main` (248 lines). They are **not verbatim copies**: the GitHub title differs, it adds document-status/reference material, and it contains formatting and wording edits. The uploaded source remains the original authority. Do not overwrite it or claim the GitHub copy is byte-for-byte identical. A dedicated requirement traceability review should distinguish preserved requirements from editorial adaptations and additions.

### PR #120 review outcome and remaining decision

- Four documentation files are present and were fetched from the PR branch.
- The master specification, 13-phase roadmap and detailed phase execution specification are part of this PR; they are planning/continuity artifacts, not proof that later phases are implemented.
- The current control document contained stale, contradictory PR #120 details. This revision reconciles the status with live PR metadata and exact-head CI.
- User review/normal authorization remains required before merge. No merge is performed by this handover update.

## 7. Exact next actions

1. **Unblock Phase 1A non-production acceptance:** the latest linked Supabase project listing exposes only the authoritative production project `ppyvxclxdyyvtrmeklqq`; read-only lookup of the previously designated test project `gbtvtdiyxbhidjhegeih` returns a permission error. Restore read access to that isolated project or provide an already-existing no-cost test project. Do not use production as staging and do not create a paid branch/project.
2. Once a safe test target is accessible, verify its identity and schema, prepare only a reviewed test-only baseline from the recovered profile/role contract, and run authenticated editor/admin/customer acceptance for project, source and brief lifecycle. Do not copy production data or the broad production profile UPDATE policy.
3. In parallel with that acceptance, reconcile the complete production schema and five recorded migration-history entries against repository state through a reviewed Supabase CLI baseline. Do not invent historical migrations or apply DDL.
4. Keep PR #118 open until non-production acceptance, migration-baseline review, full diff/security review and the required human review are complete. PR #120 is documentation-only and has exact-head CI success; it remains open/unmerged pending the owner's review decision. PR #119 remains a separate draft security proposal.

**Production status:** no production SQL/DDL, data writes, grants/policies, migrations, merges or deployments were performed in this session. No new Supabase project or paid resource was created.

## 8. Session handover template

At the end of every substantial work session, update this file with:

- Date/time and exact current branch/head.
- Phase and work package.
- What was inspected (paths, APIs, PRs, services).
- What changed (paths, commit, PR).
- Verification with exact CI/run IDs and conclusions.
- Database/migration/deployment status, including explicit “not changed” statements.
- Decisions and rationale.
- Open risks, blockers and unverified items.
- One exact next action, with no unrelated suggestions.

When a session ends mid-task, record the last completed step and the next precise operation. Do not mark partially completed work as done.

## 9. New-chat kickoff instruction

Paste this into a new conversation if needed:

> Continue as lead developer on the HaGeez AI SEO & AI-Search Assistant project in repository `beteh2121-prog/hageez`.
>
> **Required reading — fetch these files from the live GitHub repository before doing any work:**
> 1. `docs/HAGEEZ_PROJECT_CONTROL.md` — current status, blockers and exact next action.
> 2. `docs/AI_PRODUCT_MASTER_SPEC.md` — authoritative product scope and requirements.
> 3. `docs/AI_PRODUCT_IMPLEMENTATION_ROADMAP.md` — 13-phase sequence and tracking.
> 4. `docs/AI_PRODUCT_PHASE_EXECUTION_SPEC.md` — detailed engineering execution requirements for all 13 phases.
> 5. `HAGEEZ_PROJECT_MASTER.md` — wider HaGeez architecture and operating rules.
> 6. `docs/seo-ai-search-blogging-assistant-blueprint.md` — original AI blueprint working copy; remember the uploaded original remains authoritative where wording differs.
> 7. Relevant existing SEO/AI audits, implementation records, CMS docs and source code for the current task.
>
> **Original reference material:** retain the supplied Surfer SEO YouTube channel reference: https://youtube.com/@surferseo . Check the relevant tutorial/reference video when it materially informs the task. Do not claim a specific video is the user's original video unless the exact video is confirmed.
>
> **Before continuing:** verify live main SHA, current branches and PRs, exact PR head SHAs, CI for those exact heads, changed files and review state. Check Supabase/Cloudflare only when relevant. Do not rely on old chat summaries as current evidence.
>
> **Execution rules:** identify the exact current phase and unfinished work from the project-control file; continue from that point without restarting or drifting into unrelated topics. Preserve the original end-to-end product vision and whole-catalog scope (blog, Fourthwall merchandise, KDP affiliate books, downloads/eBooks and collections/categories). Use free tools/free tiers by default. Reuse existing HaGeez editors, catalog models and publishing workflows. Explain any material AI-tool delegation before doing it.
>
> Do not invent implementation state, provider capabilities, test results or completion. Distinguish verified facts, proposals and unknowns. Do not change production SQL/DDL, data, RLS/permissions, credentials, secrets, migrations, deployment targets, merge PRs or deploy without explicit user authorization. Make additive, minimal changes; test regressions; update the project-control handover with evidence, exact commit/PR and the next action.
>
> **Your first response must summarize the verified current project position and the single next action, not repeat the entire roadmap.**

## 10. Change log

- 2026-12-29: Initial continuity handover created from the original user instructions, original AI product blueprint, existing GitHub documentation, live main/PR metadata and exact-head CI evidence. Documentation branch: `docs/ai-product-continuity-system`.


## 11. Detailed 13-phase execution specification — added 2026-12-29

- Added [AI_PRODUCT_PHASE_EXECUTION_SPEC.md](AI_PRODUCT_PHASE_EXECUTION_SPEC.md) on the documentation branch.
- This companion document expands every phase (0–12) with outcome, user workflow where relevant, detailed work packages, architecture/data boundaries, security and failure handling, tests/exit criteria, dependencies and phase-specific risks.
- The original roadmap remains the concise phase index and tracking document; the new specification is the deeper engineering reference.
- These documents are planning specifications, not evidence that the features have been implemented. Proposed logical contracts are not approved database migrations.
- The roadmap now links to the detailed execution specification.
- No application code, production SQL/DDL, database data, permissions, secrets, deployment configuration or production environment was changed.

### Current documentation branch handover

- At the start of this live verification, PR #120 branch `docs/ai-product-continuity-system` was at `49aede62673baf2352c9e0c1260c7714ed7570fa`.
- Exact-head CI run [#52413448850](https://github.com/beteh2121-prog/hageez/actions/runs/52413448850) passed all five jobs on that SHA.
- This handover update changes only this Markdown file on the PR #120 branch. The resulting new commit must receive its own exact-head CI; the earlier successful run does not validate the new documentation commit.
- PR #120 remains open and unmerged. Do not merge automatically.
