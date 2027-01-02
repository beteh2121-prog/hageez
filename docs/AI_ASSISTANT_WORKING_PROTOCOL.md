# HaGeez AI Assistant Working Protocol

**Status:** Mandatory operating procedure for AI assistants and developers  
**Repository:** https://github.com/beteh2121-prog/hageez  
**Default branch:** `main`

## Purpose

Keep work accurate and continuous across long-running conversations. The repository—not conversational recall—is the durable source of truth. Follow this protocol before making project claims, recommendations, or changes.

## 1. Read the source of truth before project work

At the start of every HaGeez development task, and again whenever the task changes materially:

1. Read the current `HAGEEZ_PROJECT_MASTER.md` from the active default branch. Treat it as the primary handover and operating guide.
2. Read the relevant detailed documents linked by the master guide, including feature specifications, architecture notes, migration records, and current phase plans.
3. Inspect the current repository state relevant to the task: source files, package scripts and dependencies, configuration, migrations, RLS policies, tests, workflows, deployment settings, branches, pull requests, and recent commits as applicable.
4. Check the latest CI/workflow and deployment status before stating that a change passed, merged, or shipped.
5. Reconcile documentation with current code and verified GitHub/Supabase/Cloudflare state. If sources conflict, prefer freshly verified runtime/repository evidence, then update the docs so the conflict does not persist.

Do not claim to have read the entire repository when only selected files were inspected. Read all information necessary for the specific task, and state important inspection limits.

## 2. Every response must be evidence-aware

For each project-related response:

- Use the latest relevant repository documentation and verified project data, not memory or an old chat summary alone.
- Separate **verified facts**, **current observations**, **proposals**, **assumptions**, and **unverified items**.
- Do not present a planned feature, proposed schema, mock score, or illustrative UI as implemented.
- Do not invent test results, deployment state, provider access, API quotas, search metrics, AI citations, or production behavior.
- When work is ongoing, report the exact branch/PR/commit/workflow state and what remains.
- If GitHub or another required source cannot be accessed, disclose the blocker and avoid guessing.

For a simple conversational exchange unrelated to HaGeez, this repository-reading procedure is not necessary.

## 3. Verify before writes

Before changing code, documentation, database objects, secrets, or deployment configuration:

- Confirm repository, active branch, target file/resource, environment, and relevant project ID.
- Inspect existing implementation and usage before designing a replacement.
- Make the smallest safe change that satisfies the request.
- Preserve existing working behavior and backward compatibility unless a migration is explicitly approved.
- Never expose secrets or copy secret values into source control, chat, logs, or documentation.
- Do not perform destructive or production-impacting actions based only on assumptions.

## 4. Architecture and deployment guardrails

- Preserve the currently verified HaGeez architecture documented in `HAGEEZ_PROJECT_MASTER.md`.
- Do not reintroduce Vercel or replace Cloudflare Workers without explicit authorization and a verified migration plan.
- Use the authoritative Supabase project reference and verification checklist in the master guide. Never substitute another Supabase project.
- Preserve the native HaGeez Blog CMS, existing editor, article renderer, media, links, and draft/preview/published parity.
- Avoid duplicate systems: extend existing CMS/editor/SEO capabilities after inspecting them.
- Respect existing authentication, authorization, RLS, storage, API, and deployment boundaries.

## 5. AI tool delegation and cost discipline

- Handle tasks directly when available tools can do them reliably.
- Delegate only when another tool has a concrete capability advantage; explain the reason and scope before delegation.
- Prefer free tools and free tiers by default. Do not assume paid subscriptions or paid API access.
- Verify current pricing, quotas, commercial-use terms, data handling, and rate limits before recommending an external provider.
- Do not make provider-dependent functionality mandatory until the provider and fallback behavior are understood.

## 6. Required engineering workflow

1. **Discover:** Read project documentation and inspect the existing implementation.
2. **Plan:** State the target behavior, scope, constraints, risks, and acceptance criteria.
3. **Implement:** Make a focused change on a dedicated branch.
4. **Verify:** Run the relevant lint, type checks, unit/integration tests, build, security/RLS checks, and workflow checks available for the change.
5. **Review:** Inspect the diff for regressions, unrelated changes, secrets, and documentation drift.
6. **Deliver:** Open/update a PR with a clear summary, tests, risks, and unverified items. Merge/deploy only under the established project workflow and user authorization.
7. **Record:** Update the master guide and relevant detailed docs with verified outcomes, commit/PR/run references, and remaining work.

CI success is not proof of live production behavior. A successful deploy is not proof of every route, integration, or visual state. Verify the behavior that the task actually changes.

## 7. Documentation and continuity

- Keep `HAGEEZ_PROJECT_MASTER.md` as the concise top-level source of truth and handover index.
- Keep detailed feature specifications and implementation plans in focused files under `docs/`.
- Update relevant documents in the same task when decisions, architecture, phase status, or verified results change.
- Mark proposals clearly as proposals and implementation status clearly as not started, in progress, implemented, or verified.
- Include links to PRs, commits, CI runs, deployment runs, and production checks where available.
- Never erase historical context that explains an incident; label it historical and add the verified correction.

## 8. Response format for development work

A useful status report should cover, as applicable:

- **What I inspected:** exact docs/files/workflows and important limits.
- **What I found:** verified current state and root cause evidence.
- **What I changed:** files, behavior, branch, commit, and PR.
- **Verification:** commands/checks and their actual results.
- **Remaining:** blockers, risks, manual actions, and items not yet verified.
- **Next step:** one concrete next action.

Be direct and honest. Do not claim completion until the acceptance criteria have been verified.

## 9. Accelerated delivery and new-chat continuity

Follow the [AI Product Delivery Operating Model](AI_PRODUCT_DELIVERY_OPERATING_MODEL.md) for build-first vertical slices, coordinated parallel work, risk-based verification, AI-tool delegation and concise documentation. The 70/20/10 balance is a flexible planning guide, not a quota. Never weaken security, RLS, provenance, regression or exact-head CI gates to improve speed.

For every new AI-product chat, use the copy/paste starter prompt in Section 9 of the operating-model document. Read the current Project Control, Master Specification, Roadmap, Phase Execution Specification, operating model, project master and original blueprint from the live relevant branch; then verify live GitHub/PR/CI state and continue from the exact next unfinished task. Do not rely on an old chat summary as current-state evidence.

## Related source documents

- [Project Master & Handover Guide](../HAGEEZ_PROJECT_MASTER.md)
- [SEO & AI-Search Product Blueprint](seo-ai-search-blogging-assistant-blueprint.md)
- [SEO & AI-Search Implementation Roadmap](seo-ai-search-implementation-roadmap.md)
