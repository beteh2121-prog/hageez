# HaGeez AI Assistant — Phase 2 CI and Migration-Provenance Checkpoint

**Date:** 2026-12-31  
**Repository:** https://github.com/beteh2121-prog/hageez  
**Documentation branch:** `docs/ai-product-continuity-system`  
**Status:** Phase 2 In Progress

## 1. Exact-head CI verification

### Integrated Phase 2 candidate — PR #153

- PR: https://github.com/beteh2121-prog/hageez/pull/153
- Branch: `feat/phase-2-persisted-search-scope`
- Exact head: `e573290b229e43df8c103263bff9502cd7a52caf`
- Exact-head run: https://github.com/beteh2121-prog/hageez/actions/runs/53033767935
- Result: **5/5 jobs passed**:
  1. Lint and TypeScript.
  2. Blog CMS RLS tests, isolated PostgreSQL clean SEO replay, catalog manifest and deterministic snapshot verification.
  3. Isolated B2 diagnostic Worker build.
  4. Unit tests.
  5. Application build and Cloudflare Worker build.
- Pinned clean-replay catalog snapshot SHA-256: `ef54ec555e0f0c61eacfe16bff929ec04b8d71750aae926f9d230259c1abc672`.

The candidate includes persisted target-market/device scope, shared SearchContext, readiness/evidence contracts, related-term/question capture, pre-writing decision history, manual SERP observation capture/review, and append-only source-backed keyword metric capture.

### Documentation branch — PR #120

- PR: https://github.com/beteh2121-prog/hageez/pull/120
- Branch head: `a3dc2f42e57fcdedfacc106c70f12618e6013894`
- Exact-head run: https://github.com/beteh2121-prog/hageez/actions/runs/53034068095
- Result: **5/5 jobs passed**, including lint/TypeScript, RLS tests, isolated B2 Worker build, unit tests and application/Cloudflare Worker build.

Both PRs remain open and unmerged. PR #153 remains draft. No deployment or persistent database changes occurred.

## 2. What Git history establishes

Read-only GitHub commit-history inspection establishes:

