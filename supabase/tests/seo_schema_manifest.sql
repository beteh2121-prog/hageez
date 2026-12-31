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
  v_expected_foreign_keys text[] := array[
    'seo_research_sources_project_id_fkey',
    'seo_content_briefs_project_id_fkey',
    'seo_research_candidates_project_id_fkey'
  ];
  v_expected_triggers text[] := array[
    'seo_research_projects_audit_fields',
    'seo_research_sources_audit_fields',
    'seo_content_briefs_audit_fields',
    'set_seo_research_candidate_audit_fields',
    'seo_prewrite_decisions_append_only',
    'seo_prewrite_decisions_no_truncate'
  ];
  v_expected_policies text[] := array[
    'Editorial users read SEO research projects',
    'Editorial users create SEO research projects',
    'Editorial users update SEO research projects',
    'Editorial users delete SEO research projects',
    'Editorial users read SEO research sources',
    'Editorial users create SEO research sources',
    'Editorial users update SEO research sources',
    'Editorial users delete SEO research sources',
    'Editorial users read SEO content briefs',
    'Editorial users create SEO content briefs',
    'Editorial users update SEO content briefs',
    'Editorial users delete SEO content briefs',
    'Editorial users read SEO research candidates',
    'Editorial users create SEO research candidates',
    'Editorial users update SEO research candidates',
    'Editorial users delete SEO research candidates',
    'Editorial users read SEO pre-writing decisions',
    'Editorial users create SEO pre-writing decisions'
  ];
  v_expected_functions text[] := array[
    'seo_research_set_audit_fields',
    'set_seo_research_candidate_audit_fields',
    'seo_prewrite_decisions_guard'
  ];
  -- Clean replay intentionally excludes the five historical profile FKs
  -- found in the persistent test project's older foundation migration.
  v_expected_constraint_counts integer[] := array[13, 10, 10, 13, 17];
  v_actual_count integer;
  i integer;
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

  -- Search scope is a durable, nullable market and a four-value device contract.
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.seo_research_projects'::regclass
      and conname = 'seo_research_projects_target_market_check'
  ) then
    raise exception 'SEO schema manifest: target-market validation constraint is missing';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.seo_research_projects'::regclass
      and conname = 'seo_research_projects_device_check'
  ) then
    raise exception 'SEO schema manifest: persisted device-scope constraint is missing';
  end if;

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
    and tablename = any(v_expected_tables);

  if v_actual_count <> cardinality(v_expected_indexes)
    or exists (
      select 1 from unnest(v_expected_indexes) expected(name)
      where not exists (
        select 1 from pg_indexes actual
        where actual.schemaname = 'public'
          and actual.tablename = any(v_expected_tables)
          and actual.indexname = expected.name
      )
    ) then
    raise exception 'SEO schema manifest: index set differs from the exact expected set';
  end if;

  -- Assert every expected trigger exists.
  select count(*) into v_actual_count
  from pg_trigger t
  join pg_class c on c.oid = t.tgrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and not t.tgisinternal
    and c.relname = any(v_expected_tables);

  if v_actual_count <> cardinality(v_expected_triggers)
    or exists (
      select 1 from unnest(v_expected_triggers) expected(name)
      where not exists (
        select 1 from pg_trigger t
        join pg_class c on c.oid = t.tgrelid
        join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public'
          and c.relname = any(v_expected_tables)
          and not t.tgisinternal
          and t.tgname = expected.name
      )
    ) then
    raise exception 'SEO schema manifest: trigger set differs from the exact expected set';
  end if;

  -- Assert the exact named policy set across all five workspace tables.
  select count(*) into v_actual_count
  from pg_policies
  where schemaname = 'public' and tablename = any(v_expected_tables);

  if v_actual_count <> cardinality(v_expected_policies)
    or exists (
      select 1 from unnest(v_expected_policies) expected(name)
      where not exists (
        select 1 from pg_policies actual
        where actual.schemaname = 'public'
          and actual.tablename = any(v_expected_tables)
          and actual.policyname = expected.name
      )
    ) then
    raise exception 'SEO schema manifest: policy set differs from the exact expected set';
  end if;

  -- The only workspace foreign keys are the three child-to-project
  -- cascades. Actor UUIDs and decision history remain historical snapshots.
  select count(*) into v_actual_count
  from pg_constraint c
  join pg_class t on t.oid = c.conrelid
  join pg_namespace n on n.oid = t.relnamespace
  where n.nspname = 'public'
    and t.relname = any(v_expected_tables)
    and c.contype = 'f';

  if v_actual_count <> cardinality(v_expected_foreign_keys)
    or exists (
      select 1 from unnest(v_expected_foreign_keys) expected(name)
      where not exists (
        select 1 from pg_constraint c
        join pg_class t on t.oid = c.conrelid
        join pg_namespace n on n.oid = t.relnamespace
        where n.nspname = 'public'
          and t.relname = any(v_expected_tables)
          and c.contype = 'f'
          and c.conname = expected.name
          and c.confdeltype = 'c'
      )
    ) then
    raise exception 'SEO schema manifest: project-cascade foreign-key set differs';
  end if;

  -- Constraint counts are pinned per table to catch missing or unexpected
  -- PK, FK, UNIQUE and CHECK constraints during a clean replay.
  for i in 1..cardinality(v_expected_tables) loop
    select count(*) into v_actual_count
    from pg_constraint c
    join pg_class t on t.oid = c.conrelid
    join pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public' and t.relname = v_expected_tables[i];

    if v_actual_count <> v_expected_constraint_counts[i] then
      raise exception 'SEO schema manifest: expected % constraints on %, found %',
        v_expected_constraint_counts[i], v_expected_tables[i], v_actual_count;
    end if;
  end loop;

  -- Only the three tracked SEO trigger functions should exist in this slice.
  select count(*) into v_actual_count
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname = any(v_expected_functions);

  if v_actual_count <> cardinality(v_expected_functions) then
    raise exception 'SEO schema manifest: expected % tracked functions, found %',
      cardinality(v_expected_functions), v_actual_count;
  end if;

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


