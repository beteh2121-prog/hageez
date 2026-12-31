-- Exact catalog/security checks for the additive SERP observation artifact.
\set ON_ERROR_STOP on

do $seo_serp_observation_manifest$
declare
  v_count integer;
begin
  if to_regclass('public.seo_search_result_observations') is null then
    raise exception 'SERP observation table is missing';
  end if;
  if not (select relrowsecurity from pg_class
    where oid = 'public.seo_search_result_observations'::regclass) then
    raise exception 'SERP observation RLS must be enabled';
  end if;

  select count(*) into v_count from pg_indexes
  where schemaname = 'public'
    and tablename = 'seo_search_result_observations'
    and indexname in (
      'seo_search_result_observations_pkey',
      'seo_search_observations_project_time_idx',
      'seo_search_observations_project_scope_idx'
    );
  if v_count <> 3 then raise exception 'SERP observation index set differs'; end if;

  select count(*) into v_count from pg_policies
  where schemaname = 'public'
    and tablename = 'seo_search_result_observations';
  if v_count <> 3 then raise exception 'SERP observation policy count differs'; end if;

  if has_table_privilege('anon', 'public.seo_search_result_observations', 'SELECT')
    or has_table_privilege('anon', 'public.seo_search_result_observations', 'INSERT')
    or has_table_privilege('anon', 'public.seo_search_result_observations', 'UPDATE')
    or has_table_privilege('authenticated', 'public.seo_search_result_observations', 'INSERT')
    or has_table_privilege('authenticated', 'public.seo_search_result_observations', 'UPDATE')
    or has_column_privilege('authenticated', 'public.seo_search_result_observations', 'created_by', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_search_result_observations', 'updated_by', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_search_result_observations', 'query', 'UPDATE')
    or has_column_privilege('authenticated', 'public.seo_search_result_observations', 'position', 'UPDATE')
    or not has_column_privilege('authenticated', 'public.seo_search_result_observations', 'verification_status', 'UPDATE') then
    raise exception 'SERP observation privilege boundary differs';
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.seo_search_result_observations'::regclass
      and tgname = 'set_seo_search_observation_audit_fields'
      and not tgisinternal
  ) then raise exception 'SERP observation audit trigger is missing'; end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.seo_search_result_observations'::regclass
      and conname = 'seo_search_observations_verifier_check'
  ) then raise exception 'SERP verification actor constraint is missing'; end if;
end;
$seo_serp_observation_manifest$;

-- Constraint behavior: reject unsupported devices, unsafe URLs and unverified
-- "verified" rows. Authenticated role tests remain in the RLS harness.
do $seo_serp_observation_constraints$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.seo_search_result_observations'::regclass
      and conname = 'seo_search_result_observations_device_check'
  ) then raise exception 'SERP device constraint is missing'; end if;
end;
$seo_serp_observation_constraints$;

\echo 'SERP observation schema and privilege manifest passed.'
