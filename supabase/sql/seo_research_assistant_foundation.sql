-- HaGeez unified SEO research workspace foundation.
-- This SQL is exercised by the isolated PostgreSQL CI suite.
-- Do not apply to production until converted/reviewed as a Supabase migration.

begin;

create table public.seo_research_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 180),
  content_type text not null check (content_type in (
    'blog_article',
    'merchandise',
    'book',
    'ebook',
    'digital_download',
    'collection_category'
  )),
  topic text not null check (char_length(btrim(topic)) between 1 and 500),
  primary_keyword text check (primary_keyword is null or char_length(primary_keyword) <= 200),
  locale text not null default 'en-US' check (char_length(locale) between 2 and 35),
  language text not null default 'English' check (char_length(language) between 2 and 80),
  device text not null default 'all' check (device in ('all', 'desktop', 'mobile')),
  audience text check (audience is null or char_length(audience) <= 2000),
  target_content_ref text check (
    target_content_ref is null or char_length(btrim(target_content_ref)) between 1 and 512
  ),
  editorial_context text check (editorial_context is null or char_length(editorial_context) <= 10000),
  status text not null default 'draft' check (status in (
    'draft', 'researching', 'brief_ready', 'archived'
  )),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  updated_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index seo_research_projects_status_updated_idx
  on public.seo_research_projects(status, updated_at desc);
create index seo_research_projects_content_type_idx
  on public.seo_research_projects(content_type, created_at desc);
create index seo_research_projects_created_by_idx
  on public.seo_research_projects(created_by);

create table public.seo_research_sources (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.seo_research_projects(id) on delete cascade,
  url text not null check (
    char_length(url) between 9 and 2048
    and url ~* '^https?://[^[:space:]]+
  ),
  normalized_url text not null check (
    char_length(normalized_url) between 9 and 2048
    and normalized_url ~* '^https?://[^[:space:]]+
  ),
  title text check (title is null or char_length(title) <= 500),
  publisher text check (publisher is null or char_length(publisher) <= 250),
  published_at date,
  captured_at timestamptz not null default now(),
  evidence_excerpt text check (evidence_excerpt is null or char_length(evidence_excerpt) <= 5000),
  notes text check (notes is null or char_length(notes) <= 5000),
  verification_status text not null default 'unverified' check (
    verification_status in ('unverified', 'editor_verified', 'needs_review')
  ),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint seo_research_sources_project_url_unique unique (project_id, normalized_url)
);

create index seo_research_sources_project_captured_idx
  on public.seo_research_sources(project_id, captured_at desc);

create table public.seo_content_briefs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.seo_research_projects(id) on delete cascade,
  search_intent text check (search_intent is null or char_length(search_intent) <= 3000),
  intent_confidence text not null default 'not_assessed' check (
    intent_confidence in ('not_assessed', 'low', 'medium', 'high')
  ),
  recommended_format text check (recommended_format is null or char_length(recommended_format) <= 200),
  unique_angle text check (unique_angle is null or char_length(unique_angle) <= 5000),
  outline jsonb not null default '[]'::jsonb check (jsonb_typeof(outline) = 'array'),
  metadata_recommendations jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata_recommendations) = 'object'),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved')),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  updated_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index seo_content_briefs_status_updated_idx
  on public.seo_content_briefs(status, updated_at desc);

alter table public.seo_research_projects enable row level security;
alter table public.seo_research_sources enable row level security;
alter table public.seo_content_briefs enable row level security;

-- Keep creator and timestamp provenance under database control. Editors may
-- update content fields, but cannot rewrite who created a record or when.
create or replace function public.seo_research_set_audit_fields()
returns trigger
language plpgsql
set search_path = ''
as $seo_research_audit$
begin
  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := now();
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;

  new.updated_at := now();

  if tg_table_name in ('seo_research_projects', 'seo_content_briefs') then
    new.updated_by := (select auth.uid());
  end if;

  return new;
end;
$seo_research_audit$;

revoke all on function public.seo_research_set_audit_fields()
  from public, anon, authenticated;

