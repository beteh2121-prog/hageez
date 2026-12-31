-- Append-only editor decision history for the unified SEO assistant.
-- Additive testable SQL; never apply to production without separate approval.
begin;

create table public.seo_prewrite_decisions (
  id uuid primary key default gen_random_uuid(),
  -- Immutable snapshot UUID, deliberately not an FK: project deletion must
  -- never cascade-delete or invalidate an editorial decision record.
  project_id uuid not null,
  project_snapshot jsonb not null
    check (
      jsonb_typeof(project_snapshot) = 'object'
      and octet_length(project_snapshot::text) <= 16384
      and project_snapshot ?& array['title', 'topic', 'locale', 'content_type']
      and project_snapshot->>'content_type' = content_type
    ),
  record_schema_version smallint not null default 1
    check (record_schema_version >= 1),
  analyzer_version text not null
    check (char_length(btrim(analyzer_version)) between 1 and 64),
  intent text not null check (intent in (
    'informational', 'navigational', 'commercial-investigation',
    'transactional', 'mixed', 'unclear'
  )),
  intent_confidence text not null
    check (intent_confidence in ('none', 'low', 'moderate', 'high')),
  intent_analysis_snapshot jsonb not null
    check (
      jsonb_typeof(intent_analysis_snapshot) = 'object'
      and octet_length(intent_analysis_snapshot::text) <= 32768
      and intent_analysis_snapshot ?& array[
        'query', 'normalizedQuery', 'signals', 'explanation', 'limitations'
      ]
    ),
  content_type text not null check (content_type in (
    'blog_article', 'merchandise', 'book', 'ebook',
    'digital_download', 'collection_category'
  )),
  content_type_fit text not null
    check (content_type_fit in ('aligned', 'conditional', 'misaligned', 'unclear')),
  content_type_fit_rationale text not null
    check (char_length(btrim(content_type_fit_rationale)) between 1 and 2000),
  evidence_readiness text not null
    check (evidence_readiness in ('not_reviewed', 'insufficient', 'conflicting', 'adequate')),
  evidence_snapshot jsonb not null default '[]'::jsonb
    check (
      jsonb_typeof(evidence_snapshot) = 'array'
      and jsonb_array_length(evidence_snapshot) <= 100
      and octet_length(evidence_snapshot::text) <= 131072
    ),
  recommended_action text not null
    check (recommended_action in ('proceed', 'revise_target', 'gather_more_evidence')),
  selected_action text not null
    check (selected_action in ('proceed', 'revise_target', 'gather_more_evidence', 'stop')),
  rationale text not null
    check (char_length(btrim(rationale)) between 1 and 2000),
  override_reason text,
  is_override boolean generated always as (selected_action <> recommended_action) stored,
  -- Actor UUID is an immutable snapshot, matching the existing SEO audit
  -- fields; no profile FK so historical provenance survives profile deletion.
  decided_by uuid not null,
  decided_at timestamptz not null default clock_timestamp(),

  constraint seo_prewrite_decisions_recommendation_consistent check (
    recommended_action = case
      when intent in ('unclear', 'mixed')
        or intent_confidence in ('low', 'none')
        or content_type_fit in ('conditional', 'unclear')
        or evidence_readiness <> 'adequate'
        then 'gather_more_evidence'
      when content_type_fit = 'misaligned' then 'revise_target'
      else 'proceed'
    end
  ),
  constraint seo_prewrite_decisions_override_reason check (
    (selected_action = recommended_action and override_reason is null)
    or
    (selected_action <> recommended_action
      and override_reason is not null
      and char_length(btrim(override_reason)) between 1 and 2000)
  )
);

create index seo_prewrite_decisions_project_time_idx
  on public.seo_prewrite_decisions(project_id, decided_at desc);

create index seo_prewrite_decisions_actor_time_idx
  on public.seo_prewrite_decisions(decided_by, decided_at desc);

alter table public.seo_prewrite_decisions enable row level security;

create or replace function public.seo_prewrite_decisions_assign_server_fields()
returns trigger
language plpgsql
set search_path = ''
as $seo_prewrite_assign$
begin
  new.decided_by := (select auth.uid());
  if new.decided_by is null then
    raise exception 'An authenticated editor is required to save a pre-writing decision'
      using errcode = '42501';
  end if;
  new.decided_at := pg_catalog.clock_timestamp();
  return new;
end;
$seo_prewrite_assign$;

revoke all on function public.seo_prewrite_decisions_assign_server_fields()
  from public, anon, authenticated;

create trigger seo_prewrite_decisions_assign_server_fields
  before insert on public.seo_prewrite_decisions
  for each row execute function public.seo_prewrite_decisions_assign_server_fields();

create or replace function public.seo_prewrite_decisions_reject_mutation()
returns trigger
language plpgsql
set search_path = ''
as $seo_prewrite_immutable$
begin
  raise exception 'SEO pre-writing decision history is append-only'
    using errcode = '55000';
end;
$seo_prewrite_immutable$;

revoke all on function public.seo_prewrite_decisions_reject_mutation()
  from public, anon, authenticated;

create trigger seo_prewrite_decisions_immutable
  before update or delete on public.seo_prewrite_decisions
  for each row execute function public.seo_prewrite_decisions_reject_mutation();

revoke all on table public.seo_prewrite_decisions
  from public, anon, authenticated;

grant select on table public.seo_prewrite_decisions to authenticated;

grant insert (
  project_id,
  project_snapshot,
  record_schema_version,
  analyzer_version,
  intent,
  intent_confidence,
  intent_analysis_snapshot,
  content_type,
  content_type_fit,
  content_type_fit_rationale,
  evidence_readiness,
  evidence_snapshot,
  recommended_action,
  selected_action,
  rationale,
  override_reason
) on table public.seo_prewrite_decisions to authenticated;

create policy "Editorial users read SEO prewriting decisions"
  on public.seo_prewrite_decisions for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO prewriting decisions"
  on public.seo_prewrite_decisions for insert to authenticated
  with check (
    public.is_blog_editor()
    and decided_by = (select auth.uid())
  );

commit;
