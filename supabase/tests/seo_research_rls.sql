-- Isolated RLS coverage for the unified SEO research workspace.
-- Included from blog_cms_rls.sql after the shared auth/profile fixtures exist.
\set ON_ERROR_STOP on

\i supabase/sql/seo_research_assistant_foundation.sql

-- Anonymous users must not even have table privileges.
do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'seo_research_projects', 'seo_research_sources', 'seo_content_briefs'
  ] loop
    if has_table_privilege('anon', 'public.' || table_name, 'SELECT')
      or has_table_privilege('anon', 'public.' || table_name, 'INSERT')
      or has_table_privilege('anon', 'public.' || table_name, 'UPDATE')
      or has_table_privilege('anon', 'public.' || table_name, 'DELETE') then
      raise exception 'anon unexpectedly has privileges on %', table_name;
    end if;
  end loop;
end;
$$;

-- A customer has authenticated table grants but no matching RLS policy.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
do $customer_rls$
begin
  if (select count(*) from public.seo_research_projects) <> 0
    or (select count(*) from public.seo_research_sources) <> 0
    or (select count(*) from public.seo_content_briefs) <> 0 then
    raise exception 'customer unexpectedly read SEO research records';
  end if;

  begin
    insert into public.seo_research_projects (title, content_type, topic)
    values ('Customer attempt', 'blog_article', 'unauthorized');
    raise exception 'customer unexpectedly created an SEO research project';
  exception when insufficient_privilege then
    null;
  end;

  begin
    insert into public.seo_research_sources (project_id, url, normalized_url)
    values ('00000000-0000-0000-0000-000000000099',
      'https://example.org/customer', 'https://example.org/customer');
    raise exception 'customer unexpectedly created an SEO research source';
  exception when insufficient_privilege then
    null;
  end;

  begin
    insert into public.seo_content_briefs (project_id)
    values ('00000000-0000-0000-0000-000000000099');
    raise exception 'customer unexpectedly created an SEO content brief';
  exception when insufficient_privilege then
    null;
  end;
end;
$customer_rls$;
reset role;

-- Editors can create projects, sources, and briefs across content types.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
do $$
declare
  v_project_id uuid;
begin
  insert into public.seo_research_projects (
    title, content_type, topic, primary_keyword, target_content_ref
  ) values (
    'Merchandise research', 'merchandise', 'Orthodox cross pendant',
    'Orthodox cross pendant', 'sample-merch-slug'
  ) returning id into v_project_id;

  insert into public.seo_research_sources (
    project_id, url, normalized_url, title, publisher, evidence_excerpt
  ) values (
    v_project_id, 'https://example.org/reference', 'https://example.org/reference',
    'Reference source', 'Example publisher', 'Editor-entered evidence excerpt.'
  );

  insert into public.seo_content_briefs (
    project_id, search_intent, intent_confidence, recommended_format, outline
  ) values (
    v_project_id, 'Informational and product comparison intent.',
    'medium', 'Product page', '[{"heading":"Overview","level":2}]'::jsonb
  );

  if (select count(*) from public.seo_research_projects) <> 1 then
    raise exception 'editor could not read the created project';
  end if;
  if (select count(*) from public.seo_research_sources where project_id = v_project_id) <> 1 then
    raise exception 'editor could not read the created source';
  end if;
  if (select count(*) from public.seo_content_briefs where project_id = v_project_id) <> 1 then
    raise exception 'editor could not read the created brief';
  end if;
end;
$$;
reset role;

-- Admins share the editorial workspace permissions and can read/update records.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', false);
do $$
declare
  project_row public.seo_research_projects%rowtype;
begin
  select * into project_row
  from public.seo_research_projects
  where title = 'Merchandise research';

  if project_row.id is null then
    raise exception 'admin could not read the editor-created project';
  end if;

  update public.seo_research_projects
  set status = 'researching', updated_by = auth.uid(), updated_at = now()
  where id = project_row.id;

  if not exists (
    select 1 from public.seo_research_projects
    where id = project_row.id and status = 'researching'
  ) then
    raise exception 'admin could not update an SEO research project';
  end if;
end;
$$;
reset role;

-- Editors can update/delete a source and delete a project with dependent records.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
do $$
declare
  v_project_id uuid;
  v_source_id uuid;
begin
  select id into v_project_id
  from public.seo_research_projects
  where title = 'Merchandise research';

  if v_project_id is null then
    raise exception 'editor lifecycle test could not find its project';
  end if;

  select id into v_source_id
  from public.seo_research_sources
  where project_id = v_project_id;

  update public.seo_research_sources
  set title = 'Updated reference source', updated_at = now()
  where id = v_source_id;

  if not exists (
    select 1 from public.seo_research_sources
    where id = v_source_id and title = 'Updated reference source'
  ) then
    raise exception 'editor could not update a source';
  end if;

  delete from public.seo_research_sources where id = v_source_id;

  if exists (
    select 1 from public.seo_research_sources where id = v_source_id
  ) then
    raise exception 'editor could not delete a source';
  end if;

  insert into public.seo_research_sources (
    project_id, url, normalized_url, title
  ) values (
    v_project_id, 'https://example.org/cascade-check',
    'https://example.org/cascade-check', 'Cascade check source'
  );

  delete from public.seo_research_projects where id = v_project_id;

  if exists (
    select 1 from public.seo_research_projects where id = v_project_id
  ) then
    raise exception 'editor could not delete a project';
  end if;
  if exists (
    select 1 from public.seo_research_sources where project_id = v_project_id
  ) then
    raise exception 'project deletion did not cascade to sources';
  end if;
  if exists (
    select 1 from public.seo_content_briefs where project_id = v_project_id
  ) then
    raise exception 'project deletion did not cascade to its content brief';
  end if;
end;
$$;
reset role;

\echo 'SEO research workspace RLS and lifecycle tests passed.'
