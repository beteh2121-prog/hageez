-- Exact schema/grant checks and behavior tests for append-only keyword metrics.
\set ON_ERROR_STOP on

do $seo_keyword_metric_manifest$
declare v_count integer;
begin
  if to_regclass('public.seo_keyword_metrics') is null then
    raise exception 'Keyword metric table is missing';
  end if;
  if not (select relrowsecurity from pg_class
    where oid = 'public.seo_keyword_metrics'::regclass) then
    raise exception 'Keyword metric RLS must be enabled';
  end if;

  select count(*) into v_count from pg_indexes
  where schemaname = 'public'
    and tablename = 'seo_keyword_metrics'
    and indexname in (
      'seo_keyword_metrics_pkey',
      'seo_keyword_metrics_project_captured_idx',
      'seo_keyword_metrics_project_keyword_type_idx'
    );
  if v_count <> 3 then raise exception 'Keyword metric index set differs'; end if;

  select count(*) into v_count from pg_policies
  where schemaname = 'public'
    and tablename = 'seo_keyword_metrics';
  if v_count <> 2 then raise exception 'Keyword metric policy count differs'; end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'seo_keyword_metrics'
      and policyname = 'Editorial users read keyword metrics'
      and cmd = 'SELECT'
      and 'authenticated' = any(roles)
      and coalesce(qual, '') like '%is_blog_editor%'
  ) or not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'seo_keyword_metrics'
      and policyname = 'Editorial users create keyword metrics'
      and cmd = 'INSERT'
      and 'authenticated' = any(roles)
      and coalesce(with_check, '') like '%is_blog_editor%'
      and coalesce(with_check, '') like '%auth.uid%'
  ) then
    raise exception 'Keyword metric policies do not enforce authenticated editorial access';
  end if;

  if has_table_privilege('anon', 'public.seo_keyword_metrics', 'SELECT')
    or has_table_privilege('anon', 'public.seo_keyword_metrics', 'INSERT')
    or has_table_privilege('anon', 'public.seo_keyword_metrics', 'UPDATE')
    or has_table_privilege('anon', 'public.seo_keyword_metrics', 'DELETE')
    or has_table_privilege('authenticated', 'public.seo_keyword_metrics', 'INSERT')
    or has_table_privilege('authenticated', 'public.seo_keyword_metrics', 'UPDATE')
    or has_table_privilege('authenticated', 'public.seo_keyword_metrics', 'DELETE')
    or has_column_privilege('authenticated', 'public.seo_keyword_metrics', 'created_by', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_keyword_metrics', 'created_at', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_keyword_metrics', 'captured_at', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_keyword_metrics', 'evidence_source_url', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_keyword_metrics', 'evidence_source_captured_at', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_keyword_metrics', 'value', 'UPDATE')
    or not has_column_privilege('authenticated', 'public.seo_keyword_metrics', 'value', 'INSERT') then
    raise exception 'Keyword metric privilege boundary differs';
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.seo_keyword_metrics'::regclass
      and tgname = 'set_seo_keyword_metric_audit_fields'
      and not tgisinternal
  ) then raise exception 'Keyword metric audit/append-only trigger is missing'; end if;

  select count(*) into v_count
  from pg_constraint
  where conrelid = 'public.seo_keyword_metrics'::regclass
    and contype = 'f';
  if v_count <> 1 or not exists (
    select 1 from pg_constraint
    where conrelid = 'public.seo_keyword_metrics'::regclass
      and contype = 'f'
      and confrelid = 'public.seo_research_projects'::regclass
  ) then
    raise exception 'Keyword metric rows must cascade only with their project; evidence is stored as a source snapshot';
  end if;

  if has_function_privilege('anon', 'public.set_seo_keyword_metric_audit_fields()', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.set_seo_keyword_metric_audit_fields()', 'EXECUTE')
    or has_function_privilege('service_role', 'public.set_seo_keyword_metric_audit_fields()', 'EXECUTE') then
    raise exception 'Keyword metric trigger function must not be directly executable by API roles';
  end if;
end;
$seo_keyword_metric_manifest$;

begin;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000098', true);
do $seo_keyword_metric_behavior$
declare
  v_project_id uuid;
  v_other_project_id uuid;
  v_source_id uuid;
begin
  insert into public.seo_research_projects (title, content_type, topic, target_market)
  values ('Keyword metric fixture', 'book', 'Metric provenance tests', 'United States')
  returning id into v_project_id;
  insert into public.seo_research_projects (title, content_type, topic, target_market)
  values ('Other metric fixture', 'book', 'Cross-project evidence rejection', 'United States')
  returning id into v_other_project_id;

  insert into public.seo_research_sources (
    project_id, url, normalized_url, title
  ) values (
    v_project_id, 'https://example.org/metric-source',
    'https://example.org/metric-source', 'Metric source'
  ) returning id into v_source_id;

  insert into public.seo_keyword_metrics (
    project_id, keyword, metric_type, value, unit, status,
    locale, market, device
  ) values (
    v_project_id, 'Orthodox study books', 'search_volume', null, 'searches/month',
    'unavailable', 'en-US', 'United States', 'all'
  );

  insert into public.seo_keyword_metrics (
    project_id, keyword, metric_type, value, unit, status,
    locale, market, device, evidence_source_id
  ) values (
    v_project_id, 'Orthodox study books', 'search_volume', 1200, 'searches/month',
    'observed', 'en-US', 'United States', 'mobile', v_source_id
  );

  if not exists (
    select 1 from public.seo_keyword_metrics
    where project_id = v_project_id
      and keyword = 'Orthodox study books'
      and evidence_source_id = v_source_id
      and evidence_source_url = 'https://example.org/metric-source'
      and evidence_source_title = 'Metric source'
      and evidence_source_captured_at is not null
  ) then
    raise exception 'Metric evidence source snapshot was not preserved';
  end if;

  begin
    insert into public.seo_keyword_metrics (
      project_id, keyword, metric_type, value, unit, status,
      locale, market, device
    ) values (
      v_project_id, 'Missing evidence', 'search_volume', 100, 'searches/month',
      'observed', 'en-US', 'United States', 'mobile'
    );
    raise exception 'Available metric without evidence unexpectedly passed';
  exception when check_violation then null;
  end;

  begin
    insert into public.seo_keyword_metrics (
      project_id, keyword, metric_type, value, unit, status,
      locale, market, device, evidence_source_id
    ) values (
      v_project_id, 'Negative metric', 'search_volume', -1, 'searches/month',
      'observed', 'en-US', 'United States', 'mobile', v_source_id
    );
    raise exception 'Negative metric value unexpectedly passed';
  exception when check_violation then null;
  end;

  begin
    insert into public.seo_keyword_metrics (
      project_id, keyword, metric_type, value, unit, status,
      locale, market, device, evidence_source_id
    ) values (
      v_project_id, 'Non-finite metric', 'search_volume', 'NaN'::numeric, 'searches/month',
      'observed', 'en-US', 'United States', 'mobile', v_source_id
    );
    raise exception 'Non-finite metric value unexpectedly passed';
  exception when check_violation then null;
  end;

  begin
    insert into public.seo_keyword_metrics (
      project_id, keyword, metric_type, value, unit, status,
      locale, market, device, evidence_source_id
    ) values (
      v_project_id, 'Cross-project source', 'search_volume', 100, 'searches/month',
      'observed', 'en-US', 'United States', 'mobile', v_source_id
    );
    -- Same-project source is valid; exercise cross-project mismatch below.
  exception when others then
    raise;
  end;

  begin
    insert into public.seo_keyword_metrics (
      project_id, keyword, metric_type, value, unit, status,
      locale, market, device, evidence_source_id
    ) values (
      v_other_project_id, 'Cross-project source', 'search_volume', 100, 'searches/month',
      'observed', 'en-US', 'United States', 'mobile', v_source_id
    );
    raise exception 'Cross-project evidence source unexpectedly passed';
  exception when foreign_key_violation then null;
  end;

  begin
    update public.seo_keyword_metrics set notes = 'mutated'
    where project_id = v_project_id;
    raise exception 'Append-only metric row unexpectedly allowed update';
  exception when sqlstate '55000' then null;
  end;

  delete from public.seo_research_sources where id = v_source_id;
  if not exists (
    select 1 from public.seo_keyword_metrics
    where project_id = v_project_id
      and evidence_source_id = v_source_id
      and evidence_source_url = 'https://example.org/metric-source'
  ) then
    raise exception 'Deleting a source rewrote an existing metric provenance snapshot';
  end if;
end;
$seo_keyword_metric_behavior$;
rollback;

\echo 'Keyword metric schema, provenance, scope and append-only tests passed.
-- Runtime customer denial: grants alone must not expose metrics or permit capture.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
do $seo_keyword_metric_customer$
begin
  if (select count(*) from public.seo_keyword_metrics) <> 0 then
    raise exception 'customer unexpectedly read keyword metrics';
  end if;
  begin
    insert into public.seo_keyword_metrics (project_id, keyword, metric_type, value, unit, status, locale, market, device)
    values ('00000000-0000-0000-0000-000000000099', 'Customer attempt', 'search_volume', null, 'searches/month', 'unavailable', 'en-US', 'United States', 'mobile');
    raise exception 'customer unexpectedly inserted a keyword metric';
  exception when insufficient_privilege then null;
  end;
end;
$seo_keyword_metric_customer$;
rollback;

\echo 'Keyword metric customer RLS denial passed.''

-- Positive runtime role coverage: editors can capture; admins can read.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
do $seo_keyword_metric_editor$
declare
  v_project_id uuid;
  v_source_id uuid;
begin
  insert into public.seo_research_projects (title, content_type, topic, target_market)
  values ('Editor metric RLS fixture', 'book', 'Positive metric role test', 'United States')
  returning id into v_project_id;
  insert into public.seo_research_sources (project_id, url, normalized_url, title)
  values (v_project_id, 'https://example.org/editor-metric-role',
    'https://example.org/editor-metric-role', 'Editor metric evidence')
  returning id into v_source_id;
  insert into public.seo_keyword_metrics (
    project_id, keyword, metric_type, value, unit, status,
    locale, market, device, evidence_source_id
  ) values (
    v_project_id, 'Editor role keyword', 'search_volume', 42, 'searches/month',
    'observed', 'en-US', 'United States', 'mobile', v_source_id
  );
end;
$seo_keyword_metric_editor$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);
do $seo_keyword_metric_admin$
begin
  if not exists (
    select 1 from public.seo_keyword_metrics
    where keyword = 'Editor role keyword' and value = 42
  ) then
    raise exception 'admin could not read an editor-created keyword metric';
  end if;
end;
$seo_keyword_metric_admin$;
reset role;
rollback;

\echo 'Keyword metric editor/admin positive RLS coverage passed.'
