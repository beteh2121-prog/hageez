# Production security hardening — review plan

Status: **proposal only; not applied to any database**.

## Confirmed production findings

1. `public.profiles` grants broad INSERT and UPDATE privileges to `anon` and `authenticated`. The self-update policy checks only row ownership; protected columns such as `role` are therefore writable through the database API. Direct client INSERT is also unnecessary: `useSignUp()` relies on the `auth.users` trigger in `profile_trigger.sql`, whose `handle_new_user()` function is `SECURITY DEFINER`. The proposal revokes client INSERT and limits authenticated UPDATE to `full_name` and `avatar_url`.
2. `public.affiliate_stats` is a view using owner privileges. Its source tables include user-scoped click RLS and public-published-book RLS. Without an explicit admin filter, the view can expose aggregates outside the admin dashboard.
3. `public.featured_content` is also an owner-rights view over catalog tables with public-read RLS. It should evaluate source policies as the invoking role.

## Proposed SQL

See [production_security_hardening_proposal.sql](../supabase/sql/production_security_hardening_proposal.sql).

This file is deliberately under `supabase/sql`, not `supabase/migrations`. The repository currently has no Supabase CLI project configuration or migration history directory, while production already records five migrations. Do not run this proposal until that baseline is reconciled and the proposal has been converted into a reviewed migration.

## Required isolated regression tests before production use

### Profiles

- anon and authenticated cannot INSERT profiles directly; signup continues through the existing `auth.users` SECURITY DEFINER trigger.
- anon cannot UPDATE any profile column, verified by privilege checks and an attempted update.
- authenticated customer can update their own `full_name` and `avatar_url`.
- customer cannot update their own `role` or `email`.
- customer cannot update another user's profile.
- editor cannot change their own role.
- authenticated admin cannot change roles through the ordinary client role.
- trusted `service_role` retains profile INSERT and role administration.
- Existing `useSignUp()` remains compatible because profile creation is performed by `handle_new_user()`, not a client-side profiles INSERT.
- Existing `useUpdateProfile()` behavior (`update(...).eq('id', user.id).select().single()`) still succeeds for the two allowed fields.

### affiliate_stats

- anon has no SELECT privilege.
- authenticated customer sees zero rows.
- authenticated editor sees zero rows.
- authenticated admin sees the expected aggregates with the exact existing output columns.
- service_role retains access.
- RLS on `affiliate_clicks` and `kdp_books` is still enforced for invoker roles.

### featured_content

- anon and authenticated users see only rows permitted by the source-table public-read policies.
- unpublished books and inactive merchandise do not leak. The current production downloads policy is public-read (`USING (true)`), so downloads remain public under the existing policy; there is no separate non-public download state to test.
- admin/editor behavior remains compatible with existing catalog policies.
- service_role behavior remains compatible.

## Rollout safeguards

- Do not apply to production as an ad-hoc SQL editor query.
- Do not use `supabase db pull --remote` until the five recorded migration entries and their source files are reconciled.
- Run all tests against disposable PostgreSQL and a non-production Supabase project/schema first.
- Verify the exact deployed schema, grants, policies, view definitions, and app behavior immediately before any separately authorized production rollout.
- Keep PR #118 independent; this security work is a separate review track.


## 2026-12-31 — View privilege least-privilege refinement

A read-only inspection of the live production view ACLs found explicit broad privilege sets on both `affiliate_stats` and `featured_content` for `anon`, `authenticated` and `service_role`, not just SELECT. Although these views are not automatically updatable because of their aggregate/UNION definitions, the unnecessary INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER grants should not be retained.

The proposal now revokes all privileges from PUBLIC and the three application roles on both views, then grants only SELECT to the roles that need it: authenticated/service_role for `affiliate_stats`, and anon/authenticated/service_role for public `featured_content`. The isolated regression fixture begins with broad view grants to mirror production, then asserts that intended SELECT access remains and all DML-related privileges are absent. This remains a proposal-only SQL change; no production SQL was executed.


## 2027-01-02 — Auth trigger search-path hardening

A fresh SELECT-only inspection of production `public.handle_new_user()` confirmed that it is SECURITY DEFINER, has no function-level configuration (`proconfig IS NULL`), and is executable by anon/authenticated/service_role through the effective ACL. The trigger function body fully qualifies its target as `public.profiles`, and the application signup hook uses Supabase Auth rather than a direct profiles INSERT.

The proposal now includes:

```sql
ALTER FUNCTION public.handle_new_user() SET search_path = '';
```

This pins the SECURITY DEFINER function to an empty search path while preserving its existing body and Auth trigger behavior. The disposable regression fixture now creates a minimal `auth.users` table and matching trigger, applies the proposal, inserts a synthetic Auth user, and asserts that the profile is created with the expected email, full_name metadata, and default customer role. It also asserts the function's stored search_path setting.

The function's effective EXECUTE grants are recorded but are not revoked in this proposal: trigger invocation behavior and any other dependencies must be verified before changing those ACLs. This is deliberate scope control, not a claim that public EXECUTE is ideal.

CI for the new trigger regression has not yet been observed on the latest PR #119 head. The proposal remains unmerged and unapplied; production and persistent test Supabase remain read-only.
