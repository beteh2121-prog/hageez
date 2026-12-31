# SEO Workspace Schema Source Reconciliation

**Checkpoint:** 2026-12-31  
**Status:** Read-only reconciliation; no database changes authorized or performed.  
**Projects:** production `ppyvxclxdyyvtrmeklqq`; isolated test `bqqyypubmndfvonortbr`.

## Purpose

This document reconciles three distinct sources that must not be conflated:

1. SQL statements recorded in the isolated test project's `supabase_migrations.schema_migrations` ledger.
2. Current SQL artifacts and their Git history in the HaGeez repository.
3. The live isolated-test PostgreSQL catalog (tables, constraints, indexes, triggers, policies, functions and privileges).

A passing ephemeral CI PostgreSQL test does not establish that the persistent Supabase test project is a clean replay. This document is an evidence map, not an instruction to mutate either database.

## Executive findings

- Production has no `seo_%` tables and its migration ledger contains only five blog/media migrations. The SEO workspace is not installed in production.
- The isolated test project has five SEO tables, all with RLS enabled.
- The original recorded foundation migration differs from the current tracked foundation artifact. The live profile foreign keys and weaker source URL checks are explained by the original migration SQL, not by the later test-auth bootstrap.
- The candidates table and pre-writing decision-history table exist in the isolated test project, but neither table-creation event has a corresponding migration-ledger row.
- Later candidate migrations depend on the candidates table already existing. They are not a reproducible bootstrap by themselves.
- The current project schema still lacks persisted target market and tablet device support.
- Neither Supabase project is a verified, reproducible clean baseline. Do not repair either project in place.

## 1. Isolated-test migration ledger

The following five rows were read directly from the test project's migration ledger, including their stored SQL statements.

| Version | Name | Recorded effect | Reconciliation |
|---|---|---|---|
| `20261229092445` | `test_editor_identity_baseline` | Creates synthetic test `profiles`, RLS, `is_blog_editor()`, grants and fixture editor/admin/customer identities. | Test-only identity fixture; not a production bootstrap. |
| `20261229092456` | `seo_research_workspace_foundation` | Creates projects, sources and briefs; indexes; audit function/triggers; CRUD grants; editor-only policies. | Historical SQL differs from the current tracked foundation artifact (see §2). |
| `20261229092850` | `test_auth_profile_bootstrap` | Adds email/full_name and customer role default; own-profile SELECT policy; SECURITY DEFINER `handle_new_user()` and auth-user trigger. | Explains the test auth fixture only. It does **not** create SEO profile foreign keys. |
| `20261231134717` | `seo_research_candidate_normalization_trim` | Replaces candidate audit function to normalize text and set audit fields. | Alters a pre-existing candidates table; does not create it. |
| `20261231135526` | `seo_research_candidate_evidence_host_validation` | Replaces candidate evidence URL constraint with host and credential validation. | Alters a pre-existing candidates table; does not create it. |

The ledger contains no creation migration for `seo_research_candidates` or `seo_prewrite_decisions`.

## 2. Foundation migration versus current tracked artifact

### Recorded migration

The SQL stored under `20261229092456_seo_research_workspace_foundation` creates profile foreign keys with `ON DELETE SET NULL` for:

- `seo_research_projects.created_by` and `updated_by`;
- `seo_research_sources.created_by`;
- `seo_content_briefs.created_by` and `updated_by`.

Its `url` and `normalized_url` checks only enforce HTTP(S) and no whitespace. They do not reject embedded URL credentials.

### Current tracked artifact

`supabase/sql/seo_research_assistant_foundation.sql` on `feat/phase-2-related-terms-questions` (blob `965ee1c51fd8d6f99a1a1fc4616f51f0d1ed8ec3`) intentionally stores actor UUIDs without profile foreign keys, so historical attribution survives profile deletion. It also rejects embedded URL credentials.

**Conclusion:** the live foundation's five profile FKs and weaker source URL checks are consistent with the recorded historical migration. The current artifact is a later, hardened schema contract, not a byte-equivalent replay of that migration. Do not rewrite migration history or treat the current artifact as proof of what was applied.

## 3. Candidate and decision-history source provenance

### Research candidates

