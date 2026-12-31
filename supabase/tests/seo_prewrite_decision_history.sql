-- Append-only decision-history authorization, provenance and retention tests.
\set ON_ERROR_STOP on

\i supabase/sql/seo_prewrite_decision_history.sql

-- Anonymous users receive no table privileges; authenticated customers have
-- grants but are denied by the editorial RLS policy.
do $decision_privileges$
begin
  if has_table_privilege('anon', 'public.seo_prewrite_decisions', 'SELECT')
    or has_table_privilege('anon', 'public.seo_prewrite_decisions', 'INSERT')
    or has_table_privilege('authenticated', 'public.seo_prewrite_decisions', 'UPDATE')
    or has_table_privilege('authenticated', 'public.seo_prewrite_decisions', 'DELETE')
    or has_table_privilege('authenticated', 'public.seo_prewrite_decisions', 'TRUNCATE') then
    raise exception 'decision-history table privileges exceed the read/insert contract';
  end if;

  if has_column_privilege(
    'authenticated', 'public.seo_prewrite_decisions', 'decided_by', 'INSERT'
  ) or has_column_privilege(
    'authenticated', 'public.seo_prewrite_decisions', 'decided_at', 'INSERT'
  ) or has_column_privilege(
    'authenticated', 'public.seo_prewrite_decisions', 'id', 'INSERT'
  ) then
    raise exception 'client can supply database-owned decision identity fields';
  end if;
end;
$decision_privileges$;

-- A customer cannot read or insert decision history.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
do $decision_customer$
begin
  if (select count(*) from public.seo_prewrite_decisions) <> 0 then
    raise exception 'customer unexpectedly read decision history';
  end if;

  begin
    insert into public.seo_prewrite_decisions (
      project_id, project_snapshot, analyzer_version, intent, intent_confidence,
      intent_analysis_snapshot, content_type_fit, content_type_fit_rationale,
      evidence_readiness, evidence_snapshot, recommended_action, selected_action,
      rationale, override_reason
    ) values (
      '30000000-0000-0000-0000-000000000001',
      '{"title":"Customer attempt","topic":"unauthorized","primary_keyword":null,"locale":"en-US","content_type":"blog_article","target_content_ref":null}'::jsonb,
      'intent-rules-v1', 'informational', 'moderate',
      '{"query":"test","normalized_query":"test","signals":[],"explanation":"test","limitations":[]}'::jsonb,
      'aligned', 'Customer attempt.', 'adequate', '[]'::jsonb,
      'proceed', 'proceed', 'Customer attempt.', null
    );
    raise exception 'customer unexpectedly inserted decision history';
  exception when insufficient_privilege then
    null;
  end;
end;
$decision_customer$;
reset role;

-- Editor inserts a decision. The database supplies actor and timestamp.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
do $decision_editor$
declare
  v_project_id uuid;
  v_source_id uuid;
  v_decision_id uuid;
  v_decided_at timestamptz;
  v_submission_key uuid := '40000000-0000-0000-0000-000000000001';
