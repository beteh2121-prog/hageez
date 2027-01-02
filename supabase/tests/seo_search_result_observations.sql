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
    or has_column_privilege('authenticated', 'public.seo_search_result_observations', 'verified_by', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_search_result_observations', 'verification_status', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_search_result_observations', 'verified_by', 'UPDATE')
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

-- Exercise database constraints with a transaction-local test identity.
begin;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000099', true);
do $seo_serp_observation_constraints$
declare
  v_project_id uuid;
begin
  insert into public.seo_research_projects (title, content_type, topic, target_market, device)
  values ('SERP observation constraint fixture', 'book', 'SERP observation constraints', 'United States', 'all')
  returning id into v_project_id;

  insert into public.seo_search_result_observations (
    project_id, query, locale, market, device, observed_at, source_type,
    position, result_type, title
  ) values (
    v_project_id, 'Orthodox study books', 'en-US', 'United States', 'tablet',
    now(), 'editor_entered', 1, 'organic', 'Valid manual observation'
  );

  begin
    insert into public.seo_search_result_observations (
      project_id, query, locale, market, device, observed_at, source_type,
      position, result_type, title
    ) values (
      v_project_id, 'Orthodox study books', 'en-US', 'United States', 'all',
      now(), 'editor_entered', 1, 'organic', 'Invalid all-device observation'
    );
    raise exception 'An all-device observation unexpectedly passed validation';
  exception when check_violation then null;
  end;

  begin
    insert into public.seo_search_result_observations (
      project_id, query, locale, market, device, observed_at, source_type,
      position, result_type, title, result_url
    ) values (
      v_project_id, 'Orthodox study books', 'en-US', 'United States', 'mobile',
      now(), 'editor_entered', 1, 'organic', 'Credential URL', 'https://user:pass@example.org'
    );
    raise exception 'An embedded-credential URL unexpectedly passed validation';
  exception when check_violation then null;
  end;

  insert into public.seo_search_result_observations (
    project_id, query, locale, market, device, observed_at, source_type,
    position, result_type, title, verification_status
  ) values (
    v_project_id, 'Orthodox study books', 'en-US', 'United States', 'mobile',
    now(), 'editor_entered', 1, 'organic', 'Client attempted pre-verification', 'verified'
  );

  if not exists (
    select 1 from public.seo_search_result_observations
    where project_id = v_project_id
      and title = 'Client attempted pre-verification'
      and verification_status = 'unverified'
      and verified_by is null
  ) then
    raise exception 'The database did not force new observations to unverified state';
  end if;

  update public.seo_search_result_observations
  set verification_status = 'verified'
  where project_id = v_project_id
    and title = 'Client attempted pre-verification';

  if not exists (
    select 1 from public.seo_search_result_observations
    where project_id = v_project_id
      and title = 'Client attempted pre-verification'
      and verification_status = 'verified'
      and verified_by = '00000000-0000-0000-0000-000000000099'::uuid
  ) then
    raise exception 'The database did not assign the authenticated reviewer identity';
  end if;
end;
$seo_serp_observation_constraints$;
rollback;

\echo 'SERP observation schema and privilege manifest passed.
-- Runtime customer denial: authenticated table access remains editor/admin-only.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
do $seo_serp_observation_customer$
begin
  if (select count(*) from public.seo_search_result_observations) <> 0 then
    raise exception 'customer unexpectedly read SERP observations';
  end if;
  begin
    insert into public.seo_search_result_observations (project_id, query, locale, market, device, observed_at, source_type, position, result_type, title)
    values ('00000000-0000-0000-0000-000000000099', 'Customer attempt', 'en-US', 'United States', 'mobile', now(), 'editor_entered', 1, 'organic', 'Customer attempt');
    raise exception 'customer unexpectedly inserted a SERP observation';
  exception when insufficient_privilege then null;
  end;
end;
$seo_serp_observation_customer$;
rollback;

\echo 'SERP observation customer RLS denial passed.''

-- Positive runtime role coverage: editors can capture and admins can verify.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
do $seo_serp_observation_editor$
declare
  v_project_id uuid;
begin
  insert into public.seo_research_projects (title, content_type, topic, target_market)
  values ('Editor SERP RLS fixture', 'book', 'Positive SERP role test', 'United States')
  returning id into v_project_id;
  insert into public.seo_search_result_observations (
    project_id, query, locale, market, device, observed_at, source_type,
    position, result_type, title
  ) values (
    v_project_id, 'Editor role query', 'en-US', 'United States', 'mobile',
    now(), 'editor_entered', 2, 'organic', 'Editor role observation'
  );
end;
$seo_serp_observation_editor$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);
do $seo_serp_observation_admin$
begin
  update public.seo_search_result_observations
  set verification_status = 'verified'
  where title = 'Editor role observation';
  if not exists (
    select 1 from public.seo_search_result_observations
    where title = 'Editor role observation'
      and verification_status = 'verified'
      and verified_by = auth.uid()
  ) then
    raise exception 'admin could not verify an editor-created SERP observation';
  end if;
end;
$seo_serp_observation_admin$;
reset role;
rollback;

\echo 'SERP observation editor/admin positive RLS coverage passed.'