create trigger seo_research_projects_audit_fields
  before insert or update on public.seo_research_projects
  for each row execute function public.seo_research_set_audit_fields();

create trigger seo_research_sources_audit_fields
  before insert or update on public.seo_research_sources
  for each row execute function public.seo_research_set_audit_fields();

create trigger seo_content_briefs_audit_fields
  before insert or update on public.seo_content_briefs
  for each row execute function public.seo_research_set_audit_fields();

revoke all on table public.seo_research_projects,
  public.seo_research_sources,
  public.seo_content_briefs
  from public, anon, authenticated;

grant select, insert, update, delete on table public.seo_research_projects,
  public.seo_research_sources,
  public.seo_content_briefs
  to authenticated;

create policy "Editorial users read SEO research projects"
  on public.seo_research_projects for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO research projects"
  on public.seo_research_projects for insert to authenticated
  with check (public.is_blog_editor() and created_by = (select auth.uid()));

create policy "Editorial users update SEO research projects"
  on public.seo_research_projects for update to authenticated
  using (public.is_blog_editor())
  with check (public.is_blog_editor());

create policy "Editorial users delete SEO research projects"
  on public.seo_research_projects for delete to authenticated
  using (public.is_blog_editor());

create policy "Editorial users read SEO research sources"
  on public.seo_research_sources for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO research sources"
  on public.seo_research_sources for insert to authenticated
  with check (public.is_blog_editor() and created_by = (select auth.uid()));

create policy "Editorial users update SEO research sources"
  on public.seo_research_sources for update to authenticated
  using (public.is_blog_editor())
  with check (public.is_blog_editor());

create policy "Editorial users delete SEO research sources"
  on public.seo_research_sources for delete to authenticated
  using (public.is_blog_editor());

create policy "Editorial users read SEO content briefs"
  on public.seo_content_briefs for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO content briefs"
  on public.seo_content_briefs for insert to authenticated
  with check (public.is_blog_editor() and created_by = (select auth.uid()));

create policy "Editorial users update SEO content briefs"
  on public.seo_content_briefs for update to authenticated
  using (public.is_blog_editor())
  with check (public.is_blog_editor());

create policy "Editorial users delete SEO content briefs"
  on public.seo_content_briefs for delete to authenticated
  using (public.is_blog_editor());

commit;

    and url !~* '^https?://[^/]*@'
  ),
  normalized_url text not null check (
    char_length(normalized_url) between 9 and 2048
    and normalized_url ~* '^https?://[^[:space:]]+$'
  ),
  title text check (title is null or char_length(title) <= 500),
  publisher text check (publisher is null or char_length(publisher) <= 250),
  published_at date,
  captured_at timestamptz not null default now(),
  evidence_excerpt text check (evidence_excerpt is null or char_length(evidence_excerpt) <= 5000),
  notes text check (notes is null or char_length(notes) <= 5000),
  verification_status text not null default 'unverified' check (
    verification_status in ('unverified', 'editor_verified', 'needs_review')
  ),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint seo_research_sources_project_url_unique unique (project_id, normalized_url)
);

create index seo_research_sources_project_captured_idx
  on public.seo_research_sources(project_id, captured_at desc);

create table public.seo_content_briefs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.seo_research_projects(id) on delete cascade,
  search_intent text check (search_intent is null or char_length(search_intent) <= 3000),
  intent_confidence text not null default 'not_assessed' check (
    intent_confidence in ('not_assessed', 'low', 'medium', 'high')
  ),
  recommended_format text check (recommended_format is null or char_length(recommended_format) <= 200),
  unique_angle text check (unique_angle is null or char_length(unique_angle) <= 5000),
  outline jsonb not null default '[]'::jsonb check (jsonb_typeof(outline) = 'array'),
  metadata_recommendations jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata_recommendations) = 'object'),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved')),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  updated_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index seo_content_briefs_status_updated_idx
  on public.seo_content_briefs(status, updated_at desc);

alter table public.seo_research_projects enable row level security;
alter table public.seo_research_sources enable row level security;
alter table public.seo_content_briefs enable row level security;

