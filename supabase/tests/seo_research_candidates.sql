-- RLS, provenance, validation and lifecycle tests for SEO research candidates.
\set ON_ERROR_STOP on

\i supabase/sql/seo_research_candidates.sql

do $candidate_privileges$
begin
  if has_table_privilege('anon', 'public.seo_research_candidates', 'SELECT')
    or has_table_privilege('anon', 'public.seo_research_candidates', 'INSERT')
    or has_table_privilege('anon', 'public.seo_research_candidates', 'UPDATE')
    or has_table_privilege('anon', 'public.seo_research_candidates', 'DELETE')
    or has_table_privilege('service_role', 'public.seo_research_candidates', 'SELECT')
    or has_table_privilege('authenticated', 'public.seo_research_candidates', 'TRUNCATE') then
    raise exception 'candidate table grants exceed the explicit access contract';
  end if;

  if not has_table_privilege('authenticated', 'public.seo_research_candidates', 'SELECT')
    or not has_column_privilege('authenticated', 'public.seo_research_candidates', 'project_id', 'INSERT')
    or not has_column_privilege('authenticated', 'public.seo_research_candidates', 'candidate_text', 'INSERT')
    or not has_column_privilege('authenticated', 'public.seo_research_candidates', 'candidate_text', 'UPDATE') then
    raise exception 'authenticated editorial table/column grants are incomplete';
  end if;

  if has_column_privilege('authenticated', 'public.seo_research_candidates', 'id', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_research_candidates', 'normalized_text', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_research_candidates', 'created_by', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_research_candidates', 'updated_by', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_research_candidates', 'created_at', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_research_candidates', 'updated_at', 'INSERT')
    or has_column_privilege('authenticated', 'public.seo_research_candidates', 'project_id', 'UPDATE')
    or has_column_privilege('authenticated', 'public.seo_research_candidates', 'candidate_type', 'UPDATE')
    or has_column_privilege('authenticated', 'public.seo_research_candidates', 'source_type', 'UPDATE') then
    raise exception 'client can mutate database-owned or immutable candidate identity fields';
  end if;

  if not (select relrowsecurity from pg_class where oid='public.seo_research_candidates'::regclass) then
    raise exception 'candidate table does not have RLS enabled';
  end if;
end;
$candidate_privileges$;

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
do $candidate_customer$
begin
  if (select count(*) from public.seo_research_candidates) <> 0 then
    raise exception 'customer unexpectedly read research candidates';
  end if;

  begin
    insert into public.seo_research_candidates (
      project_id, candidate_type, candidate_text, source_type, verification_status
    ) values (
      '30000000-0000-0000-0000-000000000001',
      'related_term', 'Customer attempt', 'editor_entered', 'unverified'
    );
    raise exception 'customer unexpectedly inserted a research candidate';
  exception when insufficient_privilege then
    null;
  end;
end;
$candidate_customer$;
rollback;

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
do $candidate_editor$
declare
  v_project uuid;
  v_term uuid;
  v_question uuid;
  v_created_by uuid;
  v_updated_by uuid;
  v_created_at timestamptz;
  v_updated_at timestamptz;
begin
  insert into public.seo_research_projects (
    title, content_type, topic, primary_keyword, locale
  ) values (
    'Related terms and questions acceptance',
    'blog_article',
    'Ethiopian Orthodox books',
    'Ethiopian Orthodox books',
    'en-US'
  ) returning id into v_project;

  insert into public.seo_research_candidates (
    project_id, candidate_type, candidate_text, source_type,
    evidence_url, evidence_title, evidence_publisher, evidence_captured_at,
    verification_status, editorial_note
  ) values (
    v_project,
    'related_term',
    '  Ethiopian Orthodox Books!  ',
    'editor_entered',
    'https://example.org/orthodox-books',
    'Reference catalogue',
    'Example publisher',
    '2026-12-31T10:00:00Z',
    'unverified',
    'Editor-supplied term supported by the saved source reference.'
  ) returning id, created_by, updated_by, created_at, updated_at
    into v_term, v_created_by, v_updated_by, v_created_at, v_updated_at;

  if v_created_by <> auth.uid() or v_updated_by <> auth.uid()
    or v_created_at is null or v_updated_at is null then
    raise exception 'database did not assign candidate actor/timestamps';
  end if;

  if not exists (
    select 1 from public.seo_research_candidates
    where id = v_term
      and normalized_text = 'ethiopian orthodox books'
      and evidence_url = 'https://example.org/orthodox-books'
      and evidence_title = 'Reference catalogue'
  ) then
    raise exception 'candidate normalization or evidence snapshot failed';
  end if;

  insert into public.seo_research_candidates (
    project_id, candidate_type, candidate_text, source_type, verification_status
  ) values (
    v_project,
    'question',
    'What is the meaning of Timkat?',
    'editor_entered',
    'unverified'
  ) returning id into v_question;

  begin
    insert into public.seo_research_candidates (
      project_id, candidate_type, candidate_text, source_type, verification_status
    ) values (
      v_project, 'related_term', 'ETHIOPIAN ORTHODOX BOOKS', 'editor_entered', 'unverified'
    );
    raise exception 'normalized duplicate candidate was accepted';
  exception when unique_violation then
    null;
  end;

  begin
    insert into public.seo_research_candidates (
      project_id, candidate_type, candidate_text, source_type,
      provider_name, verification_status
    ) values (
      v_project, 'related_term', 'Provider candidate without provider',
      'provider_result', null, 'unverified'
    );
    raise exception 'provider candidate without provenance was accepted';
  exception when check_violation then
    null;
  end;

  begin
    insert into public.seo_research_candidates (
      project_id, candidate_type, candidate_text, source_type,
      evidence_url, verification_status
    ) values (
      v_project, 'related_term', 'Unsafe evidence URL',
      'editor_entered', 'javascript:alert(1)', 'unverified'
    );
    raise exception 'unsafe evidence URL was accepted';
  exception when check_violation then
    null;
  end;

  begin
    insert into public.seo_research_candidates (
      project_id, candidate_type, candidate_text, source_type, verification_status
    ) values (
      v_project, 'unsupported_type', 'Invalid type', 'editor_entered', 'unverified'
    );
    raise exception 'unsupported candidate type was accepted';
  exception when check_violation then
    null;
  end;

  select created_at into v_created_at
  from public.seo_research_candidates where id = v_term;

  update public.seo_research_candidates
  set candidate_text = 'Ethiopian Orthodox study books'
  where id = v_term;

  if not exists (
    select 1 from public.seo_research_candidates
    where id = v_term
      and created_by = auth.uid()
      and updated_by = auth.uid()
      and normalized_text = 'ethiopian orthodox study books'
      and created_at = v_created_at
      and updated_at >= v_created_at
  ) then
    raise exception 'candidate update audit or normalization failed';
  end if;

  if not exists (
    select 1 from public.seo_research_candidates
    where id = v_question and candidate_type = 'question'
  ) then
    raise exception 'question-style candidate was not saved';
  end if;

  delete from public.seo_research_projects where id = v_project;
  if exists (select 1 from public.seo_research_candidates where project_id = v_project) then
    raise exception 'candidate rows did not cascade with project deletion';
  end if;
end;
$candidate_editor$;
rollback;

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);
do $candidate_admin$
declare
  v_project uuid;
  v_candidate uuid;
begin
  insert into public.seo_research_projects (
    title, content_type, topic, locale
  ) values (
    'Admin candidate update acceptance', 'book', 'Study book', 'en-US'
  ) returning id into v_project;

  insert into public.seo_research_candidates (
    project_id, candidate_type, candidate_text, source_type, verification_status
  ) values (
    v_project, 'related_term', 'Editor-owned candidate', 'editor_entered', 'unverified'
  ) returning id into v_candidate;

  update public.seo_research_candidates
  set candidate_text = 'Admin-updated candidate'
  where id = v_candidate;

  if not exists (
    select 1 from public.seo_research_candidates
    where id = v_candidate
      and created_by = '00000000-0000-0000-0000-000000000002'
      and updated_by = auth.uid()
      and candidate_text = 'Admin-updated candidate'
  ) then
    raise exception 'admin could not update another editor candidate while preserving creator';
  end if;

  delete from public.seo_research_projects where id = v_project;
end;
$candidate_admin$;
rollback;

\echo 'SEO research candidate RLS, provenance, validation and lifecycle tests passed.'
