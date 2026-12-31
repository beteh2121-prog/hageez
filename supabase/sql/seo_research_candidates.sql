-- Manual-first related-term and question candidates for the existing SEO research workspace.
-- This is a reviewed SQL/test artifact, not a production migration.

begin;

create table public.seo_research_candidates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.seo_research_projects(id) on delete cascade,
  candidate_type text not null,
  candidate_text text not null,
  normalized_text text not null,
  source_type text not null default 'editor_entered',
  provider_name text,
  evidence_url text,
  evidence_title text,
  evidence_publisher text,
  evidence_captured_at timestamptz,
  verification_status text not null default 'unverified',
  editorial_note text,
  created_by uuid not null,
  updated_by uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint seo_research_candidates_type_check
    check (candidate_type in ('related_term', 'question')),
  constraint seo_research_candidates_text_check
    check (
      length(btrim(candidate_text)) between 1 and
      case when candidate_type = 'related_term' then 250 else 500 end
    ),
  constraint seo_research_candidates_normalized_check
    check (length(btrim(normalized_text)) between 1 and 500),
  constraint seo_research_candidates_source_check
    check (source_type in ('editor_entered', 'provider_result')),
  constraint seo_research_candidates_provider_check
    check (
      (source_type = 'editor_entered' and provider_name is null)
      or
      (source_type = 'provider_result'
        and provider_name is not null
        and length(btrim(provider_name)) between 1 and 120
        and evidence_captured_at is not null)
    ),
  constraint seo_research_candidates_evidence_url_check
    check (
      evidence_url is null
      or (
        evidence_url ~* '^https?://[^[:space:]/?#]+([/?#][^[:space:]]*)?$'
        and position('@' in split_part(split_part(evidence_url, '://', 2), '/', 1)) = 0
        and length(evidence_url) <= 2048
      )
    ),
  constraint seo_research_candidates_evidence_title_check
    check (evidence_title is null or length(evidence_title) <= 300),
  constraint seo_research_candidates_evidence_publisher_check
    check (evidence_publisher is null or length(evidence_publisher) <= 200),
  constraint seo_research_candidates_verification_check
    check (verification_status in ('unverified', 'editor_verified', 'needs_review', 'rejected')),
  constraint seo_research_candidates_note_check
    check (editorial_note is null or length(editorial_note) <= 2000),
  constraint seo_research_candidates_unique_text
    unique (project_id, candidate_type, normalized_text)
);

create index seo_research_candidates_project_type_created_idx
  on public.seo_research_candidates (project_id, candidate_type, created_at desc, id desc);
create index seo_research_candidates_creator_created_idx
  on public.seo_research_candidates (created_by, created_at desc);

create or replace function public.set_seo_research_candidate_audit_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if (select auth.uid()) is null then
    raise exception using
      errcode = '42501',
      message = 'A signed-in editorial user is required.';
  end if;

  new.normalized_text := lower(
    btrim(regexp_replace(btrim(new.candidate_text), '[[:space:][:punct:]]+', ' ', 'g'))
  );

  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.updated_by := (select auth.uid());
    new.created_at := clock_timestamp();
    new.updated_at := new.created_at;
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.updated_by := (select auth.uid());
    new.updated_at := clock_timestamp();
  end if;

  return new;
end;
$function$;

revoke all on function public.set_seo_research_candidate_audit_fields() from public, anon, authenticated, service_role;

create trigger set_seo_research_candidate_audit_fields
  before insert or update on public.seo_research_candidates
  for each row execute function public.set_seo_research_candidate_audit_fields();

alter table public.seo_research_candidates enable row level security;

revoke all on table public.seo_research_candidates from public, anon, authenticated, service_role;
grant select on table public.seo_research_candidates to authenticated;
grant insert (
  project_id,
  candidate_type,
  candidate_text,
  source_type,
  provider_name,
  evidence_url,
  evidence_title,
  evidence_publisher,
  evidence_captured_at,
  verification_status,
  editorial_note
) on table public.seo_research_candidates to authenticated;
grant update (
  candidate_text,
  provider_name,
  evidence_url,
  evidence_title,
  evidence_publisher,
  evidence_captured_at,
  verification_status,
  editorial_note
) on table public.seo_research_candidates to authenticated;
grant delete on table public.seo_research_candidates to authenticated;

create policy "Editorial users read SEO research candidates"
  on public.seo_research_candidates for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO research candidates"
  on public.seo_research_candidates for insert to authenticated
  with check (
    public.is_blog_editor()
    and created_by = (select auth.uid())
    and updated_by = (select auth.uid())
  );

create policy "Editorial users update SEO research candidates"
  on public.seo_research_candidates for update to authenticated
  using (public.is_blog_editor())
  with check (
    public.is_blog_editor()
    and updated_by = (select auth.uid())
  );

create policy "Editorial users delete SEO research candidates"
  on public.seo_research_candidates for delete to authenticated
  using (public.is_blog_editor());