-- Pin the full column contract: exact names, PostgreSQL types, nullability
-- and default expressions. This catches drift that constraint counts cannot.
do $seo_column_manifest$
declare
  v_expected record;
  v_actual_count integer;
  v_expected_count integer;
  v_mismatch_count integer;
begin
  for v_expected in
    select * from (values
      ('seo_research_projects', array[
        'id|uuid|NO|gen_random_uuid()',
        'title|text|NO|',
        'content_type|text|NO|',
        'topic|text|NO|',
        'primary_keyword|text|YES|',
        'locale|text|NO|''en-US''::text',
        'language|text|NO|''English''::text',
        'device|text|NO|''all''::text',
        'target_market|text|YES|',
        'audience|text|YES|',
        'target_content_ref|text|YES|',
        'editorial_context|text|YES|',
        'status|text|NO|''draft''::text',
        'created_by|uuid|YES|auth.uid()',
        'updated_by|uuid|YES|auth.uid()',
        'created_at|timestamptz|NO|now()',
        'updated_at|timestamptz|NO|now()'
      ]::text[]),
      ('seo_research_sources', array[
        'id|uuid|NO|gen_random_uuid()',
        'project_id|uuid|NO|',
        'url|text|NO|',
        'normalized_url|text|NO|',
        'title|text|YES|',
        'publisher|text|YES|',
        'published_at|date|YES|',
        'captured_at|timestamptz|NO|now()',
        'evidence_excerpt|text|YES|',
        'notes|text|YES|',
        'verification_status|text|NO|''unverified''::text',
        'created_by|uuid|YES|auth.uid()',
        'created_at|timestamptz|NO|now()',
        'updated_at|timestamptz|NO|now()'
      ]::text[]),
      ('seo_content_briefs', array[
        'id|uuid|NO|gen_random_uuid()',
        'project_id|uuid|NO|',
        'search_intent|text|YES|',
        'intent_confidence|text|NO|''not_assessed''::text',
        'recommended_format|text|YES|',
        'unique_angle|text|YES|',
        'outline|jsonb|NO|''[]''::jsonb',
        'metadata_recommendations|jsonb|NO|''{}''::jsonb',
        'status|text|NO|''draft''::text',
        'created_by|uuid|YES|auth.uid()',
        'updated_by|uuid|YES|auth.uid()',
        'created_at|timestamptz|NO|now()',
        'updated_at|timestamptz|NO|now()'
      ]::text[]),
      ('seo_research_candidates', array[
        'id|uuid|NO|gen_random_uuid()',
        'project_id|uuid|NO|',
        'candidate_type|text|NO|',
        'candidate_text|text|NO|',
        'normalized_text|text|NO|',
        'source_type|text|NO|''editor_entered''::text',
        'provider_name|text|YES|',
        'evidence_url|text|YES|',
        'evidence_title|text|YES|',
        'evidence_publisher|text|YES|',
        'evidence_captured_at|timestamptz|YES|',
        'verification_status|text|NO|''unverified''::text',
        'editorial_note|text|YES|',
        'created_by|uuid|NO|',
        'updated_by|uuid|NO|',
        'created_at|timestamptz|NO|now()',
        'updated_at|timestamptz|NO|now()'
      ]::text[]),
      ('seo_prewrite_decisions', array[
        'id|uuid|NO|gen_random_uuid()',
        'submission_key|uuid|NO|gen_random_uuid()',
        'project_id|uuid|NO|',
        'project_snapshot|jsonb|NO|',
        'record_schema_version|int2|NO|1',
        'analyzer_version|text|NO|',
        'intent|text|NO|',
        'intent_confidence|text|NO|',
        'intent_analysis_snapshot|jsonb|NO|',
        'content_type_fit|text|NO|',
        'content_type_fit_rationale|text|NO|',
        'evidence_readiness|text|NO|',
        'evidence_snapshot|jsonb|NO|''[]''::jsonb',
        'recommended_action|text|NO|',
        'selected_action|text|NO|',
        'rationale|text|NO|',
        'override_reason|text|YES|',
        'decided_by|uuid|NO|',
        'decided_at|timestamptz|NO|'
      ]::text[])
    ) as expected(table_name, columns)
  loop
    select count(*) into v_expected_count
    from unnest(v_expected.columns);

    select count(*) into v_actual_count
    from information_schema.columns c
    where c.table_schema = 'public'
      and c.table_name = v_expected.table_name;

    if v_actual_count <> v_expected_count then
      raise exception 'SEO column manifest: expected % columns on %, found %',
        v_expected_count, v_expected.table_name, v_actual_count;
    end if;

    select count(*) into v_mismatch_count
    from unnest(v_expected.columns) spec
    left join information_schema.columns c
      on c.table_schema = 'public'
      and c.table_name = v_expected.table_name
      and c.column_name = split_part(spec, '|', 1)
    left join pg_class t
      on t.oid = to_regclass('public.' || v_expected.table_name)
    left join pg_attribute a
      on a.attrelid = t.oid
      and a.attname = c.column_name
      and a.attnum > 0
      and not a.attisdropped
    left join pg_attrdef d
      on d.adrelid = t.oid
      and d.adnum = a.attnum
    where c.column_name is null
      or c.udt_name <> split_part(spec, '|', 2)
      or c.is_nullable <> split_part(spec, '|', 3)
      or coalesce(pg_get_expr(d.adbin, d.adrelid), '')
        <> split_part(spec, '|', 4);

    if v_mismatch_count <> 0 then
      raise exception 'SEO column manifest: % column definitions differ on %',
        v_mismatch_count, v_expected.table_name;
    end if;
  end loop;
