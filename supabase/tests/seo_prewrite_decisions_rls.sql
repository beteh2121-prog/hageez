-- RLS, provenance and append-only tests for SEO pre-writing decisions.
-- Included after supabase/tests/seo_research_rls.sql has created the workspace.
\set ON_ERROR_STOP on

-- Anonymous role receives no table access.
do $anon_decision_access$
begin
  if has_table_privilege('anon', 'public.seo_prewrite_decisions', 'SELECT')
    or has_table_privilege('anon', 'public.seo_prewrite_decisions', 'INSERT')
    or has_table_privilege('anon', 'public.seo_prewrite_decisions', 'UPDATE')
    or has_table_privilege('anon', 'public.seo_prewrite_decisions', 'DELETE') then
    raise exception 'anon unexpectedly has privileges on SEO prewriting decisions';
  end if;
end;
$anon_decision_access$;

-- A customer cannot read or insert decisions.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
do $customer_decision_rls$
begin
  if (select count(*) from public.seo_prewrite_decisions) <> 0 then
    raise exception 'customer unexpectedly read SEO prewriting decisions';
  end if;

  begin
    insert into public.seo_prewrite_decisions (
      project_id, project_snapshot, analyzer_version, intent, intent_confidence,
      intent_analysis_snapshot, content_type, content_type_fit,
      content_type_fit_rationale, evidence_readiness, evidence_snapshot,
      recommended_action, selected_action, rationale
    ) values (
      '50000000-0000-0000-0000-000000000001',
      '{"title":"Customer attempt","topic":"Unauthorized","locale":"en-US","content_type":"book"}',
      'intent-heuristics-v1', 'informational', 'high',
      '{"query":"unauthorized","normalizedQuery":"unauthorized","signals":[],"explanation":"test","limitations":[]}',
      'book', 'aligned', 'Customer test', 'adequate', '[]',
      'proceed', 'proceed', 'Customer should not be able to save this.'
    );
    raise exception 'customer unexpectedly inserted an SEO prewriting decision';
  exception when insufficient_privilege then
    null;
  end;
end;
$customer_decision_rls$;
reset role;

-- Editors can save decisions, but cannot set server-owned columns or mutate history.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
do $editor_decision_history$
declare
  v_project_id uuid := '50000000-0000-0000-0000-000000000001';
  v_source_id uuid := '50000000-0000-0000-0000-000000000002';
  v_decision_id uuid;
  v_actor uuid;
  v_decided_at timestamptz;
  v_override_id uuid;
