-- Deterministic catalog manifest for the tracked SEO SQL artifacts.
-- This runs only in the ephemeral PostgreSQL CI service after the SQL artifacts
-- have been replayed from an empty database. It does not certify a persistent
-- Supabase project's migration history or live schema equivalence.
\set ON_ERROR_STOP on

do $seo_schema_manifest$
declare
  v_table text;
  v_expected_tables text[] := array[
    'seo_research_projects',
    'seo_research_sources',
    'seo_content_briefs',
    'seo_research_candidates',
    'seo_prewrite_decisions'
  ];
  v_expected_indexes text[] := array[
    'seo_research_projects_pkey',
    'seo_research_projects_status_updated_idx',
    'seo_research_projects_content_type_idx',
    'seo_research_projects_created_by_idx',
    'seo_research_sources_pkey',
    'seo_research_sources_project_url_unique',
    'seo_research_sources_project_captured_idx',
    'seo_content_briefs_pkey',
    'seo_content_briefs_project_id_key',
    'seo_content_briefs_status_updated_idx',
    'seo_research_candidates_pkey',
    'seo_research_candidates_unique_text',
    'seo_research_candidates_project_type_created_idx',
    'seo_research_candidates_creator_created_idx',
    'seo_prewrite_decisions_pkey',
    'seo_prewrite_decisions_submission_key_unique',
    'seo_prewrite_decisions_project_history_idx',
    'seo_prewrite_decisions_actor_history_idx'
  ];
  v_expected_triggers text[] := array[
    'seo_research_projects_audit_fields',
    'seo_research_sources_audit_fields',
    'seo_content_briefs_audit_fields',
    'set_seo_research_candidate_audit_fields',
    'seo_prewrite_decisions_append_only',
    'seo_prewrite_decisions_no_truncate'
  ];
  v_actual_count integer;