end;
$seo_column_manifest$;

\echo 'SEO exact column/type/nullability/default manifest passed.'


-- Pin policy semantics and trigger-function security, not just object names.
do $seo_security_manifest$
declare
  v_policy record;
  v_expected_commands text[] := array['SELECT', 'INSERT', 'UPDATE', 'DELETE'];
  v_function record;
  v_trigger record;
begin
  -- Every workspace policy is an authenticated, permissive editorial policy.
  -- The exact policy count/name set is asserted above; this block pins its
  -- role, command and row-predicate semantics.
  for v_policy in
    select * from pg_policies
    where schemaname = 'public'
      and tablename in (
        'seo_research_projects',
        'seo_research_sources',
        'seo_content_briefs',
        'seo_research_candidates',
        'seo_prewrite_decisions'
      )
  loop
    if v_policy.roles <> array['authenticated']::name[]
      or v_policy.permissive <> 'PERMISSIVE'
      or v_policy.cmd <> all(v_expected_commands) then
      raise exception 'SEO security manifest: unexpected policy role, mode or command on %',
        v_policy.policyname;
    end if;

    if v_policy.cmd in ('SELECT', 'DELETE')
      and (
        v_policy.qual is null
        or position('is_blog_editor' in v_policy.qual) = 0
        or v_policy.with_check is not null
      ) then
      raise exception 'SEO security manifest: invalid USING predicate on %',
        v_policy.policyname;
    end if;

    if v_policy.cmd = 'INSERT'
      and (
        v_policy.qual is not null
        or v_policy.with_check is null
        or position('is_blog_editor' in v_policy.with_check) = 0
      ) then
      raise exception 'SEO security manifest: invalid INSERT check on %',
        v_policy.policyname;
    end if;

    if v_policy.cmd = 'UPDATE'
      and (
        v_policy.qual is null
        or v_policy.with_check is null
        or position('is_blog_editor' in v_policy.qual) = 0
        or position('is_blog_editor' in v_policy.with_check) = 0
      ) then
      raise exception 'SEO security manifest: invalid UPDATE predicates on %',
        v_policy.policyname;
    end if;
  end loop;

  -- Trigger functions must remain invoker-rights PL/pgSQL with an empty
  -- search_path, and must not be directly executable by API roles.
  for v_function in
    select p.oid, p.proname, l.lanname, p.prosecdef, p.proconfig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join pg_language l on l.oid = p.prolang
    where n.nspname = 'public'
      and p.proname = any(array[
        'seo_research_set_audit_fields',
        'set_seo_research_candidate_audit_fields',
        'seo_prewrite_decisions_guard'
      ])
  loop
    if v_function.lanname <> 'plpgsql'
      or v_function.prosecdef
      or not coalesce(array_to_string(v_function.proconfig, ','), '')
        like '%search_path=""%' then
      raise exception 'SEO security manifest: unsafe trigger function configuration on %',
        v_function.proname;
    end if;

    if has_function_privilege('anon', v_function.oid, 'EXECUTE')
      or has_function_privilege('authenticated', v_function.oid, 'EXECUTE')
      or has_function_privilege('service_role', v_function.oid, 'EXECUTE') then
      raise exception 'SEO security manifest: API role can execute trigger function %',
        v_function.proname;
    end if;
  end loop;

  -- Each trigger must call the intended function and retain its event timing.
  for v_trigger in
    select t.tgname, t.tgtype, p.proname
    from pg_trigger t
    join pg_proc p on p.oid = t.tgfoid
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = any(array[
        'seo_research_projects',
        'seo_research_sources',
        'seo_content_briefs',
        'seo_research_candidates',
        'seo_prewrite_decisions'
      ])
      and not t.tgisinternal
  loop
    if v_trigger.tgname in (
      'seo_research_projects_audit_fields',
      'seo_research_sources_audit_fields',
      'seo_content_briefs_audit_fields'
    ) and (
      v_trigger.proname <> 'seo_research_set_audit_fields'
      or (v_trigger.tgtype & 23) <> 23
    ) then
      raise exception 'SEO security manifest: foundation audit trigger contract drifted: %',
        v_trigger.tgname;
    end if;

    if v_trigger.tgname = 'set_seo_research_candidate_audit_fields'
      and (
        v_trigger.proname <> 'set_seo_research_candidate_audit_fields'
        or (v_trigger.tgtype & 23) <> 23
      ) then
      raise exception 'SEO security manifest: candidate audit trigger contract drifted';
    end if;

    if v_trigger.tgname = 'seo_prewrite_decisions_append_only'
      and (
        v_trigger.proname <> 'seo_prewrite_decisions_guard'
        or (v_trigger.tgtype & 31) <> 31
      ) then
      raise exception 'SEO security manifest: append-only row trigger contract drifted';
    end if;

    if v_trigger.tgname = 'seo_prewrite_decisions_no_truncate'
      and (
        v_trigger.proname <> 'seo_prewrite_decisions_guard'
        or (v_trigger.tgtype & 34) <> 34
      ) then
      raise exception 'SEO security manifest: TRUNCATE guard trigger contract drifted';
    end if;
  end loop;
end;
$seo_security_manifest$;

\echo 'SEO policy semantics and trigger security manifest passed.'