commit;

        and position('@' in split_part(split_part(evidence_url, '://', 2), '/', 1)) = 0
        and length(evidence_url) <= 2048
      )
    ),
  constraint seo_research_candidates_evidence_title_check
    check (evidence_title is null or length(evidence_title) <= 300),
  constraint seo_research_candidates_evidence_publisher_check
    check (evidence_publisher is null or length(evidence_publisher) <= 200),
  constraint seo_research_candidates_verification_check
    check (verification_status in ('unverified', 'editor_verified', 'needs_review', 'rejected')),
  constraint seo_research_candidates_note_check
    check (editorial_note is null or length(editorial_note) <= 2000),
  constraint seo_research_candidates_unique_text
    unique (project_id, candidate_type, normalized_text)
);

create index seo_research_candidates_project_type_created_idx
  on public.seo_research_candidates (project_id, candidate_type, created_at desc, id desc);
create index seo_research_candidates_creator_created_idx
  on public.seo_research_candidates (created_by, created_at desc);

create or replace function public.set_seo_research_candidate_audit_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if (select auth.uid()) is null then
    raise exception using
      errcode = '42501',
      message = 'A signed-in editorial user is required.';
  end if;

  new.normalized_text := lower(
    btrim(regexp_replace(btrim(new.candidate_text), '[[:space:][:punct:]]+', ' ', 'g'))
  );

  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.updated_by := (select auth.uid());
    new.created_at := clock_timestamp();
    new.updated_at := new.created_at;
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.updated_by := (select auth.uid());
    new.updated_at := clock_timestamp();
  end if;

  return new;
end;
$function$;

revoke all on function public.set_seo_research_candidate_audit_fields() from public, anon, authenticated, service_role;

create trigger set_seo_research_candidate_audit_fields
  before insert or update on public.seo_research_candidates
  for each row execute function public.set_seo_research_candidate_audit_fields();

alter table public.seo_research_candidates enable row level security;

revoke all on table public.seo_research_candidates from public, anon, authenticated, service_role;
grant select on table public.seo_research_candidates to authenticated;
grant insert (
  project_id,
  candidate_type,
  candidate_text,
  source_type,
  provider_name,
  evidence_url,
  evidence_title,
  evidence_publisher,
  evidence_captured_at,
  verification_status,
  editorial_note
) on table public.seo_research_candidates to authenticated;
grant update (
  candidate_text,
  provider_name,
  evidence_url,
  evidence_title,
  evidence_publisher,
  evidence_captured_at,
  verification_status,
  editorial_note
) on table public.seo_research_candidates to authenticated;
grant delete on table public.seo_research_candidates to authenticated;

create policy "Editorial users read SEO research candidates"
  on public.seo_research_candidates for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO research candidates"
  on public.seo_research_candidates for insert to authenticated
  with check (
    public.is_blog_editor()
    and created_by = (select auth.uid())
    and updated_by = (select auth.uid())
  );

create policy "Editorial users update SEO research candidates"
  on public.seo_research_candidates for update to authenticated
  using (public.is_blog_editor())
  with check (
    public.is_blog_editor()
    and updated_by = (select auth.uid())
  );

create policy "Editorial users delete SEO research candidates"
  on public.seo_research_candidates for delete to authenticated
  using (public.is_blog_editor());

commit;

        and position('@' in split_part(split_part(evidence_url, '://', 2), '/', 1)) = 0
        and length(evidence_url) <= 2048
      )
    ),
  constraint seo_research_candidates_evidence_title_check
    check (evidence_title is null or length(evidence_title) <= 300),
  constraint seo_research_candidates_evidence_publisher_check
    check (evidence_publisher is null or length(evidence_publisher) <= 200),
  constraint seo_research_candidates_verification_check
    check (verification_status in ('unverified', 'editor_verified', 'needs_review', 'rejected')),
  constraint seo_research_candidates_note_check
    check (editorial_note is null or length(editorial_note) <= 2000),
  constraint seo_research_candidates_unique_text
    unique (project_id, candidate_type, normalized_text)
);

create index seo_research_candidates_project_type_created_idx
  on public.seo_research_candidates (project_id, candidate_type, created_at desc, id desc);
create index seo_research_candidates_creator_created_idx
  on public.seo_research_candidates (created_by, created_at desc);

create or replace function public.set_seo_research_candidate_audit_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if (select auth.uid()) is null then
    raise exception using
      errcode = '42501',
      message = 'A signed-in editorial user is required.';
  end if;

  new.normalized_text := lower(
    btrim(regexp_replace(btrim(new.candidate_text), '[[:space:][:punct:]]+', ' ', 'g'))
  );

  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.updated_by := (select auth.uid());
    new.created_at := clock_timestamp();
    new.updated_at := new.created_at;
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.updated_by := (select auth.uid());
    new.updated_at := clock_timestamp();
  end if;

  return new;
end;
$function$;

revoke all on function public.set_seo_research_candidate_audit_fields() from public, anon, authenticated, service_role;