-- Keep creator and timestamp provenance under database control. Editors may
-- update content fields, but cannot rewrite who created a record or when.
create or replace function public.seo_research_set_audit_fields()
returns trigger
language plpgsql
set search_path = ''
as $seo_research_audit$
begin
  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := now();
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;

  new.updated_at := now();

  if tg_table_name in ('seo_research_projects', 'seo_content_briefs') then
    new.updated_by := (select auth.uid());
  end if;

  return new;
end;
$seo_research_audit$;

revoke all on function public.seo_research_set_audit_fields()
  from public, anon, authenticated;

create trigger seo_research_projects_audit_fields
  before insert or update on public.seo_research_projects
  for each row execute function public.seo_research_set_audit_fields();

create trigger seo_research_sources_audit_fields
  before insert or update on public.seo_research_sources
  for each row execute function public.seo_research_set_audit_fields();

create trigger seo_content_briefs_audit_fields
  before insert or update on public.seo_content_briefs
  for each row execute function public.seo_research_set_audit_fields();

revoke all on table public.seo_research_projects,
  public.seo_research_sources,
  public.seo_content_briefs
  from public, anon, authenticated;

grant select, insert, update, delete on table public.seo_research_projects,
  public.seo_research_sources,
  public.seo_content_briefs
  to authenticated;

create policy "Editorial users read SEO research projects"
  on public.seo_research_projects for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO research projects"
  on public.seo_research_projects for insert to authenticated
  with check (public.is_blog_editor() and created_by = (select auth.uid()));

create policy "Editorial users update SEO research projects"
  on public.seo_research_projects for update to authenticated
  using (public.is_blog_editor())
  with check (public.is_blog_editor());

create policy "Editorial users delete SEO research projects"
  on public.seo_research_projects for delete to authenticated
  using (public.is_blog_editor());

create policy "Editorial users read SEO research sources"
  on public.seo_research_sources for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO research sources"
  on public.seo_research_sources for insert to authenticated
  with check (public.is_blog_editor() and created_by = (select auth.uid()));

create policy "Editorial users update SEO research sources"
  on public.seo_research_sources for update to authenticated
  using (public.is_blog_editor())
  with check (public.is_blog_editor());

create policy "Editorial users delete SEO research sources"
  on public.seo_research_sources for delete to authenticated
  using (public.is_blog_editor());

create policy "Editorial users read SEO content briefs"
  on public.seo_content_briefs for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO content briefs"
  on public.seo_content_briefs for insert to authenticated
  with check (public.is_blog_editor() and created_by = (select auth.uid()));

create policy "Editorial users update SEO content briefs"
  on public.seo_content_briefs for update to authenticated
  using (public.is_blog_editor())
  with check (public.is_blog_editor());

create policy "Editorial users delete SEO content briefs"
  on public.seo_content_briefs for delete to authenticated
  using (public.is_blog_editor());

commit;

    and normalized_url !~* '^https?://[^/]*@'
  ),
  title text check (title is null or char_length(title) <= 500),
  publisher text check (publisher is null or char_length(publisher) <= 250),
  published_at date,
  captured_at timestamptz not null default now(),
  evidence_excerpt text check (evidence_excerpt is null or char_length(evidence_excerpt) <= 5000),
  notes text check (notes is null or char_length(notes) <= 5000),
  verification_status text not null default 'unverified' check (
    verification_status in ('unverified', 'editor_verified', 'needs_review')
  ),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint seo_research_sources_project_url_unique unique (project_id, normalized_url)
);

create index seo_research_sources_project_captured_idx
  on public.seo_research_sources(project_id, captured_at desc);

create table public.seo_content_briefs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.seo_research_projects(id) on delete cascade,
  search_intent text check (search_intent is null or char_length(search_intent) <= 3000),
  intent_confidence text not null default 'not_assessed' check (
    intent_confidence in ('not_assessed', 'low', 'medium', 'high')
  ),
  recommended_format text check (recommended_format is null or char_length(recommended_format) <= 200),
  unique_angle text check (unique_angle is null or char_length(unique_angle) <= 5000),
  outline jsonb not null default '[]'::jsonb check (jsonb_typeof(outline) = 'array'),
  metadata_recommendations jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata_recommendations) = 'object'),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved')),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  updated_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index seo_content_briefs_status_updated_idx
  on public.seo_content_briefs(status, updated_at desc);