- Current artifact: `supabase/sql/seo_research_candidates.sql` on `feat/phase-2-related-terms-questions` (blob `791e706746a710728f8cb9181ac6fee1fdd4e6b3`).
- Git history identifies its table-creation commit as `1d041ab5645a0e2bc57a684a67c32d1ac32a9623` (2026-12-31).
- The two recorded later migrations modify its audit function and evidence URL check, but the ledger has no table-creation migration.

### Pre-writing decision history

- Current artifact: `supabase/sql/seo_prewrite_decision_history.sql` on `feat/phase-2-related-terms-questions` (blob `b1243225a6a029b5fdb2cca4de1995a935813270`).
- Git history identifies its artifact-introduction commit as `7e0c0d64b6808e96d7254170a7d744b6788d8bf7` (2026-12-31).
- The live table exists, but there is no matching migration-ledger row. Its exact application event/source is therefore not proven by the ledger.

The Git commits prove when the SQL artifacts entered repository history; they do not prove the exact SQL was applied to the persistent test database. Treat both live table-creation events as **unrecorded/out-of-band** until a clean replay and catalog diff establish provenance.

## 4. Live isolated-test catalog inventory

Read-only catalog inspection on 2026-12-31 found:

| Table | RLS | Constraints | Non-internal triggers | Policies |
|---|---:|---:|---:|---:|
| `seo_research_projects` | enabled | 14 | 1 | 4 |
| `seo_research_sources` | enabled | 11 | 1 | 4 |
| `seo_content_briefs` | enabled | 12 | 1 | 4 |
| `seo_research_candidates` | enabled | 13 | 1 | 4 |
| `seo_prewrite_decisions` | enabled | 17 | 2 | 2 |

There are 18 indexes across these five tables. The eight foreign keys comprise the expected project-child cascade relationships plus the five historical profile references described above. The decision-history table has no project/profile FK; it retains its project snapshot and actor UUID as historical record fields.

### Security-relevant privilege observations

- Projects, sources and briefs: authenticated CRUD table grants, constrained by editor-only RLS policies.
- Candidates: authenticated SELECT and DELETE table grants, plus column-scoped INSERT (11 columns) and UPDATE (8 columns); RLS remains editor-only. The DB-owned audit columns are not client-writable through those scoped grants.
- Pre-writing decisions: authenticated SELECT and column-scoped INSERT (16 columns); no authenticated UPDATE/DELETE/TRUNCATE table grant. The insert grant excludes `decided_by` and `decided_at`; trigger code assigns them. Two triggers enforce append-only row behavior and reject TRUNCATE.
- Security-definer/editor helper and trigger function ACLs were inspected. Function definitions and grants must be included in the clean replay diff, not inferred from table policies alone.

The live catalog matches the broad security design of the candidate and decision artifacts (editor-only policies, column-scoped writes, server-owned audit fields, append-only decisions). This is not a complete proof of byte-for-byte artifact equivalence; the canonical replay is still required.

## 5. Search scope schema gap

The persisted project schema currently has no `target_market` field. The device check accepts only `all`, `desktop` and `mobile`; the shared SearchContext contract supports tablet as well.

Required next schema contract must explicitly decide and persist:
- target market / geographic search market (distinct from locale and language);
- supported device values, including tablet;
- defaults, validation, indexes if justified, and backward-compatible behavior for existing projects;
- how old records are classified when market is unknown (unknown must remain unknown, not inferred from locale/language).

### Recommended backward-compatible contract (proposal; not applied)

- Add nullable `target_market` with a bounded text length consistent with the shared SearchContext validator (2–120 characters when present). Do not default it from locale, language, site origin or user location.
- `NULL` means **market not yet specified**. Keep existing project rows NULL rather than inventing a country/region. The workspace readiness gate must request an explicit market before constructing a complete SearchContext or collecting scoped evidence.
- Keep market as provider-neutral text rather than a hard-coded country enum; later provider adapters can map the editor's market label to provider-specific identifiers without changing the core record.
- Extend the existing device check to accept `all`, `desktop`, `mobile` and `tablet`. Preserve `all` as the default scope for existing projects. It means a project can accept an explicitly recorded concrete capture device; it must not be written as the device of an individual observation.
- Do not add a market index until a real query/filter path needs it. Validate and normalize market consistently at the application boundary, while preserving the editor-entered display value.
- The additive migration must leave existing records valid, retain their current locale/language/device values, and set no inferred market. Tests must cover NULL readiness, explicit market, tablet, all-device capture semantics and invalid market input.

