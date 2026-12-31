-- HaGeez Phase 2 append-only pre-writing decision history.
-- CI and isolated-test artifact only. Do not apply to production without a
-- separately reviewed Supabase migration and explicit production authorization.

begin;

create table public.seo_prewrite_decisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  project_snapshot jsonb not null,
  record_schema_version smallint not null default 1
    check (record_schema_version = 1),
  analyzer_version text not null
    check (char_length(btrim(analyzer_version)) between 1 and 80),
  intent text not null check (intent in (
    'informational',
    'navigational',
    'commercial-investigation',
    'transactional',
    'mixed',
    'unclear'
  )),
  intent_confidence text not null check (intent_confidence in (
    'none', 'low', 'moderate', 'high'
  )),
  intent_analysis_snapshot jsonb not null,
  content_type_fit text not null check (content_type_fit in (
    'aligned', 'conditional', 'misaligned', 'unclear'
  )),
  content_type_fit_rationale text not null
    check (char_length(btrim(content_type_fit_rationale)) between 1 and 2000),
  evidence_readiness text not null check (evidence_readiness in (
    'not_reviewed', 'insufficient', 'conflicting', 'adequate'
  )),
  evidence_snapshot jsonb not null default '[]'::jsonb,
  recommended_action text not null check (recommended_action in (
    'proceed', 'revise_target', 'gather_more_evidence'
  )),
  selected_action text not null check (selected_action in (
    'proceed', 'revise_target', 'gather_more_evidence', 'stop'
  )),
  rationale text not null
    check (char_length(btrim(rationale)) between 1 and 2000),
  override_reason text,
  decided_by uuid not null,
  decided_at timestamptz not null,
  constraint seo_prewrite_decisions_override_check check (
    (selected_action = recommended_action and override_reason is null)
    or (
      selected_action <> recommended_action
      and override_reason is not null
      and char_length(btrim(override_reason)) between 1 and 2000
    )
  ),
  constraint seo_prewrite_decisions_project_snapshot_check check (
    jsonb_typeof(project_snapshot) = 'object'
    and project_snapshot ?& array[
      'title', 'topic', 'primary_keyword', 'locale', 'content_type', 'target_content_ref'
    ]
  ),
  constraint seo_prewrite_decisions_intent_snapshot_check check (
    jsonb_typeof(intent_analysis_snapshot) = 'object'
    and intent_analysis_snapshot ?& array[
      'query', 'normalized_query', 'signals', 'explanation', 'limitations'
    ]
    and jsonb_typeof(intent_analysis_snapshot -> 'signals') = 'array'
    and jsonb_typeof(intent_analysis_snapshot -> 'limitations') = 'array'
  ),
  constraint seo_prewrite_decisions_evidence_snapshot_check check (
    jsonb_typeof(evidence_snapshot) = 'array'
    and jsonb_array_length(evidence_snapshot) <= 100
  ),
  constraint seo_prewrite_decisions_snapshot_size_check check (
    octet_length(project_snapshot::text)
      + octet_length(intent_analysis_snapshot::text)
      + octet_length(evidence_snapshot::text) <= 262144
  )
);

create index seo_prewrite_decisions_project_history_idx
  on public.seo_prewrite_decisions(project_id, decided_at desc, id desc);

create index seo_prewrite_decisions_actor_history_idx
  on public.seo_prewrite_decisions(decided_by, decided_at desc);

alter table public.seo_prewrite_decisions enable row level security;

-- The trigger is the only authority for actor/time. It also validates the
-- bounded snapshot structure before an event can be committed.
create or replace function public.seo_prewrite_decisions_guard()
returns trigger
language plpgsql
set search_path = ''
as $seo_prewrite_guard$
declare
  v_item jsonb;
