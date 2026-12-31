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

-- Seed records as an editor so customer UPDATE/DELETE denial is tested
-- against real rows rather than relying only on empty-table behavior.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
insert into public.seo_research_projects (
  id, title, content_type, topic
) values (
  '20000000-0000-0000-0000-000000000001',
  'Customer isolation target', 'blog_article', 'RLS test fixture'
);
insert into public.seo_research_sources (
  id, project_id, url, normalized_url
) values (
  '20000000-0000-0000-0000-000000000002',
  '20000000-0000-0000-0000-000000000001',
  'https://example.org/rls-customer', 'https://example.org/rls-customer'
);
insert into public.seo_content_briefs (
  id, project_id
) values (
  '20000000-0000-0000-0000-000000000003',
  '20000000-0000-0000-0000-000000000001'
);
reset role;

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

  -- UPDATE/DELETE may return zero rows under RLS without raising an error.
  update public.seo_research_projects
  set title = 'Customer changed', created_by = auth.uid()
  where id = '20000000-0000-0000-0000-000000000001';
  if found then
    raise exception 'customer unexpectedly updated an SEO research project';
  end if;

  delete from public.seo_research_projects
  where id = '20000000-0000-0000-0000-000000000001';
  if found then
    raise exception 'customer unexpectedly deleted an SEO research project';
  end if;

  update public.seo_research_sources
  set title = 'Customer changed'
  where id = '20000000-0000-0000-0000-000000000002';
  if found then
    raise exception 'customer unexpectedly updated an SEO research source';
  end if;

  delete from public.seo_research_sources
  where id = '20000000-0000-0000-0000-000000000002';
  if found then
    raise exception 'customer unexpectedly deleted an SEO research source';
  end if;

  update public.seo_content_briefs
  set search_intent = 'Customer changed'
  where id = '20000000-0000-0000-0000-000000000003';
  if found then
    raise exception 'customer unexpectedly updated an SEO content brief';
  end if;

  delete from public.seo_content_briefs
  where id = '20000000-0000-0000-0000-000000000003';
  if found then
    raise exception 'customer unexpectedly deleted an SEO content brief';
  end if;
end;
$customer_rls$;
reset role;

-- Editors can create projects, sources, and briefs across content types.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
do $$
declare
  v_project_id uuid;
  v_created_by uuid;
  v_created_at timestamptz;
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

  -- Enforce credential-free URLs at the database boundary as well as in the UI.
  begin
    insert into public.seo_research_sources (
      project_id, url, normalized_url
    ) values (
      v_project_id, 'https://user:secret@example.org/private',
      'https://user:secret@example.org/private'
    );
    raise exception 'database accepted a source URL containing embedded credentials';
  exception when check_violation then
    null;
  end;

  insert into public.seo_content_briefs (
    project_id, search_intent, intent_confidence, recommended_format, outline
  ) values (
    v_project_id, 'Informational and product comparison intent.',
    'medium', 'Product page', '[{"heading":"Overview","level":2}]'::jsonb
  );

  -- Creation provenance is immutable; update provenance is assigned by the DB.
  select created_by, created_at into v_created_by, v_created_at
  from public.seo_research_projects where id = v_project_id;

  update public.seo_research_projects
  set created_by = '00000000-0000-0000-0000-000000000003',
      created_at = '2000-01-01T00:00:00Z',
      updated_by = '00000000-0000-0000-0000-000000000003',
      updated_at = '2000-01-01T00:00:00Z'
  where id = v_project_id;

  if not exists (
    select 1 from public.seo_research_projects
    where id = v_project_id
      and created_by = v_created_by
      and created_at = v_created_at
      and updated_by = auth.uid()
      and updated_at = now()
  ) then
    raise exception 'project audit fields were not protected by database trigger';
  end if;

  if not exists (
    select 1 from public.seo_research_sources
    where project_id = v_project_id and created_by = auth.uid()
  ) then
    raise exception 'source creator should be assigned by database trigger';
  end if;

  if not exists (
    select 1 from public.seo_content_briefs
    where project_id = v_project_id and created_by = auth.uid()
      and updated_by = auth.uid()
  ) then
    raise exception 'brief creator/updater should be assigned by database trigger';
  end if;

  if not exists (
    select 1 from public.seo_research_projects where id = v_project_id
  ) then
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

\i supabase/tests/seo_prewrite_decision_history.sql


-- Deleting a profile must not be blocked by audit-field immutability, and
-- historical actor UUIDs must remain available after the profile is removed.
insert into public.profiles (id, role) values
  ('00000000-0000-0000-0000-000000000004', 'editor');

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000004', false);
do $profile_delete_audit$
declare
  v_project_id uuid;
begin
  insert into public.seo_research_projects (title, content_type, topic)
  values ('Profile deletion audit check', 'blog_article', 'Audit provenance')
  returning id into v_project_id;

  insert into public.seo_research_sources (project_id, url, normalized_url)
  values (v_project_id, 'https://example.org/profile-audit',
    'https://example.org/profile-audit');

  insert into public.seo_content_briefs (project_id, search_intent)
  values (v_project_id, 'Preserve historical editor attribution.');
end;
$profile_delete_audit$;
reset role;

delete from public.profiles
where id = '00000000-0000-0000-0000-000000000004';

do $profile_delete_audit_check$
begin
  if not exists (
    select 1 from public.seo_research_projects
    where title = 'Profile deletion audit check'
      and created_by = '00000000-0000-0000-0000-000000000004'
      and updated_by = '00000000-0000-0000-0000-000000000004'
  ) then
    raise exception 'project audit provenance was not preserved after profile deletion';
  end if;

  if not exists (
    select 1 from public.seo_research_sources
    where url = 'https://example.org/profile-audit'
      and created_by = '00000000-0000-0000-0000-000000000004'
  ) then
    raise exception 'source audit provenance was not preserved after profile deletion';
  end if;

  if not exists (
    select 1 from public.seo_content_briefs b
    join public.seo_research_projects p on p.id = b.project_id
    where p.title = 'Profile deletion audit check'
      and b.created_by = '00000000-0000-0000-0000-000000000004'
      and b.updated_by = '00000000-0000-0000-0000-000000000004'
  ) then
    raise exception 'brief audit provenance was not preserved after profile deletion';
  end if;
end;
$profile_delete_audit_check$;


\i supabase/tests/seo_research_candidates.sql