alter table public.seo_research_projects enable row level security;
alter table public.seo_research_sources enable row level security;
alter table public.seo_content_briefs enable row level security;

-- Keep creator and timestamp provenance under database control. Editors may
-- update content fields, but cannot rewrite who created a record or when.
create or replace function public.seo_research_set_audit_fields()
returns trigger
language plpgsql
set search_path = ''
as $seo_research_audit$
begin
  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := now();
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;

  new.updated_at := now();

  if tg_table_name in ('seo_research_projects', 'seo_content_briefs') then
    new.updated_by := (select auth.uid());
  end if;

  return new;
end;
$seo_research_audit$;

revoke all on function public.seo_research_set_audit_fields()
  from public, anon, authenticated;

create trigger seo_research_projects_audit_fields
  before insert or update on public.seo_research_projects
  for each row execute function public.seo_research_set_audit_fields();

create trigger seo_research_sources_audit_fields
  before insert or update on public.seo_research_sources
  for each row execute function public.seo_research_set_audit_fields();

create trigger seo_content_briefs_audit_fields
  before insert or update on public.seo_content_briefs
  for each row execute function public.seo_research_set_audit_fields();

revoke all on table public.seo_research_projects,
  public.seo_research_sources,
  public.seo_content_briefs
  from public, anon, authenticated;

grant select, insert, update, delete on table public.seo_research_projects,
  public.seo_research_sources,
  public.seo_content_briefs
  to authenticated;

create policy "Editorial users read SEO research projects"
  on public.seo_research_projects for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO research projects"
  on public.seo_research_projects for insert to authenticated
  with check (public.is_blog_editor() and created_by = (select auth.uid()));

create policy "Editorial users update SEO research projects"
  on public.seo_research_projects for update to authenticated
  using (public.is_blog_editor())
  with check (public.is_blog_editor());

create policy "Editorial users delete SEO research projects"
  on public.seo_research_projects for delete to authenticated
  using (public.is_blog_editor());

create policy "Editorial users read SEO research sources"
  on public.seo_research_sources for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO research sources"
  on public.seo_research_sources for insert to authenticated
  with check (public.is_blog_editor() and created_by = (select auth.uid()));

create policy "Editorial users update SEO research sources"
  on public.seo_research_sources for update to authenticated
  using (public.is_blog_editor())
  with check (public.is_blog_editor());

create policy "Editorial users delete SEO research sources"
  on public.seo_research_sources for delete to authenticated
  using (public.is_blog_editor());

create policy "Editorial users read SEO content briefs"
  on public.seo_content_briefs for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO content briefs"
  on public.seo_content_briefs for insert to authenticated
  with check (public.is_blog_editor() and created_by = (select auth.uid()));

create policy "Editorial users update SEO content briefs"
  on public.seo_content_briefs for update to authenticated
  using (public.is_blog_editor())
  with check (public.is_blog_editor());

create policy "Editorial users delete SEO content briefs"
  on public.seo_content_briefs for delete to authenticated
  using (public.is_blog_editor());

commit;

    and url !~* '^https?://[^/]*@'
  ),
  normalized_url text not null check (
    char_length(normalized_url) between 9 and 2048
    and normalized_url ~* '^https?://[^[:space:]]+$'
  ),
  title text check (title is null or char_length(title) <= 500),
  publisher text check (publisher is null or char_length(publisher) <= 250),
  published_at date,
  captured_at timestamptz not null default now(),
  evidence_excerpt text check (evidence_excerpt is null or char_length(evidence_excerpt) <= 5000),
  notes text check (notes is null or char_length(notes) <= 5000),
  verification_status text not null default 'unverified' check (
    verification_status in ('unverified', 'editor_verified', 'needs_review')
  ),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint seo_research_sources_project_url_unique unique (project_id, normalized_url)
);