This is a schema-contract recommendation only. It is not an applied migration or authorization to alter either persistent Supabase project. Do not add temporary UI-only market state or silently infer market.

## 6. Canonical rollout/replay sequence (proposal only)

This is an ordering contract for a future reviewed migration set, **not executable SQL and not authorization to apply it**.

1. **Prerequisite identity contract:** verify the production-compatible `profiles` structure and `is_blog_editor()` helper dependency; keep test-only fixture identities and auth bootstrap out of production migrations.
2. **Reconciled foundation:** create projects, sources and briefs from the hardened, reviewed contract; no profile FKs for audit actor snapshots; reject credential-bearing URLs; include final target-market/device columns and checks before dependent application work.
3. **Candidates:** create candidate table, constraints, indexes, audit function/trigger, RLS policies and exact column-level grants in one tracked migration.
4. **Decision history:** create append-only decision table, snapshot validation, indexes, RLS, scoped insert grants and row/TRUNCATE guards in one tracked migration.
5. **Follow-on amendments:** only additive, separately versioned migrations for later normalization/URL hardening; do not depend on untracked pre-existing tables.
6. **Clean replay and diff:** replay all migrations in order against a fresh isolated database, then compare tables/columns/defaults/constraints/indexes/FKs/RLS/policies/grants/functions/triggers/extensions with a captured expected manifest.
7. **Role acceptance:** test anonymous, customer, editor and admin behavior, including column-level writes, audit attribution, append-only guarantees, cascade behavior and invalid URLs.
8. **Application integration:** only after schema acceptance, wire durable SearchContext/evidence capture and test browser acceptance against that exact isolated schema.

## 7. Exit criteria before any database rollout

- Every live table and function has a tracked creation source and migration-ledger row.
- No unexplained out-of-band objects or manual setup steps remain.
- The current artifact and migration source have a single approved canonical form; historical applied migrations remain immutable.
- Fresh replay produces the expected catalog manifest and all RLS/grant/role tests pass.
- Target market and tablet scope are persisted and validated; unknown market remains explicit.
- Production baseline gaps (including existing production tables with missing tracked source, category SQL generation drift, and the unrecovered blog-media bucket migration) are separately reconciled before claiming a full production bootstrap.
- A reviewed rollout plan, rollback/forward-fix strategy and exact acceptance checklist are approved before any database write.

## Safety boundary

No SQL writes, DDL, migrations, RLS/grant changes, production/test data changes, PR merges or deployments were performed for this reconciliation. Keep both Supabase projects read-only until explicit authorization.


## 8. Pull-request history cross-check (2026-12-31)

The migration-ledger gap can be narrowed using the contemporaneous PR descriptions, but it cannot be converted into a recorded migration event:

- PR [#137 — persist pre-writing decisions](https://github.com/beteh2121-prog/hageez/pull/137) states that `seo_prewrite_decisions` was applied only to isolated test project `bqqyypubmndfvonortbr`, and that snapshot/immutability/idempotency checks ran in rollback transactions. Its SQL artifact was introduced in commit `7e0c0d64b6808e96d7254170a7d744b6788d8bf7` at 2026-12-31 12:28:20 UTC. The test migration ledger still has no matching create-table row. This is contemporaneous evidence of an isolated-test application, but the application event was not recorded as a migration; exact execution time and exact applied bytes remain unproven by the ledger.
- PR [#139 — related-term and question candidates](https://github.com/beteh2121-prog/hageez/pull/139) states that the candidate table, policies, trigger and grants were inspected on the isolated test project before tests and that the table pre-existed without a corresponding recorded migration entry. Its create-table artifact was introduced in commit `1d041ab5645a0e2bc57a684a67c32d1ac32a9623` at 2026-12-31 13:42:40 UTC. The two ledgered migrations at 13:47:17 and 13:55:26 UTC alter that existing table; neither creates it.
- The candidate creation artifact's Git commit and the decision-history artifact's Git commit prove when their source files entered Git history. The PR descriptions support that both schemas were present/applied in the isolated test project. Neither source proves a ledgered migration event, nor the exact SQL bytes executed against the persistent project.

**Updated classification:** these two table-creation events are best described as **reported isolated-test SQL applications without matching migration-ledger entries** (out-of-band/untracked setup), not as absent schemas. The test project is not a clean replay of its recorded migration ledger. Preserve this distinction in any future baseline and rollout documentation. Do not fabricate migration rows, rewrite historical migrations, or repair the project in place.