create trigger set_seo_research_candidate_audit_fields
  before insert or update on public.seo_research_candidates
  for each row execute function public.set_seo_research_candidate_audit_fields();

alter table public.seo_research_candidates enable row level security;

revoke all on table public.seo_research_candidates from public, anon, authenticated, service_role;
grant select on table public.seo_research_candidates to authenticated;
grant insert (
  project_id,
  candidate_type,
  candidate_text,
  source_type,
  provider_name,
  evidence_url,
  evidence_title,
  evidence_publisher,
  evidence_captured_at,
  verification_status,
  editorial_note
) on table public.seo_research_candidates to authenticated;
grant update (
  candidate_text,
  provider_name,
  evidence_url,
  evidence_title,
  evidence_publisher,
  evidence_captured_at,
  verification_status,
  editorial_note
) on table public.seo_research_candidates to authenticated;
grant delete on table public.seo_research_candidates to authenticated;

create policy "Editorial users read SEO research candidates"
  on public.seo_research_candidates for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO research candidates"
  on public.seo_research_candidates for insert to authenticated
  with check (
    public.is_blog_editor()
    and created_by = (select auth.uid())
    and updated_by = (select auth.uid())
  );

create policy "Editorial users update SEO research candidates"
  on public.seo_research_candidates for update to authenticated
  using (public.is_blog_editor())
  with check (
    public.is_blog_editor()
    and updated_by = (select auth.uid())
  );

create policy "Editorial users delete SEO research candidates"
  on public.seo_research_candidates for delete to authenticated
  using (public.is_blog_editor());

commit;

        and position('@' in split_part(split_part(evidence_url, '://', 2), '/', 1)) = 0
        and length(evidence_url) <= 2048
      )
    ),
  constraint seo_research_candidates_evidence_title_check
    check (evidence_title is null or length(evidence_title) <= 300),
  constraint seo_research_candidates_evidence_publisher_check
    check (evidence_publisher is null or length(evidence_publisher) <= 200),
  constraint seo_research_candidates_verification_check
    check (verification_status in ('unverified', 'editor_verified', 'needs_review', 'rejected')),
  constraint seo_research_candidates_note_check
    check (editorial_note is null or length(editorial_note) <= 2000),
  constraint seo_research_candidates_unique_text
    unique (project_id, candidate_type, normalized_text)
);

create index seo_research_candidates_project_type_created_idx
  on public.seo_research_candidates (project_id, candidate_type, created_at desc, id desc);
create index seo_research_candidates_creator_created_idx
  on public.seo_research_candidates (created_by, created_at desc);

create or replace function public.set_seo_research_candidate_audit_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if (select auth.uid()) is null then
    raise exception using
      errcode = '42501',
      message = 'A signed-in editorial user is required.';
  end if;

  new.normalized_text := lower(
    btrim(regexp_replace(btrim(new.candidate_text), '[[:space:][:punct:]]+', ' ', 'g'))
  );

  if tg_op = 'INSERT' then
    new.created_by := (select auth.uid());
    new.updated_by := (select auth.uid());
    new.created_at := clock_timestamp();
    new.updated_at := new.created_at;
  else
    new.created_by := old.created_by;
    new.created_at := old.created_at;
    new.updated_by := (select auth.uid());
    new.updated_at := clock_timestamp();
  end if;

  return new;
end;
$function$;

revoke all on function public.set_seo_research_candidate_audit_fields() from public, anon, authenticated, service_role;

create trigger set_seo_research_candidate_audit_fields
  before insert or update on public.seo_research_candidates
  for each row execute function public.set_seo_research_candidate_audit_fields();

alter table public.seo_research_candidates enable row level security;

revoke all on table public.seo_research_candidates from public, anon, authenticated, service_role;
grant select on table public.seo_research_candidates to authenticated;
grant insert (
  project_id,
  candidate_type,
  candidate_text,
  source_type,
  provider_name,
  evidence_url,
  evidence_title,
  evidence_publisher,
  evidence_captured_at,
  verification_status,
  editorial_note
) on table public.seo_research_candidates to authenticated;
grant update (
  candidate_text,
  provider_name,
  evidence_url,
  evidence_title,
  evidence_publisher,
  evidence_captured_at,
  verification_status,
  editorial_note
) on table public.seo_research_candidates to authenticated;
grant delete on table public.seo_research_candidates to authenticated;

create policy "Editorial users read SEO research candidates"
  on public.seo_research_candidates for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO research candidates"
  on public.seo_research_candidates for insert to authenticated
  with check (
    public.is_blog_editor()
    and created_by = (select auth.uid())
    and updated_by = (select auth.uid())
  );

create policy "Editorial users update SEO research candidates"
  on public.seo_research_candidates for update to authenticated
  using (public.is_blog_editor())
  with check (
    public.is_blog_editor()
    and updated_by = (select auth.uid())
  );

create policy "Editorial users delete SEO research candidates"
  on public.seo_research_candidates for delete to authenticated
  using (public.is_blog_editor());

commit;