- The initial tracked SEO research foundation SQL was added in commit [`763d021`](https://github.com/beteh2121-prog/hageez/commit/763d021e4656ad16d44a196bac8f98b2f12f3cb7) on 2026-12-28.
- The append-only pre-writing decision-history SQL was added in commit [`7e0c0d6`](https://github.com/beteh2121-prog/hageez/commit/7e0c0d64b6808e96d7254170a7d744b6788d8bf7) on 2026-12-31. It was subsequently included in the PR #137/#138 validation lineage.
- The related-term/question candidate SQL was added in commit [`1d041ab`](https://github.com/beteh2121-prog/hageez/commit/1d041ab5645a0e2bc57a684a67c32d1ac32a9623) on 2026-12-31, in the PR #139/#140 lineage.
- The integrated clean-replay script orders the tracked artifacts as foundation, search-scope extension, candidates, decision history, then SERP observations and keyword metrics.

These commits prove when the SQL source files entered Git. They do **not** by themselves prove when the persistent isolated test database objects were created.

## 3. What PR records establish about the persistent test project

The historical PR descriptions provide additional evidence:

- PR #137 explicitly records that the decision-history schema was applied to isolated test project `bqqyypubmndfvonortbr`, with role, snapshot, immutability and idempotency acceptance checks run in rollback transactions.
- PR #139 explicitly records that the candidate table already existed in the isolated test project **without a corresponding recorded migration entry**, so the table was not recreated. That PR records separately applied test migrations for candidate normalization and evidence-host validation.
- The currently inspected isolated test migration ledger contains the foundation migration and two later candidate hardening entries, but no matching creation entry for the pre-writing decision-history table or candidate table.
- The production project remains a separate state: it has no SEO workspace tables and only the five known blog/media migration entries.

Therefore, the exact persistent creation events for the decision-history and candidate tables remain **unrecorded/out-of-band** based on the evidence currently available. Do not invent migration timestamps, retroactively edit the ledger, or claim that Git commits were applied as database migrations.

## 4. Release and safety gates

1. Keep both persistent Supabase projects read-only until a complete source-backed baseline and ordered migration plan are reconciled.
2. Do not apply PR #153 SQL to production or the persistent test project. CI replay is ephemeral and is not proof of persistent-schema equivalence.
3. Continue authenticated non-production browser acceptance only through an explicitly authorized, safe test plan; do not write to persistent databases without explicit authorization.
4. Preserve the full baseline inventory: tables/columns/defaults, constraints, indexes, FKs, RLS policies, table and column grants, function definitions/ACL/configuration, triggers, views/ownership/security behavior, extensions/dependencies, migration ledger and source provenance.
5. Do not merge PRs, deploy, change secrets, or publish without explicit authorization.

## 5. Next engineering work

- Reconcile the exact origin of the out-of-band test-project creation events, using available PR/commit/operation records rather than assumptions.
- Produce a canonical ordered migration package with provenance and clean-replay evidence; do not rewrite applied migration history.
- Prepare authenticated browser acceptance for project create/edit/reload, saved SearchContext, source lifecycle, SERP review, keyword metric capture/provenance, and customer-versus-editor/admin authorization.
- Continue the research-to-content-brief vertical integration after the above acceptance planning.

**Phase 2 remains In Progress.** Passing CI validates the tracked candidate in ephemeral CI; it does not complete authenticated browser acceptance or historical migration provenance.


## Fresh read-only Supabase inventory — 2026-12-31

The connected Supabase project metadata tools were used to re-read the live migration ledgers and public table/column catalogs. These were read-only operations; no SQL was executed and no persistent object was changed.

### Isolated test project `bqqyypubmndfvonortbr`

Migration ledger currently returns exactly:
- `20261229092445 test_editor_identity_baseline`
- `20261229092456 seo_research_workspace_foundation`
- `20261229092850 test_auth_profile_bootstrap`
- `20261231134717 seo_research_candidate_normalization_trim`
- `20261231135526 seo_research_candidate_evidence_host_validation`

The live public catalog currently contains six public tables, five of which are SEO workspace tables. All five report RLS enabled:
- `seo_research_projects`: does **not** contain `target_market`; device constraint is still `all/desktop/mobile` (no tablet).
- `seo_research_sources`
- `seo_content_briefs`
- `seo_prewrite_decisions`
- `seo_research_candidates`

The test project does **not** currently contain `seo_search_result_observations` or `seo_keyword_metrics`. This confirms the integrated PR #153 candidate (market/tablet, SERP observation and keyword metric SQL) has not been applied to this persistent test project. The candidate and decision-history tables are present despite no matching creation migrations in the current ledger, consistent with the unresolved out-of-band provenance described above.

### Production project `ppyvxclxdyyvtrmeklqq`

Migration ledger currently returns exactly:
- `20261224142457 native_blog_cms_initial_schema`
- `20261224153134 create_blog_media_storage_bucket`
- `20261225170526 blog_media_b2_multi_account`
- `20261225221304 blog_media_b2_deletion`
- `20261226133118 blog_featured_image_metadata`

The public catalog currently contains 19 tables and **no SEO workspace tables**.

### Consequence

The persistent test project is a partial historical Phase 1/early Phase 2 environment, not a deployed copy of the current PR #153 candidate. The clean CI replay is the only environment where the integrated candidate has currently been verified end-to-end. Preserve the persistent projects as read-only until the full baseline, unrecorded creation events, and a forward-only migration plan are reconciled and explicitly authorized.


### Expanded read-only catalog inventory for isolated test project

A read-only PostgreSQL catalog query additionally captured the security/structure inventory (counts are for schema `public`, except extensions and functions):
- 6 public tables; all 6 have RLS enabled; 0 use FORCE ROW LEVEL SECURITY.
- 19 RLS policies: profiles 1; projects 4; sources 4; content briefs 4; pre-writing decisions 2; candidates 4.
- 93 table-privilege rows and 800 column-privilege rows.
- 5 public functions, 6 non-internal triggers, 0 public views/materialized views, 70 constraints and 20 indexes.
- Extensions: `pg_stat_statements 1.11`, `pgcrypto 1.3`, `plpgsql 1.0`, `supabase_vault 0.3.2`, `uuid-ossp 1.1`.
- Public functions include `handle_new_user()`, `is_blog_editor()`, `seo_prewrite_decisions_guard()`, `seo_research_set_audit_fields()` and `set_seo_research_candidate_audit_fields()`. The observed `is_blog_editor()` is SECURITY DEFINER, owned by postgres, has fixed `search_path=pg_catalog, public`, and its observed execute ACL is limited to postgres, authenticated and service_role (no PUBLIC/anon entry). The other function ACL/configuration details are preserved in the read-only catalog result; no function was changed.

This is a structural inventory snapshot, not a complete migration source reconstruction. In particular, it does not resolve the missing creation records for the candidate and decision-history tables. Preserve the full schema/privilege/function/trigger/constraint/index baseline before any bootstrap or migration work.


## Fresh production security inventory — 2026-12-31 (read-only)

A read-only catalog/security query on production project `ppyvxclxdyyvtrmeklqq` reconfirmed 19 public tables, all 19 with RLS enabled (0 FORCE RLS), 39 policies, 507 table-grant rows, 3,341 column-grant rows, 19 public functions, 18 non-internal triggers, 2 views, 84 constraints and 68 indexes. Installed extensions match the test project except `supabase_vault` is version 0.3.1 in production versus 0.3.2 in test.

### Confirmed release-blocking security findings

1. **Profile role column is writable by API roles.** Read-only privilege checks return `has_column_privilege(..., 'profiles', 'role', 'UPDATE') = true` for both `anon` and `authenticated` (also service_role). Production has an UPDATE policy named `Users update own profile` with `USING (auth.uid() = id)` and no `WITH CHECK`. Combined with the granted role-column update privilege, this is a confirmed privilege-escalation exposure: a user can attempt to change their own profile role. Do not test this by writing data. It remains a production security blocker.
2. **Two public views are owner-rights and publicly selectable.** `affiliate_stats` and `featured_content` are owned by postgres, have no `security_invoker=true` reloption, and SELECT is granted to anon and authenticated. These views therefore bypass underlying table RLS under default PostgreSQL view semantics. `affiliate_stats` aggregates affiliate-click activity; `featured_content` reads featured merchandise, downloads and books. Both require a reviewed security decision before release.
3. **Auth trigger helper hardening.** `public.handle_new_user()` is SECURITY DEFINER with no function-level fixed search_path and its ACL includes PUBLIC/anon/authenticated. It is a trigger-returning function and the body schema-qualifies `public.profiles`; do not overstate direct-call exploitability, but remove unnecessary broad EXECUTE and pin a safe search_path in a separately reviewed forward migration.
4. `public.is_blog_editor()` is SECURITY DEFINER with fixed `search_path=pg_catalog, public`; observed execute ACL excludes PUBLIC and anon, retaining authenticated/service_role/postgres.

No production data, schema, grants, functions, views or policies were modified. These findings were established only through catalog/privilege reads. Do not attempt exploit validation against production.

### Required remediation sequence

- Build and test a forward-only security remediation in an isolated disposable PostgreSQL fixture first: revoke unnecessary profile role-column UPDATE from anon/authenticated and ensure profile updates cannot change role (column grants plus a restrictive policy/trigger strategy, tested end-to-end); change views to invoker semantics or revoke exposed SELECT if public access is not required; harden trigger helper ACL/search_path.
- Verify public catalog behavior, anon/authenticated role permissions, existing profile update UX, blog publishing, storefront featured content, affiliate reporting, and function-trigger operation.
- Reconcile production's exact schema/migration source before any production change. No DDL, grant, policy, function or view change is authorized by this checkpoint.


### Existing remediation workstream found — PR #119

The open PR inventory confirms the security remediation is already being handled in [PR #119](https://github.com/beteh2121-prog/hageez/pull/119), branch `security/production-rls-view-hardening`, head `a9fb3f2ad79865e2085b19d5b2c60c3fbe9dfe60`. Do not create a duplicate remediation branch.

Its proposal-only SQL:
- Revokes broad profile UPDATE from PUBLIC/anon/authenticated and grants authenticated UPDATE only on `full_name` and `avatar_url`; retains service_role administration.
- Replaces the profile self-update policy with explicit `USING` and `WITH CHECK`.
- Converts `affiliate_stats` and `featured_content` to SECURITY INVOKER views.
- Restricts affiliate aggregate reads to authenticated admins/service_role and preserves public featured-content SELECT through source-table RLS.
- Removes broad view DML/maintenance ACLs and grants only required SELECT.

The proposal is accompanied by an isolated PostgreSQL regression suite that begins with broad production-shaped grants and checks customer/editor/admin/service_role behavior, role-field denial, profile UX fields, aggregate visibility, featured-content visibility and view ACLs. Exact-head CI [run #52994588002](https://github.com/beteh2121-prog/hageez/actions/runs/52994588002) passed **5/5** (lint/TypeScript, isolated PostgreSQL RLS/security tests, B2 diagnostic Worker build, unit tests, application/Cloudflare Worker build).

PR #119 remains draft/open/unmerged. Its SQL is a proposal under `supabase/sql`, not a recorded migration, and has not been applied to either persistent project. The additional `handle_new_user()` function ACL/search_path finding remains explicitly outside PR #119 and requires separate compatibility review. No production fix is authorized by the passing CI result.

## Superseding verification — 2026-12-31 23:58 UTC+3

This section supersedes older pending-CI statements in this checkpoint.

- main: ca257b7721a91335a05c830a0720cd9487bac4ab.
- PR #153 current head e573290b229e43df8c103263bff9502cd7a52caf: exact-head CI [#53033767935](https://github.com/beteh2121-prog/hageez/actions/runs/53033767935), **5/5 passed**.
- PR #120 current head at verification d472d50b6d3d368c5d59e12d541fecb8c4b03613: exact-head CI [#53036380781](https://github.com/beteh2121-prog/hageez/actions/runs/53036380781), **5/5 passed**.
- Run #53035170857 passed 5/5 for the earlier docs commit 1f552097884c877c4a3ec26f131add2885aca7bc; the later exact-head run #53036380781 is the authoritative validation for PR #120's live head.
- Both PRs remain unmerged; PR #153 remains draft. No persistent database writes, migrations, merge, deployment, secrets change or publishing occurred.
- Phase 2 remains In Progress. Authenticated non-production browser acceptance and reconciliation of out-of-band isolated-test schema creation provenance remain open release gates. Candidate SQL has been executed only in ephemeral CI PostgreSQL.

### Next acceptance work
Prepare credential-safe authenticated browser acceptance for project create/edit/reload, saved SearchContext, source lifecycle, SERP capture/review, keyword metric capture and evidence snapshots, and customer/editor/admin access boundaries. Do not write to persistent Supabase projects without explicit authorization. Continue read-only provenance recovery; if original creation events cannot be established, record the gap and design a forward-only, reviewable reconciliation/bootstrap plan. Then proceed to the Phase 2 research-to-content-brief vertical slice.
## Superseding migration-provenance evidence — 2026-12-31

Read-only PostgreSQL logs for isolated test project `bqqyypubmndfvonortbr` now provide timing evidence for both table-creation SQL submissions:
- `public.seo_prewrite_decisions` (created by file `supabase/sql/seo_prewrite_decision_history.sql`): SQL submission logged at `2026-12-31T12:25:49.408Z`; subsequent `submission_key` alteration logged at `12:28:35.638Z`.
- `public.seo_research_candidates`: SQL submission logged at `2026-12-31T13:43:33.379Z`; a duplicate CREATE attempt logged at `14:26:03.459Z` failed with SQLSTATE `42P07` because the relation already existed.
- Both tables are present in the current public catalog with RLS enabled. The actual table name is `seo_prewrite_decisions`; there is no `seo_prewrite_decision_history` table.
- The live migration ledger remains five entries and contains only the two later candidate hardening migrations, not either table-creation event. PR #137 documents application of the decision-table SQL; PR #139 documents the candidate table pre-existed and was not recreated. Keep the missing creation-ledger entries as explicit historical gaps; do not invent or backfill migration versions.
- These are read-only log/catalog observations. No SQL write, DDL or data mutation was performed.

## Browser acceptance gap

Current Vitest/Testing Library tests mock the Supabase client and cover the workspace and panels; SQL authorization tests run in ephemeral PostgreSQL. The repository has no Playwright dependency and CI has no browser/E2E job, so authenticated browser acceptance is not yet complete. Next, define a disposable authenticated browser environment and suite without using persistent Supabase projects or adding persistent test accounts. A local Supabase route requires a reproducible local config/schema baseline first.