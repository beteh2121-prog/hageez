# HaGeez SEO Pre-writing Decision History — Data Contract

**Status:** Proposed additive contract; design only. No executable migration and no production authorization.

## 1. Why a separate table

Phase 1A `seo_content_briefs.intent_confidence` is an editor-entered brief assessment with values `not_assessed | low | medium | high`. Phase 2 analyzer confidence uses `none | low | moderate | high`. These are different concepts. Keep the existing brief unchanged and persist decisions as separate immutable events.

A decision needs the assessment used, recommended and selected actions, rationale/override reason, project/evidence context, authenticated actor and database timestamp.

## 2. Proposed schema

Proposed table: `public.seo_prewrite_decisions`.

| Column | Contract |
|---|---|
| `id` | UUID primary key, database-generated |
| `project_id` | Immutable original project UUID snapshot; intentionally no FK |
| `project_snapshot` | JSON object: title, topic, primary keyword, locale, content type, target reference |
| `record_schema_version` | Small integer, initially 1 |
| `analyzer_version` | Stable version identifier for deterministic intent rules |
| `intent`, `intent_confidence` | Supported intent and Phase 2 confidence enums |
| `intent_analysis_snapshot` | JSON object: normalized query, signals, explanation and limitations |
| `content_type_fit`, `content_type_fit_rationale` | Fit enum and explanation |
| `evidence_readiness` | Explicit editor assessment: not_reviewed, insufficient, conflicting, adequate |
| `evidence_snapshot` | JSON array of source IDs and source metadata at decision time; no page bodies |
| `recommended_action` | proceed, revise_target, gather_more_evidence; never stop |
| `selected_action` | proceed, revise_target, gather_more_evidence, stop |
| `rationale` | Required editor rationale, 1–2,000 characters |
| `override_reason` | Required 1–2,000 characters when selected action differs from recommendation; otherwise null |
| `decided_by` | UUID snapshot, assigned by DB from `auth.uid()`; no profile FK |
| `decided_at` | DB-assigned `timestamptz`; not accepted from client |

Add CHECK constraints for all enums, bounded text, JSON top-level types and override consistency. The immutable project UUID is deliberately not an FK: deleting a project must not cascade-delete its decision history. Store project context in `project_snapshot`. The actor UUID similarly has no profile FK, matching the existing SEO workspace's audit snapshot convention.

Evidence snapshots should contain source UUID, URL, title, publisher, publication date, capture timestamp and verification status. Do not imply that a saved URL verifies its content. Bound snapshot size and validate nested JSON in both SQL and application code.

## 3. Authorization and append-only rules

- Enable RLS. Grant SELECT and INSERT only to `authenticated`; no privileges to anon or PUBLIC.
- SELECT policy: `public.is_blog_editor()`.
- INSERT policy: `public.is_blog_editor()` and `decided_by = (select auth.uid())`.
- No UPDATE or DELETE policies; no UPDATE, DELETE or TRUNCATE grants to app roles.
- Grant INSERT only on client-supplied fields, excluding `id`, `decided_by` and `decided_at`.
- BEFORE INSERT trigger sets actor from `auth.uid()` and time from `clock_timestamp()`.
- Defensive BEFORE UPDATE OR DELETE row trigger and BEFORE TRUNCATE statement trigger raise an exception.
- Trigger functions remain SECURITY INVOKER with fixed/empty search path and qualified references. Do not add another SECURITY DEFINER helper.

The isolated test project reports the existing warning that authenticated users can execute `public.is_blog_editor()`, a SECURITY DEFINER helper with fixed `pg_catalog, public` search path. This proposal does not change that helper; track its exposure separately.

## 4. Client behavior

Show **Save decision to history** only after rationale and any override reason are valid. A prepared local draft is not a saved decision. The insert payload omits ID, actor and timestamp; show persisted status only after the database returns the inserted row. Load history by `project_id`, newest first.

Keep the current brief-save path unchanged. Never map analyzer confidence into brief confidence. Saving a decision must not mutate project, brief, catalog content or publishing state.

## 5. Verified isolated test baseline and delivery convention

Read-only inspection of the isolated HaGeez test project confirms three test migrations:
- `20261229092445_test_editor_identity_baseline`
- `20261229092456_seo_research_workspace_foundation`
- `20261229092850_test_auth_profile_bootstrap`

The three SEO workspace tables exist with RLS enabled, editor/customer policies, audit triggers and no decision-history table. The test project's minimal `profiles` table is a synthetic fixture, not the canonical production profile schema. Do not reuse it as a production baseline.

Repository convention is `supabase/sql/`; CI includes `supabase/tests/seo_research_rls.sql` from `supabase/tests/blog_cms_rls.sql`. Do not invent a `supabase/migrations/` baseline. Add the new SQL as a reviewed isolated-test artifact, wire its SQL acceptance tests into the existing harness, and validate only against the isolated test project after review. No direct production SQL.

## 6. Acceptance tests

1. anon has no SELECT/INSERT; customer cannot SELECT/INSERT.
2. editor and admin can insert/read.
3. editor cannot UPDATE/DELETE; defensive trigger also rejects mutation.
4. actor and timestamp are DB-assigned; client cannot spoof them.
5. invalid enums, rationale, snapshots and override combinations are rejected.
6. project/source deletion does not erase saved decision or snapshots.
7. multiple decisions remain and sort newest first.
8. failed inserts leave no partial record.
9. manual mode works without provider, crawler, metrics or publishing dependency.

## 7. Remaining implementation gates

Add an analyzer-version constant; define strict snapshot validation; add SQL and pgtap/SQL tests in the existing convention; validate schema, grants, RLS, triggers, indexes and advisors on the isolated project; then implement client insert/history behavior. Production migration provenance and approval remain separate.

**This is a design document only.**
