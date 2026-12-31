\set ON_ERROR_STOP on
begin;

do $seo_search_scope_test$
declare
  v_null_market_id uuid;
  v_explicit_market_id uuid;
begin
  insert into public.seo_research_projects (
    title, content_type, topic, target_market, device
  ) values (
    'Search scope null-market test', 'book', 'Existing project compatibility', null, 'all'
  ) returning id into v_null_market_id;

  if (select target_market is not null from public.seo_research_projects where id = v_null_market_id) then
    raise exception 'NULL target market must remain NULL; no inference/default is allowed';
  end if;

  insert into public.seo_research_projects (
    title, content_type, topic, target_market, device
  ) values (
    'Search scope explicit-market test', 'book', 'Explicit market and tablet', 'United States', 'tablet'
  ) returning id into v_explicit_market_id;

  if not exists (
    select 1 from public.seo_research_projects
    where id = v_explicit_market_id
      and target_market = 'United States'
      and device = 'tablet'
  ) then
    raise exception 'Explicit target market and tablet device must persist';
  end if;

  begin
    insert into public.seo_research_projects (title, content_type, topic, target_market)
    values ('Invalid short market', 'book', 'Constraint test', 'X');
    raise exception 'A one-character target market unexpectedly passed validation';
  exception when check_violation then
    null;
  end;

  begin
    insert into public.seo_research_projects (title, content_type, topic, target_market)
    values ('Invalid long market', 'book', 'Constraint test', repeat('M', 121));
    raise exception 'A 121-character target market unexpectedly passed validation';
  exception when check_violation then
    null;
  end;

  begin
    insert into public.seo_research_projects (title, content_type, topic, device)
    values ('Invalid device', 'book', 'Constraint test', 'smartwatch');
    raise exception 'An unsupported device unexpectedly passed validation';
  exception when check_violation then
    null;
  end;
end;
$seo_search_scope_test$;

rollback;
\echo 'SEO persisted target-market and tablet device-scope tests passed.'
