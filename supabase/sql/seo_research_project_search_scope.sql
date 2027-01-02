-- Forward-only search-scope contract for existing SEO workspace projects.
-- NULL target_market means unknown/not yet specified; never infer it from locale.
begin;

alter table public.seo_research_projects
  add column target_market text;

alter table public.seo_research_projects
  add constraint seo_research_projects_target_market_check
  check (
    target_market is null
    or char_length(btrim(target_market)) between 2 and 120
  );

alter table public.seo_research_projects
  drop constraint seo_research_projects_device_check;

alter table public.seo_research_projects
  add constraint seo_research_projects_device_check
  check (device in ('all', 'desktop', 'mobile', 'tablet'));

commit;