begin
  insert into public.seo_research_projects (
    id, title, content_type, topic, primary_keyword
  ) values (
    v_project_id, 'Decision history test', 'book',
    'Ethiopian Orthodox study book', 'best Ethiopian Orthodox study book'
  );

  insert into public.seo_research_sources (
    id, project_id, url, normalized_url, title, publisher, verification_status
  ) values (
    v_source_id, v_project_id, 'https://example.org/decision-source',
    'https://example.org/decision-source', 'Decision source',
    'Example publisher', 'editor_verified'
  );

  if has_column_privilege('authenticated', 'public.seo_prewrite_decisions', 'decided_by', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_prewrite_decisions', 'decided_at', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_prewrite_decisions', 'id', 'INSERT') then
    raise exception 'client unexpectedly has INSERT privilege on server-owned decision columns';
  end if;

  insert into public.seo_prewrite_decisions (
    project_id, project_snapshot, analyzer_version, intent, intent_confidence,
    intent_analysis_snapshot, content_type, content_type_fit,
    content_type_fit_rationale, evidence_readiness, evidence_snapshot,
    recommended_action, selected_action, rationale
  ) values (
    v_project_id,
    '{"title":"Decision history test","topic":"Ethiopian Orthodox study book","primary_keyword":"best Ethiopian Orthodox study book","locale":"en-US","content_type":"book","target_content_ref":null}'::jsonb,
    'intent-heuristics-v1',
    'commercial-investigation', 'high',
    '{"query":"best Ethiopian Orthodox study book","normalizedQuery":"best ethiopian orthodox study book","signals":[{"intent":"commercial-investigation","phrase":"best","weight":2}],"explanation":"Deterministic heuristic hypothesis.","limitations":["Not a live SERP result.","No metrics are inferred."]}'::jsonb,
    'book', 'aligned', 'The content type matches the intent hypothesis.',
    'adequate',
    jsonb_build_array(jsonb_build_object(
      'source_id', v_source_id,
      'url', 'https://example.org/decision-source',
      'title', 'Decision source',
      'publisher', 'Example publisher',
      'published_at', null,
      'captured_at', '2026-12-31T11:00:00Z',
      'verification_status', 'editor_verified'
    )),
    'proceed', 'proceed', 'Editor reviewed the source and accepts the target.'
  )
  returning id, decided_by, decided_at into v_decision_id, v_actor, v_decided_at;

  if v_actor <> auth.uid() then
    raise exception 'decision actor was not assigned from auth.uid()';
  end if;
  if v_decided_at is null or v_decided_at > clock_timestamp()
    or v_decided_at < clock_timestamp() - interval '2 minutes' then
    raise exception 'decision timestamp was not assigned by the database';
  end if;
  if (select is_override from public.seo_prewrite_decisions where id = v_decision_id) then
    raise exception 'matching action was incorrectly marked as an override';
  end if;

  -- The database enforces recommendation logic and override rationale.
  begin
    insert into public.seo_prewrite_decisions (
      project_id, project_snapshot, analyzer_version, intent, intent_confidence,
      intent_analysis_snapshot, content_type, content_type_fit,
      content_type_fit_rationale, evidence_readiness, evidence_snapshot,
      recommended_action, selected_action, rationale
    ) values (
      v_project_id,
      '{"title":"Decision history test","topic":"Test","locale":"en-US","content_type":"book"}',
      'intent-heuristics-v1', 'unclear', 'none',
      '{"query":"test","normalizedQuery":"test","signals":[],"explanation":"test","limitations":[]}',
      'book', 'unclear', 'Intent unclear.', 'not_reviewed', '[]',
      'proceed', 'proceed', 'This recommendation is inconsistent.'
    );
    raise exception 'inconsistent recommendation was accepted';
  exception when check_violation then
    null;
  end;

  begin
    insert into public.seo_prewrite_decisions (
      project_id, project_snapshot, analyzer_version, intent, intent_confidence,
      intent_analysis_snapshot, content_type, content_type_fit,
      content_type_fit_rationale, evidence_readiness, evidence_snapshot,
      recommended_action, selected_action, rationale
    ) values (
      v_project_id,
      '{"title":"Decision history test","topic":"Test","locale":"en-US","content_type":"book"}',
      'intent-heuristics-v1', 'commercial-investigation', 'high',
      '{"query":"test","normalizedQuery":"test","signals":[],"explanation":"test","limitations":[]}',
      'book', 'aligned', 'Aligned.', 'adequate', '[]',
      'proceed', 'stop', 'An override without a reason must fail.'
    );
    raise exception 'override without a reason was accepted';
  exception when check_violation then
    null;
  end;

  insert into public.seo_prewrite_decisions (
    project_id, project_snapshot, analyzer_version, intent, intent_confidence,
    intent_analysis_snapshot, content_type, content_type_fit,
    content_type_fit_rationale, evidence_readiness, evidence_snapshot,
    recommended_action, selected_action, rationale, override_reason
  ) values (
    v_project_id,
    '{"title":"Decision history test","topic":"Ethiopian Orthodox study book","locale":"en-US","content_type":"book"}',
    'intent-heuristics-v1', 'commercial-investigation', 'high',
    '{"query":"best Ethiopian Orthodox study book","normalizedQuery":"best ethiopian orthodox study book","signals":[],"explanation":"Heuristic hypothesis.","limitations":[]}',
    'book', 'aligned', 'The content type is aligned.', 'adequate', '[]',
    'proceed', 'stop', 'Editor chooses to stop this project.',
    'The target is outside current editorial priorities.'
  )
  returning id into v_override_id;

  if not (select is_override from public.seo_prewrite_decisions where id = v_override_id) then
    raise exception 'valid editor override was not recorded';
  end if;

  if has_table_privilege('authenticated', 'public.seo_prewrite_decisions', 'UPDATE')
    or has_table_privilege('authenticated', 'public.seo_prewrite_decisions', 'DELETE') then
    raise exception 'authenticated role unexpectedly has mutation privileges';
  end if;

  begin
    update public.seo_prewrite_decisions set rationale = 'tampered'
    where id = v_decision_id;
    raise exception 'editor unexpectedly updated immutable decision history';
  exception when insufficient_privilege then
    null;
  end;

  begin
    delete from public.seo_prewrite_decisions where id = v_decision_id;
    raise exception 'editor unexpectedly deleted immutable decision history';
  exception when insufficient_privilege then
    null;
  end;

  -- Project and source deletion must not erase decision or evidence snapshots.
  delete from public.seo_research_projects where id = v_project_id;

  if exists (select 1 from public.seo_research_projects where id = v_project_id)
    or exists (select 1 from public.seo_research_sources where id = v_source_id) then
    raise exception 'project/source cleanup did not occur as expected';
  end if;

  if (select count(*) from public.seo_prewrite_decisions where project_id = v_project_id) <> 2 then
    raise exception 'project deletion removed decision history';
  end if;

  if not exists (
    select 1 from public.seo_prewrite_decisions d
    where d.id = v_decision_id
      and d.evidence_snapshot @> jsonb_build_array(jsonb_build_object(
        'source_id', v_source_id,
        'url', 'https://example.org/decision-source',
        'verification_status', 'editor_verified'
      ))
  ) then
    raise exception 'source evidence snapshot was not preserved';
  end if;
