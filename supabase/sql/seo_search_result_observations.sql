-- Manual-first SERP observations for the unified SEO research workspace.
-- Candidate artifact only: exercised in ephemeral PostgreSQL CI, not a Supabase migration.
begin;

create table public.seo_search_result_observations (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.seo_research_projects(id) on delete cascade,
  query text not null check (char_length(btrim(query)) between 1 and 500),
  locale text not null check (char_length(locale) between 2 and 255),
  market text not null check (char_length(btrim(market)) between 2 and 120),
  device text not null check (device in ('desktop', 'mobile', 'tablet')),
  observed_at timestamptz not null,
  source_type text not null default 'editor_entered'
    check (source_type in ('editor_entered', 'provider_result')),
  provider_name text,
  position integer not null check (position between 1 and 100),
  result_type text not null check (result_type in (
    'organic', 'sponsored', 'local', 'video', 'image', 'shopping',
    'featured-snippet', 'people-also-ask', 'knowledge-panel', 'other'
  )),
  title text not null check (char_length(btrim(title)) between 1 and 300),
  result_url text check (
    result_url is null or (
      char_length(result_url) <= 2048
      and result_url ~* '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$'
      and position('@' in split_part(split_part(result_url, '://', 2), '/', 1)) = 0
    )
  ),
  domain text check (domain is null or (
    char_length(btrim(domain)) between 1 and 253
    and domain !~ '[[:space:]@/]'
  )),
  snippet text check (snippet is null or char_length(snippet) <= 500),
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified', 'verified', 'rejected')),
  verified_by uuid,
  editorial_note text check (editorial_note is null or char_length(editorial_note) <= 2000),
  created_by uuid not null,
  updated_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint seo_search_observations_provider_check check (
    (source_type = 'editor_entered' and provider_name is null)
    or (source_type = 'provider_result'
      and provider_name is not null
      and char_length(btrim(provider_name)) between 1 and 120)
  ),
  constraint seo_search_observations_verifier_check check (
    (verification_status = 'verified' and verified_by is not null)
    or (verification_status <> 'verified' and verified_by is null)
  )
);

create index seo_search_observations_project_time_idx
  on public.seo_search_result_observations(project_id, observed_at desc, id desc);
create index seo_search_observations_project_scope_idx
  on public.seo_search_result_observations(project_id, query, locale, market, device);

create or replace function public.set_seo_search_observation_audit_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if (select auth.uid()) is null then
    raise exception using errcode = '42501',
      message = 'A signed-in editorial user is required.';
  end if;

  if tg_op = 'INSERT' then
    -- A client cannot create a pre-verified observation or nominate a reviewer.
    new.verification_status := 'unverified';
    new.verified_by := null;
    new.created_by := (select auth.uid());
    new.updated_by := (select auth.uid());
    new.created_at := clock_timestamp();
    new.updated_at := new.created_at;
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.updated_by := (select auth.uid());
    new.updated_at := clock_timestamp();
    -- Reviewer identity is assigned by the database, never trusted from the client.
    if new.verification_status = 'verified' then
      new.verified_by := (select auth.uid());
    else
      new.verified_by := null;
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function public.set_seo_search_observation_audit_fields()
  from public, anon, authenticated, service_role;

create trigger set_seo_search_observation_audit_fields
  before insert or update on public.seo_search_result_observations
  for each row execute function public.set_seo_search_observation_audit_fields();

alter table public.seo_search_result_observations enable row level security;
revoke all on table public.seo_search_result_observations
  from public, anon, authenticated, service_role;
grant select on public.seo_search_result_observations to authenticated;
grant insert (
  project_id, query, locale, market, device, observed_at, source_type,
  provider_name, position, result_type, title, result_url, domain, snippet,
  editorial_note
) on public.seo_search_result_observations to authenticated;
-- Editors may review verification metadata only; captured observation facts
-- and original source provenance remain immutable after insertion.
grant update (verification_status, editorial_note)
  on public.seo_search_result_observations to authenticated;

create policy "Editorial users read SERP observations"
  on public.seo_search_result_observations for select to authenticated
  using (public.is_blog_editor());
create policy "Editorial users create SERP observations"
  on public.seo_search_result_observations for insert to authenticated
  with check (
    public.is_blog_editor()
    and created_by = (select auth.uid())
    and updated_by = (select auth.uid())
  );
create policy "Editorial users review SERP observations"
  on public.seo_search_result_observations for update to authenticated
  using (public.is_blog_editor())
  with check (
    public.is_blog_editor()
    and updated_by = (select auth.uid())
  );

commit;
