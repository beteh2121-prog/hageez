-- PRODUCTION SECURITY HARDENING PROPOSAL — REVIEW ONLY.
-- This is NOT a Supabase migration and must NOT be run until:
--   1. The production migration baseline is reconciled.
--   2. The SQL is reviewed against the current live schema.
--   3. The matching isolated regression tests pass.
--   4. A separately authorized maintenance/deployment plan exists.
--
-- Findings addressed:
--   * profiles: anon/authenticated currently have broad INSERT and UPDATE privileges, including protected role/email columns.
--   * affiliate_stats: owner-rights view can bypass source-table RLS and expose aggregates.
--   * featured_content: owner-rights view can bypass source-table RLS.
--
-- Expected compatibility:
--   * Normal profile editing remains limited to full_name and avatar_url.
--   * Existing profile SELECT policy is retained.
--   * affiliate_stats keeps its existing eight output columns.
--   * Admin dashboard and service_role retain aggregate access.
--   * featured_content keeps its existing query/output and public read behavior,
--     now evaluated with the caller's underlying-table privileges and RLS.

begin;

-- 1. Prevent self-service privilege escalation through profiles.
-- Client profile creation is performed by the SECURITY DEFINER auth.users
-- trigger in profile_trigger.sql, not by a direct PostgREST INSERT. Revoke
-- client INSERT and UPDATE; preserve trusted service_role privileges.
-- The current production catalog showed broad table-level client grants.
revoke insert, update on table public.profiles
  from public, anon, authenticated;

grant update (full_name, avatar_url)
  on table public.profiles
  to authenticated;

-- Keep trusted backend administration explicit; never grant this to client roles.
grant update on table public.profiles to service_role;

drop policy if exists "Users update own profile" on public.profiles;

create policy "Users update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- The existing Auth signup trigger is SECURITY DEFINER. Its body uses a
-- schema-qualified public.profiles target, so an empty search_path is safe
-- and prevents future unqualified-name resolution from using attacker-writable
-- schemas. Keep trigger execution and the existing signup contract unchanged.
alter function public.handle_new_user() set search_path = '';

-- 2. Make affiliate aggregates caller-context views and explicitly admin-only.
-- The output column names and aggregation semantics are preserved for the
-- existing admin dashboard and CSV export.
create or replace view public.affiliate_stats
with (security_invoker = true)
as
select
  b.id,
  b.title,
  b.asin,
  b.author,
  count(ac.id) as total_clicks,
  count(ac.id) filter (
    where ac.clicked_at > (now() - interval '7 days')
  ) as clicks_7d,
  count(ac.id) filter (
    where ac.clicked_at > (now() - interval '30 days')
  ) as clicks_30d,
  count(distinct ac.session_id) as unique_sessions
from public.kdp_books as b
left join public.affiliate_clicks as ac
  on ac.book_id = b.id
where
  current_user = 'service_role'
  or exists (
    select 1
    from public.profiles as p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  )
group by b.id, b.title, b.asin, b.author;

-- Views are read-only application surfaces. Remove broad inherited and
-- explicit ACLs, then grant only the SELECT operations the app requires.
revoke all privileges on table public.affiliate_stats
  from public, anon, authenticated, service_role;
grant select on table public.affiliate_stats
  to authenticated, service_role;

-- 3. Make public featured content respect each caller's source-table RLS.
-- Preserve public read behavior, but do not leave unnecessary DML privileges.
alter view public.featured_content
  set (security_invoker = true);

revoke all privileges on table public.featured_content
  from public, anon, authenticated, service_role;
grant select on table public.featured_content
  to anon, authenticated, service_role;

commit;