begin
  insert into public.seo_research_projects (
    title, content_type, topic, primary_keyword, locale, target_content_ref
  ) values (
    'Decision history retention test', 'book', 'Ethiopian Orthodox study book',
    'Ethiopian Orthodox study book', 'en-US', 'book-record-123'
  ) returning id into v_project_id;

  insert into public.seo_research_sources (
    project_id, url, normalized_url, title, publisher, verification_status
  ) values (
    v_project_id, 'https://example.org/decision-evidence',
    'https://example.org/decision-evidence', 'Evidence source',
    'Example publisher', 'editor_verified'
  ) returning id into v_source_id;

  insert into public.seo_prewrite_decisions (
    project_id, submission_key, project_snapshot, record_schema_version, analyzer_version,
    intent, intent_confidence, intent_analysis_snapshot, content_type_fit,
    content_type_fit_rationale, evidence_readiness, evidence_snapshot,
    recommended_action, selected_action, rationale, override_reason
  ) values (
    v_project_id,
    v_submission_key,
    jsonb_build_object(
      'title', 'Decision history retention test',
      'topic', 'Ethiopian Orthodox study book',
      'primary_keyword', 'Ethiopian Orthodox study book',
      'locale', 'en-US',
      'content_type', 'book',
      'target_content_ref', 'book-record-123'
    ),
    1,
    'intent-rules-v1',
    'informational',
    'moderate',
    jsonb_build_object(
      'query', 'Ethiopian Orthodox study book',
      'normalized_query', 'ethiopian orthodox study book',
      'signals', jsonb_build_array(jsonb_build_object(
        'intent', 'informational', 'phrase', 'study', 'weight', 2
      )),
      'explanation', 'A deterministic intent hypothesis.',
      'limitations', jsonb_build_array('Not a live SERP observation.')
    ),
    'aligned',
    'The selected content type is compatible with the current hypothesis.',
    'adequate',
    jsonb_build_array(jsonb_build_object(
      'source_id', v_source_id::text,
      'url', 'https://example.org/decision-evidence',
      'title', 'Evidence source',
      'publisher', 'Example publisher',
      'published_at', null,
      'captured_at', '2026-12-31T10:00:00Z',
      'verification_status', 'editor_verified'
    )),
    'proceed',
    'proceed',
    'The editor reviewed the available source evidence.',
    null
  ) returning id, decided_at into v_decision_id, v_decided_at;

  if not exists (
    select 1 from public.seo_prewrite_decisions
    where id = v_decision_id
      and decided_by = auth.uid()
      and decided_at = v_decided_at
      and decided_at <= clock_timestamp()
      and decided_at > clock_timestamp() - interval '1 minute'
  ) then
    raise exception 'decision actor/timestamp were not assigned by the database';
  end if;

  -- Repeating the same submission key must not create a second event.
  begin
    insert into public.seo_prewrite_decisions (
      project_id, submission_key, project_snapshot, analyzer_version, intent, intent_confidence,
      intent_analysis_snapshot, content_type_fit, content_type_fit_rationale,
      evidence_readiness, evidence_snapshot, recommended_action, selected_action,
      rationale, override_reason
    )
    select project_id, submission_key, project_snapshot, analyzer_version, intent, intent_confidence,
      intent_analysis_snapshot, content_type_fit, content_type_fit_rationale,
      evidence_readiness, evidence_snapshot, recommended_action, selected_action,
      rationale, override_reason
    from public.seo_prewrite_decisions where id = v_decision_id;
    raise exception 'duplicate decision submission key was accepted';
  exception when unique_violation then
    null;
  end;

  -- Client attempts to provide DB-owned actor/time columns must be rejected.
  begin
    insert into public.seo_prewrite_decisions (
      project_id, project_snapshot, analyzer_version, intent, intent_confidence,
      intent_analysis_snapshot, content_type_fit, content_type_fit_rationale,
      evidence_readiness, evidence_snapshot, recommended_action, selected_action,
      rationale, override_reason, decided_by, decided_at
    ) values (
      v_project_id,
      '{"title":"Spoof","topic":"Spoof","primary_keyword":null,"locale":"en-US","content_type":"book","target_content_ref":null}'::jsonb,
      'intent-rules-v1', 'informational', 'moderate',
      '{"query":"test","normalized_query":"test","signals":[],"explanation":"test","limitations":[]}'::jsonb,
      'aligned', 'Test.', 'adequate', '[]'::jsonb,
      'proceed', 'proceed', 'Test.', null,
      '00000000-0000-0000-0000-000000000003', '2000-01-01T00:00:00Z'
    );
    raise exception 'client unexpectedly supplied decision actor/time';
  exception when insufficient_privilege then
    null;
  end;

  -- Invalid override combinations and malformed nested evidence are rejected.
  begin
    insert into public.seo_prewrite_decisions (
      project_id, project_snapshot, analyzer_version, intent, intent_confidence,
      intent_analysis_snapshot, content_type_fit, content_type_fit_rationale,
      evidence_readiness, evidence_snapshot, recommended_action, selected_action,
      rationale, override_reason
    ) values (
      v_project_id,
      '{"title":"Invalid override","topic":"Test","primary_keyword":null,"locale":"en-US","content_type":"book","target_content_ref":null}'::jsonb,
      'intent-rules-v1', 'informational', 'moderate',
      '{"query":"test","normalized_query":"test","signals":[],"explanation":"test","limitations":[]}'::jsonb,
      'aligned', 'Test.', 'adequate', '[]'::jsonb,
      'proceed', 'stop', 'Test.', null
    );
    raise exception 'invalid override combination was accepted';
  exception when check_violation then
    null;
  end;

  begin
    insert into public.seo_prewrite_decisions (
      project_id, project_snapshot, analyzer_version, intent, intent_confidence,
      intent_analysis_snapshot, content_type_fit, content_type_fit_rationale,
      evidence_readiness, evidence_snapshot, recommended_action, selected_action,
      rationale, override_reason
    ) values (
      v_project_id,
      '{"title":"Invalid evidence","topic":"Test","primary_keyword":null,"locale":"en-US","content_type":"book","target_content_ref":null}'::jsonb,
      'intent-rules-v1', 'informational', 'moderate',
      '{"query":"test","normalized_query":"test","signals":[],"explanation":"test","limitations":[]}'::jsonb,
      'aligned', 'Test.', 'adequate',
      '[{"source_id":"not-a-uuid","url":"file:///etc/passwd","verification_status":"unknown"}]'::jsonb,
      'proceed', 'proceed', 'Test.', null
    );
    raise exception 'malformed evidence snapshot was accepted';
  exception when check_violation then
    null;
  end;

  -- Missing required evidence fields must not pass via SQL NULL semantics.
  begin
    insert into public.seo_prewrite_decisions (
      project_id, project_snapshot, analyzer_version, intent, intent_confidence,
      intent_analysis_snapshot, content_type_fit, content_type_fit_rationale,
      evidence_readiness, evidence_snapshot, recommended_action, selected_action,
      rationale, override_reason
    ) values (
      v_project_id,
      '{"title":"Missing evidence fields","topic":"Test","primary_keyword":null,"locale":"en-US","content_type":"book","target_content_ref":null}'::jsonb,
      'intent-rules-v1', 'informational', 'moderate',
      '{"query":"test","normalized_query":"test","signals":[],"explanation":"test","limitations":[]}'::jsonb,
      'aligned', 'Test.', 'adequate',
      '[{"title":"Missing source identity and capture fields"}]'::jsonb,
      'proceed', 'proceed', 'Test.', null
    );
    raise exception 'evidence item missing required fields was accepted';
  exception when check_violation then
    null;
  end;

  -- Timestamp strings must parse as real timestamps, not merely be strings.
  begin
    insert into public.seo_prewrite_decisions (
      project_id, project_snapshot, analyzer_version, intent, intent_confidence,
      intent_analysis_snapshot, content_type_fit, content_type_fit_rationale,
      evidence_readiness, evidence_snapshot, recommended_action, selected_action,
      rationale, override_reason
    ) values (
      v_project_id,
      '{"title":"Invalid capture timestamp","topic":"Test","primary_keyword":null,"locale":"en-US","content_type":"book","target_content_ref":null}'::jsonb,
      'intent-rules-v1', 'informational', 'moderate',
      '{"query":"test","normalized_query":"test","signals":[],"explanation":"test","limitations":[]}'::jsonb,
      'aligned', 'Test.', 'adequate',
      jsonb_build_array(jsonb_build_object(
        'source_id', v_source_id::text,
        'url', 'https://example.org/decision-evidence',
        'captured_at', 'not-a-timestamp',
        'verification_status', 'editor_verified'
      )),
      'proceed', 'proceed', 'Test.', null
    );
    raise exception 'invalid evidence timestamp was accepted';
  exception when check_violation then
    null;
  end;

  -- Required project snapshot fields cannot be JSON null.
  begin
    insert into public.seo_prewrite_decisions (
      project_id, project_snapshot, analyzer_version, intent, intent_confidence,
      intent_analysis_snapshot, content_type_fit, content_type_fit_rationale,
      evidence_readiness, evidence_snapshot, recommended_action, selected_action,
      rationale, override_reason
    ) values (
      v_project_id,
      '{"title":null,"topic":"Test","primary_keyword":null,"locale":"en-US","content_type":"book","target_content_ref":null}'::jsonb,
      'intent-rules-v1', 'informational', 'moderate',
      '{"query":"test","normalized_query":"test","signals":[],"explanation":"test","limitations":[]}'::jsonb,
      'aligned', 'Test.', 'adequate', '[]'::jsonb,
      'proceed', 'proceed', 'Test.', null
    );
    raise exception 'JSON-null project title was accepted';
  exception when check_violation then
    null;
  end;

  -- Required intent fields and arrays cannot be JSON null.
  begin
    insert into public.seo_prewrite_decisions (
      project_id, project_snapshot, analyzer_version, intent, intent_confidence,
      intent_analysis_snapshot, content_type_fit, content_type_fit_rationale,
      evidence_readiness, evidence_snapshot, recommended_action, selected_action,
      rationale, override_reason
    ) values (
      v_project_id,
      '{"title":"Null intent fields","topic":"Test","primary_keyword":null,"locale":"en-US","content_type":"book","target_content_ref":null}'::jsonb,
      'intent-rules-v1', 'informational', 'moderate',
      '{"query":null,"normalized_query":"test","signals":null,"explanation":"test","limitations":[]}'::jsonb,
      'aligned', 'Test.', 'adequate', '[]'::jsonb,
      'proceed', 'proceed', 'Test.', null
    );
    raise exception 'JSON-null intent fields were accepted';
  exception when check_violation then
    null;
  end;

  -- The event survives project/source deletion because its UUID and evidence
  -- are snapshots, not cascading foreign keys.
  delete from public.seo_research_projects where id = v_project_id;

  if exists (
    select 1 from public.seo_research_projects where id = v_project_id
  ) or exists (
    select 1 from public.seo_research_sources where project_id = v_project_id
  ) then
    raise exception 'project/source fixture was not deleted';
  end if;

  if not exists (
    select 1 from public.seo_prewrite_decisions
    where id = v_decision_id
      and project_id = v_project_id
      and project_snapshot ->> 'title' = 'Decision history retention test'
      and jsonb_array_length(evidence_snapshot) = 1
      and evidence_snapshot -> 0 ->> 'source_id' = v_source_id::text
  ) then
    raise exception 'decision history or evidence snapshot did not survive project deletion';
  end if;