create index seo_research_sources_project_captured_idx
  on public.seo_research_sources(project_id, captured_at desc);

create table public.seo_content_briefs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references public.seo_research_projects(id) on delete cascade,
  search_intent text check (search_intent is null or char_length(search_intent) <= 3000),
  intent_confidence text not null default 'not_assessed' check (
    intent_confidence in ('not_assessed', 'low', 'medium', 'high')
  ),
  recommended_format text check (recommended_format is null or char_length(recommended_format) <= 200),
  unique_angle text check (unique_angle is null or char_length(unique_angle) <= 5000),
  outline jsonb not null default '[]'::jsonb check (jsonb_typeof(outline) = 'array'),
  metadata_recommendations jsonb not null default '{}'::jsonb
    check (jsonb_typeof(metadata_recommendations) = 'object'),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'approved')),
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  updated_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index seo_content_briefs_status_updated_idx
  on public.seo_content_briefs(status, updated_at desc);

alter table public.seo_research_projects enable row level security;
alter table public.seo_research_sources enable row level security;
alter table public.seo_content_briefs enable row level security;

-- Keep creator and timestamp provenance under database control. Editors may
-- update content fields, but cannot rewrite who created a record or when.
create or replace function public.seo_research_set_audit_fields()
returns trigger
language plpgsql
set search_path = ''
as $seo_research_audit$
begin
  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := now();
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;

  new.updated_at := now();

  if tg_table_name in ('seo_research_projects', 'seo_content_briefs') then
    new.updated_by := (select auth.uid());
  end if;

  return new;
end;
$seo_research_audit$;

revoke all on function public.seo_research_set_audit_fields()
  from public, anon, authenticated;

create trigger seo_research_projects_audit_fields
  before insert or update on public.seo_research_projects
  for each row execute function public.seo_research_set_audit_fields();

create trigger seo_research_sources_audit_fields
  before insert or update on public.seo_research_sources
  for each row execute function public.seo_research_set_audit_fields();

create trigger seo_content_briefs_audit_fields
  before insert or update on public.seo_content_briefs
  for each row execute function public.seo_research_set_audit_fields();

revoke all on table public.seo_research_projects,
  public.seo_research_sources,
  public.seo_content_briefs
  from public, anon, authenticated;

grant select, insert, update, delete on table public.seo_research_projects,
  public.seo_research_sources,
  public.seo_content_briefs
  to authenticated;

create policy "Editorial users read SEO research projects"
  on public.seo_research_projects for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO research projects"
  on public.seo_research_projects for insert to authenticated
  with check (public.is_blog_editor() and created_by = (select auth.uid()));

create policy "Editorial users update SEO research projects"
  on public.seo_research_projects for update to authenticated
  using (public.is_blog_editor())
  with check (public.is_blog_editor());

create policy "Editorial users delete SEO research projects"
  on public.seo_research_projects for delete to authenticated
  using (public.is_blog_editor());

create policy "Editorial users read SEO research sources"
  on public.seo_research_sources for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO research sources"
  on public.seo_research_sources for insert to authenticated
  with check (public.is_blog_editor() and created_by = (select auth.uid()));

create policy "Editorial users update SEO research sources"
  on public.seo_research_sources for update to authenticated
  using (public.is_blog_editor())
  with check (public.is_blog_editor());

create policy "Editorial users delete SEO research sources"
  on public.seo_research_sources for delete to authenticated
  using (public.is_blog_editor());

create policy "Editorial users read SEO content briefs"
  on public.seo_content_briefs for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO content briefs"
  on public.seo_content_briefs for insert to authenticated
  with check (public.is_blog_editor() and created_by = (select auth.uid()));

create policy "Editorial users update SEO content briefs"
  on public.seo_content_briefs for update to authenticated
  using (public.is_blog_editor())
  with check (public.is_blog_editor());

create policy "Editorial users delete SEO content briefs"
  on public.seo_content_briefs for delete to authenticated
  using (public.is_blog_editor());

commit;
