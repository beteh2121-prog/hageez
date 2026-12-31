-- Append-only, provenance-aware keyword metric observations.
-- Candidate artifact only: replayed in ephemeral PostgreSQL CI, not a Supabase migration.
begin;

create table public.seo_keyword_metrics (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.seo_research_projects(id) on delete cascade,
  keyword text not null check (char_length(btrim(keyword)) between 1 and 200),
  metric_type text not null check (metric_type in (
    'search_volume', 'keyword_difficulty', 'cpc', 'competition', 'impressions', 'clicks'
  )),
  value numeric(20, 6),
  unit text not null check (char_length(btrim(unit)) between 1 and 80),
  status text not null check (status in ('observed', 'provider_reported', 'estimated', 'unavailable')),
  captured_at timestamptz not null default now(),
  locale text not null check (
    char_length(locale) between 2 and 255
    and locale ~ '^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$'
  ),
  market text not null check (char_length(btrim(market)) between 2 and 120),
  device text not null check (device in ('all', 'desktop', 'mobile', 'tablet')),
  evidence_source_id uuid,
  evidence_source_url text,
  evidence_source_title text,
  evidence_source_publisher text,
  evidence_source_captured_at timestamptz,
  provider_name text,
  methodology text,
  notes text,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  constraint seo_keyword_metrics_value_status_check check (
    (status = 'unavailable' and value is null and evidence_source_id is null
      and evidence_source_url is null and evidence_source_captured_at is null)
    or
    (status <> 'unavailable' and value is not null and value >= 0
      and evidence_source_id is not null and evidence_source_url is not null
      and evidence_source_captured_at is not null)
  ),
  constraint seo_keyword_metrics_finite_value_check check (
    value is null or value::text not in ('NaN', 'Infinity', '-Infinity')
  ),
  constraint seo_keyword_metrics_provider_check check (
    (status = 'provider_reported'
      and provider_name is not null
      and char_length(btrim(provider_name)) between 1 and 120)
    or
    (status <> 'provider_reported' and provider_name is null)
  ),
  constraint seo_keyword_metrics_methodology_check check (
    (status = 'estimated'
      and methodology is not null
      and char_length(btrim(methodology)) between 1 and 2000)
    or
    (status <> 'estimated' and methodology is null)
  ),
  constraint seo_keyword_metrics_notes_check check (notes is null or char_length(notes) <= 2000)
);

create index seo_keyword_metrics_project_captured_idx
  on public.seo_keyword_metrics(project_id, captured_at desc, id desc);
create index seo_keyword_metrics_project_keyword_type_idx
  on public.seo_keyword_metrics(project_id, keyword, metric_type, captured_at desc);

create or replace function public.set_seo_keyword_metric_audit_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_source_url text;
  v_source_title text;
  v_source_publisher text;
  v_source_captured_at timestamptz;
begin
  if (select auth.uid()) is null then
    raise exception using errcode = '42501',
      message = 'A signed-in editorial user is required.';
  end if;

  if tg_op <> 'INSERT' then
    raise exception using errcode = '55000',
      message = 'Keyword metric observations are append-only.';
  end if;

  if new.evidence_source_id is not null then
    select s.url, s.title, s.publisher, s.captured_at
      into v_source_url, v_source_title, v_source_publisher, v_source_captured_at
    from public.seo_research_sources s
    where s.id = new.evidence_source_id
      and s.project_id = new.project_id;

    if not found then
      raise exception using errcode = '23503',
        message = 'Metric evidence source must belong to the same research project.';
    end if;

    -- Preserve a source snapshot so later source edits/deletion cannot rewrite
    -- the evidence provenance of an already-recorded metric.
    new.evidence_source_url := v_source_url;
    new.evidence_source_title := v_source_title;
    new.evidence_source_publisher := v_source_publisher;
    new.evidence_source_captured_at := v_source_captured_at;
  else
    new.evidence_source_url := null;
    new.evidence_source_title := null;
    new.evidence_source_publisher := null;
    new.evidence_source_captured_at := null;
  end if;

  new.created_by := (select auth.uid());
  new.created_at := clock_timestamp();
  new.captured_at := coalesce(new.captured_at, clock_timestamp());
  return new;
end;
$function$;

revoke all on function public.set_seo_keyword_metric_audit_fields()
  from public, anon, authenticated, service_role;

create trigger set_seo_keyword_metric_audit_fields
  before insert or update on public.seo_keyword_metrics
  for each row execute function public.set_seo_keyword_metric_audit_fields();

alter table public.seo_keyword_metrics enable row level security;
revoke all on table public.seo_keyword_metrics from public, anon, authenticated, service_role;
grant select on public.seo_keyword_metrics to authenticated;
grant insert (
  project_id, keyword, metric_type, value, unit, status, locale, market,
  device, evidence_source_id, provider_name, methodology, notes
) on public.seo_keyword_metrics to authenticated;

create policy "Editorial users read keyword metrics"
  on public.seo_keyword_metrics for select to authenticated
  using (public.is_blog_editor());
create policy "Editorial users create keyword metrics"
  on public.seo_keyword_metrics for insert to authenticated
  with check (
    public.is_blog_editor()
    and created_by = (select auth.uid())
  );

commit;