begin
  if tg_op <> 'INSERT' then
    raise exception 'SEO pre-writing decision history is append-only'
      using errcode = '55000';
  end if;

  if (select auth.uid()) is null then
    raise exception 'An authenticated editor identity is required'
      using errcode = '42501';
  end if;

  if jsonb_typeof(new.project_snapshot -> 'title') <> 'string'
    or char_length(btrim(new.project_snapshot ->> 'title')) not between 1 and 180
    or jsonb_typeof(new.project_snapshot -> 'topic') <> 'string'
    or char_length(btrim(new.project_snapshot ->> 'topic')) not between 1 and 500
    or jsonb_typeof(new.project_snapshot -> 'locale') <> 'string'
    or char_length(new.project_snapshot ->> 'locale') not between 2 and 35
    or jsonb_typeof(new.project_snapshot -> 'content_type') <> 'string'
    or new.project_snapshot ->> 'content_type' not in (
      'blog_article', 'merchandise', 'book', 'ebook',
      'digital_download', 'collection_category'
    )
    or (
      new.project_snapshot -> 'primary_keyword' <> 'null'::jsonb
      and jsonb_typeof(new.project_snapshot -> 'primary_keyword') <> 'string'
    )
    or (
      new.project_snapshot -> 'target_content_ref' <> 'null'::jsonb
      and jsonb_typeof(new.project_snapshot -> 'target_content_ref') <> 'string'
    ) then
    raise exception 'Invalid project snapshot structure'
      using errcode = '23514';
  end if;

  if jsonb_typeof(new.intent_analysis_snapshot -> 'query') <> 'string'
    or char_length(new.intent_analysis_snapshot ->> 'query') > 500
    or jsonb_typeof(new.intent_analysis_snapshot -> 'normalized_query') <> 'string'
    or char_length(new.intent_analysis_snapshot ->> 'normalized_query') > 500
    or jsonb_typeof(new.intent_analysis_snapshot -> 'explanation') <> 'string'
    or char_length(new.intent_analysis_snapshot ->> 'explanation') > 2000
    or jsonb_array_length(new.intent_analysis_snapshot -> 'signals') > 50
    or jsonb_array_length(new.intent_analysis_snapshot -> 'limitations') > 20 then
    raise exception 'Invalid intent-analysis snapshot structure'
      using errcode = '23514';
  end if;

  for v_item in
    select value from jsonb_array_elements(new.evidence_snapshot)
  loop
    if jsonb_typeof(v_item) <> 'object'
      or jsonb_typeof(v_item -> 'source_id') <> 'string'
      or char_length(v_item ->> 'source_id') <> 36
      or (v_item ->> 'source_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}
      or v_item ->> 'verification_status' not in (
        'unverified', 'editor_verified', 'needs_review'
      ) then
      raise exception 'Invalid evidence snapshot item'
        using errcode = '23514';
    end if;
  end loop;

  new.decided_by := (select auth.uid());
  new.decided_at := clock_timestamp();
  return new;
end;
$seo_prewrite_guard$;

revoke all on function public.seo_prewrite_decisions_guard()
  from public, anon, authenticated;

create trigger seo_prewrite_decisions_append_only
  before insert or update or delete on public.seo_prewrite_decisions
  for each row execute function public.seo_prewrite_decisions_guard();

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
  content_type_fit,
  content_type_fit_rationale,
  evidence_readiness,
  evidence_snapshot,
  recommended_action,
  selected_action,
  rationale,
  override_reason
) on table public.seo_prewrite_decisions to authenticated;

create policy "Editorial users read SEO pre-writing decisions"
  on public.seo_prewrite_decisions for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO pre-writing decisions"
  on public.seo_prewrite_decisions for insert to authenticated
  with check (
    public.is_blog_editor()
    and decided_by = (select auth.uid())
  );

commit;

      or jsonb_typeof(v_item -> 'url') <> 'string'
      or char_length(v_item ->> 'url') not between 9 and 2048
      or (v_item ->> 'url') !~* '^https?://[^[:space:]]+
      or v_item ->> 'verification_status' not in (
        'unverified', 'editor_verified', 'needs_review'
      ) then
      raise exception 'Invalid evidence snapshot item'
        using errcode = '23514';
    end if;
  end loop;

  new.decided_by := (select auth.uid());
  new.decided_at := clock_timestamp();
  return new;
end;
$seo_prewrite_guard$;

revoke all on function public.seo_prewrite_decisions_guard()
  from public, anon, authenticated;