end;
$decision_editor$;
reset role;

-- Admins can read and insert decision events.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', false);
do $decision_admin$
begin
  if (select count(*) from public.seo_prewrite_decisions) <> 1 then
    raise exception 'admin could not read editor decision history';
  end if;

  insert into public.seo_prewrite_decisions (
    project_id, project_snapshot, analyzer_version, intent, intent_confidence,
    intent_analysis_snapshot, content_type_fit, content_type_fit_rationale,
    evidence_readiness, evidence_snapshot, recommended_action, selected_action,
    rationale, override_reason
  ) values (
    '30000000-0000-0000-0000-000000000002',
    '{"title":"Admin decision","topic":"Test","primary_keyword":null,"locale":"en-US","content_type":"blog_article","target_content_ref":null}'::jsonb,
    'intent-rules-v1', 'unclear', 'none',
    '{"query":"test","normalized_query":"test","signals":[],"explanation":"No supported signal.","limitations":[]}'::jsonb,
    'unclear', 'Intent is unclear.', 'not_reviewed', '[]'::jsonb,
    'gather_more_evidence', 'gather_more_evidence', 'Collect evidence first.', null
  );

  if (select count(*) from public.seo_prewrite_decisions) <> 2 then
    raise exception 'admin could not insert/read decision history';
  end if;
end;
$decision_admin$;
reset role;

-- Owners can reach the defensive trigger, which still refuses mutation.
do $decision_immutable$
declare
  v_id uuid;
begin
  select id into v_id
  from public.seo_prewrite_decisions
  where project_snapshot ->> 'title' = 'Admin decision'
  limit 1;

  begin
    update public.seo_prewrite_decisions
    set rationale = 'Tampered history'
    where id = v_id;
    raise exception 'defensive trigger allowed decision update';
  exception when sqlstate '55000' then
    null;
  end;

  begin
    delete from public.seo_prewrite_decisions where id = v_id;
    raise exception 'defensive trigger allowed decision deletion';
  exception when sqlstate '55000' then
    null;
  end;

  begin
    truncate table public.seo_prewrite_decisions;
    raise exception 'defensive trigger allowed decision truncation';
  exception when sqlstate '55000' then
    null;
  end;
end;
$decision_immutable$;

\echo 'SEO pre-writing decision-history RLS and immutability tests passed.'