begin
  -- All five workspace tables must exist and have RLS enabled.
  foreach v_table in array v_expected_tables loop
    if to_regclass('public.' || v_table) is null then
      raise exception 'SEO schema manifest: missing table %', v_table;
    end if;

    if not exists (
      select 1 from pg_class
      where oid = to_regclass('public.' || v_table)
        and relrowsecurity
    ) then
      raise exception 'SEO schema manifest: RLS is not enabled on %', v_table;
    end if;

    if has_table_privilege('anon', 'public.' || v_table, 'SELECT')
      or has_table_privilege('anon', 'public.' || v_table, 'INSERT')
      or has_table_privilege('anon', 'public.' || v_table, 'UPDATE')
      or has_table_privilege('anon', 'public.' || v_table, 'DELETE')
      or has_table_privilege('anon', 'public.' || v_table, 'TRUNCATE') then
      raise exception 'SEO schema manifest: anon has unexpected privileges on %', v_table;
    end if;
  end loop;

  -- The tracked foundation deliberately keeps actor UUIDs independent of
  -- profiles. Decision history is a durable snapshot, not a cascading child.
  if exists (
    select 1
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    where c.contype = 'f'
      and t.relname in (
        'seo_research_projects', 'seo_research_sources', 'seo_content_briefs'
      )
      and c.confrelid = 'public.profiles'::regclass
  ) then
    raise exception 'SEO schema manifest: foundation actor UUIDs must not reference profiles';
  end if;

  if exists (
    select 1 from pg_constraint
    where contype = 'f'
      and conrelid = 'public.seo_prewrite_decisions'::regclass
  ) then
    raise exception 'SEO schema manifest: decision history must not have foreign keys';
  end if;

  -- Assert the complete expected index-name set, not merely a minimum count.
  select count(*) into v_actual_count
  from pg_indexes
  where schemaname = 'public'
    and tablename = any(v_expected_tables)
    and indexname = any(v_expected_indexes);

  if v_actual_count <> cardinality(v_expected_indexes) then
    raise exception 'SEO schema manifest: expected % named indexes, found %',
      cardinality(v_expected_indexes), v_actual_count;
  end if;

  -- Assert every expected trigger exists.
  select count(*) into v_actual_count
  from pg_trigger t
  join pg_class c on c.oid = t.tgrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and not t.tgisinternal
    and t.tgname = any(v_expected_triggers);

  if v_actual_count <> cardinality(v_expected_triggers) then
    raise exception 'SEO schema manifest: expected % named triggers, found %',
      cardinality(v_expected_triggers), v_actual_count;
  end if;

  -- Four editorial policies on each mutable workspace table and two
  -- read/insert policies on append-only decision history.
  foreach v_table in array v_expected_tables loop
    select count(*) into v_actual_count
    from pg_policies
    where schemaname = 'public' and tablename = v_table;

    if v_actual_count <> (case when v_table = 'seo_prewrite_decisions' then 2 else 4 end) then
      raise exception 'SEO schema manifest: unexpected policy count % on %',
        v_actual_count, v_table;
    end if;
  end loop;

  -- Candidate writes are column-scoped. Identity, normalized text and audit
  -- fields are owned by the database; table-level INSERT/UPDATE must stay off.
  if not has_table_privilege(
      'authenticated', 'public.seo_research_candidates', 'SELECT'
    )
    or not has_table_privilege(
      'authenticated', 'public.seo_research_candidates', 'DELETE'
    )
    or has_table_privilege(
      'authenticated', 'public.seo_research_candidates', 'INSERT'
    )
    or has_table_privilege(
      'authenticated', 'public.seo_research_candidates', 'UPDATE'
    )
    or not has_column_privilege(
      'authenticated', 'public.seo_research_candidates', 'project_id', 'INSERT'
    )
    or not has_column_privilege(
      'authenticated', 'public.seo_research_candidates', 'candidate_text', 'UPDATE'
    )
    or has_column_privilege(
      'authenticated', 'public.seo_research_candidates', 'created_by', 'INSERT'
    )
    or has_column_privilege(
      'authenticated', 'public.seo_research_candidates', 'updated_by', 'INSERT'
    )
    or has_column_privilege(
      'authenticated', 'public.seo_research_candidates', 'normalized_text', 'INSERT'
    ) then
    raise exception 'SEO schema manifest: candidate column-grant contract drifted';
  end if;

  -- Decision history is readable and insertable only through the intended
  -- columns; DB-owned identity/time and all mutation privileges stay protected.
  if not has_table_privilege(
      'authenticated', 'public.seo_prewrite_decisions', 'SELECT'
    )
    or has_table_privilege(
      'authenticated', 'public.seo_prewrite_decisions', 'INSERT'
    )
    or not has_column_privilege(
      'authenticated', 'public.seo_prewrite_decisions', 'project_id', 'INSERT'
    )
    or has_column_privilege(
      'authenticated', 'public.seo_prewrite_decisions', 'decided_by', 'INSERT'
    )
    or has_column_privilege(
      'authenticated', 'public.seo_prewrite_decisions', 'decided_at', 'INSERT'
    )
    or has_table_privilege(
      'authenticated', 'public.seo_prewrite_decisions', 'UPDATE'
    )
    or has_table_privilege(
      'authenticated', 'public.seo_prewrite_decisions', 'DELETE'
    )
    or has_table_privilege(
      'authenticated', 'public.seo_prewrite_decisions', 'TRUNCATE'
    ) then
    raise exception 'SEO schema manifest: decision-history privilege contract drifted';
  end if;

  -- The row guard and statement-level TRUNCATE guard are separate controls.
  if not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.seo_prewrite_decisions'::regclass
      and tgname = 'seo_prewrite_decisions_append_only'
      and (tgtype & 1) = 1
  ) or not exists (
    select 1 from pg_trigger
    where tgrelid = 'public.seo_prewrite_decisions'::regclass
      and tgname = 'seo_prewrite_decisions_no_truncate'
      and (tgtype & 32) = 32
  ) then
    raise exception 'SEO schema manifest: append-only/NO TRUNCATE guards are incomplete';
  end if;
end;
$seo_schema_manifest$;

\echo 'SEO schema catalog manifest passed.'