create trigger seo_prewrite_decisions_append_only
  before insert or update or delete on public.seo_prewrite_decisions
  for each row execute function public.seo_prewrite_decisions_guard();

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
  content_type_fit,
  content_type_fit_rationale,
  evidence_readiness,
  evidence_snapshot,
  recommended_action,
  selected_action,
  rationale,
  override_reason
) on table public.seo_prewrite_decisions to authenticated;

create policy "Editorial users read SEO pre-writing decisions"
  on public.seo_prewrite_decisions for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO pre-writing decisions"
  on public.seo_prewrite_decisions for insert to authenticated
  with check (
    public.is_blog_editor()
    and decided_by = (select auth.uid())
  );

commit;

      or (v_item ->> 'url') ~* '^https?://[^/]*@'
      or (
        v_item ? 'title'
        and v_item -> 'title' <> 'null'::jsonb
        and (
          jsonb_typeof(v_item -> 'title') <> 'string'
          or char_length(v_item ->> 'title') > 500
        )
      )
      or (
        v_item ? 'publisher'
        and v_item -> 'publisher' <> 'null'::jsonb
        and (
          jsonb_typeof(v_item -> 'publisher') <> 'string'
          or char_length(v_item ->> 'publisher') > 250
        )
      )
      or (
        v_item ? 'published_at'
        and v_item -> 'published_at' <> 'null'::jsonb
        and (
          jsonb_typeof(v_item -> 'published_at') <> 'string'
          or (v_item ->> 'published_at') !~ '^\\d{4}-\\d{2}-\\d{2}
      or v_item ->> 'verification_status' not in (
        'unverified', 'editor_verified', 'needs_review'
      ) then
      raise exception 'Invalid evidence snapshot item'
        using errcode = '23514';
    end if;
  end loop;

  new.decided_by := (select auth.uid());
  new.decided_at := clock_timestamp();
  return new;
end;
$seo_prewrite_guard$;

revoke all on function public.seo_prewrite_decisions_guard()
  from public, anon, authenticated;

create trigger seo_prewrite_decisions_append_only
  before insert or update or delete on public.seo_prewrite_decisions
  for each row execute function public.seo_prewrite_decisions_guard();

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
  content_type_fit,
  content_type_fit_rationale,
  evidence_readiness,
  evidence_snapshot,
  recommended_action,
  selected_action,
  rationale,
  override_reason
) on table public.seo_prewrite_decisions to authenticated;

create policy "Editorial users read SEO pre-writing decisions"
  on public.seo_prewrite_decisions for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO pre-writing decisions"
  on public.seo_prewrite_decisions for insert to authenticated
  with check (
    public.is_blog_editor()
    and decided_by = (select auth.uid())
  );

commit;

        )
      )
      or jsonb_typeof(v_item -> 'captured_at') <> 'string'
      or jsonb_typeof(v_item -> 'verification_status') <> 'string'
      or v_item ->> 'verification_status' not in (
        'unverified', 'editor_verified', 'needs_review'
      ) then
      raise exception 'Invalid evidence snapshot item'
        using errcode = '23514';
    end if;
  end loop;

  new.decided_by := (select auth.uid());
  new.decided_at := clock_timestamp();
  return new;
end;
$seo_prewrite_guard$;

revoke all on function public.seo_prewrite_decisions_guard()
  from public, anon, authenticated;

create trigger seo_prewrite_decisions_append_only
  before insert or update or delete on public.seo_prewrite_decisions
  for each row execute function public.seo_prewrite_decisions_guard();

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
  content_type_fit,
  content_type_fit_rationale,
  evidence_readiness,
  evidence_snapshot,
  recommended_action,
  selected_action,
  rationale,
  override_reason
) on table public.seo_prewrite_decisions to authenticated;

create policy "Editorial users read SEO pre-writing decisions"
  on public.seo_prewrite_decisions for select to authenticated
  using (public.is_blog_editor());

create policy "Editorial users create SEO pre-writing decisions"
  on public.seo_prewrite_decisions for insert to authenticated
  with check (
    public.is_blog_editor()
    and decided_by = (select auth.uid())
  );

commit;