end;
$editor_decision_history$;
reset role;

-- Admins can also insert and read the same editorial decision history.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', false);
do $admin_decision_history$
declare
  v_id uuid;
begin
  insert into public.seo_prewrite_decisions (
    project_id, project_snapshot, analyzer_version, intent, intent_confidence,
    intent_analysis_snapshot, content_type, content_type_fit,
    content_type_fit_rationale, evidence_readiness, evidence_snapshot,
    recommended_action, selected_action, rationale
  ) values (
    '50000000-0000-0000-0000-000000000001',
    '{"title":"Deleted project snapshot","topic":"Historical topic","locale":"en-US","content_type":"book"}',
    'intent-heuristics-v1', 'informational', 'high',
    '{"query":"historical topic","normalizedQuery":"historical topic","signals":[],"explanation":"Admin test.","limitations":[]}',
    'book', 'aligned', 'Fit reviewed.', 'adequate', '[]',
    'proceed', 'proceed', 'Admin decision history access test.'
  )
  returning id into v_id;

  if not exists (select 1 from public.seo_prewrite_decisions where id = v_id) then
    raise exception 'admin could not read the created decision';
  end if;
end;
$admin_decision_history$;
reset role;

-- Actor provenance must survive deletion of the matching profile.
insert into public.profiles (id, role) values
  ('00000000-0000-0000-0000-000000000004', 'editor');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000004', false);
insert into public.seo_prewrite_decisions (
  project_id, project_snapshot, analyzer_version, intent, intent_confidence,
  intent_analysis_snapshot, content_type, content_type_fit,
  content_type_fit_rationale, evidence_readiness, evidence_snapshot,
  recommended_action, selected_action, rationale
) values (
  '50000000-0000-0000-0000-000000000010',
  '{"title":"Actor deletion test","topic":"Audit actor snapshot","locale":"en-US","content_type":"blog_article"}',
  'intent-heuristics-v1', 'informational', 'high',
  '{"query":"audit actor snapshot","normalizedQuery":"audit actor snapshot","signals":[],"explanation":"Actor test.","limitations":[]}',
  'blog_article', 'aligned', 'Fit reviewed.', 'adequate', '[]',
  'proceed', 'proceed', 'Actor UUID must remain after profile deletion.'
);
reset role;

delete from public.profiles
where id = '00000000-0000-0000-0000-000000000004';

do $actor_snapshot$
begin
  if not exists (
    select 1 from public.seo_prewrite_decisions
    where project_id = '50000000-0000-0000-0000-000000000010'
      and decided_by = '00000000-0000-0000-0000-000000000004'
  ) then
    raise exception 'decision actor snapshot did not survive profile deletion';
  end if;
end;
$actor_snapshot$;

\echo 'SEO pre-writing decision RLS, provenance and append-only tests passed.'
