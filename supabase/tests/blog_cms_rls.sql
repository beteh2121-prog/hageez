-- Runs against an isolated PostgreSQL service in GitHub Actions.
-- This intentionally models only the Supabase primitives used by this migration.
\set ON_ERROR_STOP on

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create function auth.uid() returns uuid
language sql stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;

create table public.profiles (
  id uuid primary key,
  role text not null check (role in ('customer', 'admin', 'editor'))
);
grant select on public.profiles to anon, authenticated;

\i supabase/sql/blog_cms_initial_schema.sql
\i supabase/sql/blog_media_b2_multi_account.sql

-- Explicitly verify that anonymous clients did not retain inherited write grants.
do $b2_test$$
declare
  table_name text;
begin
  foreach table_name in array array[
    'blog_authors', 'blog_categories', 'blog_tags', 'blog_posts',
    'blog_post_tags', 'blog_revisions', 'blog_media'
  ] loop
    if has_table_privilege('anon', 'public.' || table_name, 'INSERT')
      or has_table_privilege('anon', 'public.' || table_name, 'UPDATE')
      or has_table_privilege('anon', 'public.' || table_name, 'DELETE') then
      raise exception 'anon unexpectedly has write privileges on %', table_name;
    end if;
  end loop;
end;
$$;

insert into public.profiles (id, role) values
  ('00000000-0000-0000-0000-000000000001', 'customer'),
  ('00000000-0000-0000-0000-000000000002', 'editor'),
  ('00000000-0000-0000-0000-000000000003', 'admin');

insert into public.blog_posts (id, title, slug, status, published_at) values
  ('10000000-0000-0000-0000-000000000001', 'Published', 'published-post', 'published', now()),
  ('10000000-0000-0000-0000-000000000002', 'Draft', 'draft-post', 'draft', null);

-- Anonymous visitors can read published posts only and cannot read private tables.
set role anon;
do $$
begin
  if (select count(*) from public.blog_posts) <> 1 then
    raise exception 'anon must see exactly the published post';
  end if;
  if has_table_privilege(current_user, 'public.blog_revisions', 'select') then
    raise exception 'anon unexpectedly has revision SELECT privilege';
  end if;
  if has_table_privilege(current_user, 'public.blog_media_storage_accounts', 'select') then
    raise exception 'anon unexpectedly has storage-account SELECT privilege';
  end if;
  if has_table_privilege(current_user, 'public.blog_media', 'select') then
    raise exception 'anon unexpectedly has media SELECT privilege';
  end if;
end;
$$;
reset role;

-- A signed-in customer must not see drafts or write editorial records.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
do $$
begin
  if (select count(*) from public.blog_posts) <> 1 then
    raise exception 'customer must see published posts only';
  end if;
  if (select count(*) from public.blog_revisions) <> 0 then
    raise exception 'customer must not read revisions';
  end if;
  if (select count(*) from public.blog_media) <> 0 then
    raise exception 'customer must not read media metadata';
  end if;
  if has_table_privilege(current_user, 'public.blog_media_storage_accounts', 'select') then
    raise exception 'customer unexpectedly has storage-account SELECT privilege';
  end if;
  begin
    insert into public.blog_posts (title, slug) values ('Customer attempt', 'customer-attempt');
    raise exception 'customer unexpectedly inserted a blog post';
  exception when insufficient_privilege then
    null;
  end;
  begin
    insert into public.blog_categories (name, slug) values ('Customer category', 'customer-category');
    raise exception 'customer unexpectedly inserted a blog category';
  exception when insufficient_privilege then
    null;
  end;
  begin
    insert into public.blog_revisions (post_id, revision_number, snapshot)
    values ('10000000-0000-0000-0000-000000000002', 1, '{}'::jsonb);
    raise exception 'customer unexpectedly inserted a revision';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;
reset role;

-- An editor can read drafts and create editorial records.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
do $$
begin
  if (select count(*) from public.blog_posts) <> 2 then
    raise exception 'editor must see published posts and drafts';
  end if;
  insert into public.blog_posts (title, slug) values ('Editor-created', 'editor-created');
  if not exists (select 1 from public.blog_posts where slug = 'editor-created') then
    raise exception 'editor insert was not visible';
  end if;
end;
$$;
reset role;

-- Admin receives the same editorial access.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', false);
do $$
begin
  if (select count(*) from public.blog_posts) <> 3 then
    raise exception 'admin must see all editorial posts';
  end if;
  insert into public.blog_categories (name, slug) values ('Admin category', 'admin-category');
end;
$$;
reset role;

-- Exercise the multi-account reservation ledger as the Worker service role.
insert into public.blog_media_storage_accounts (
  alias, bucket_name, endpoint_url, region, capacity_bytes, priority
) values
  ('primary', 'hageez-primary-media', 'https://s3.us-east-005.backblazeb2.com', 'us-east-005', 100, 1),
  ('secondary', 'hageez-secondary-media', 'https://s3.us-west-004.backblazeb2.com', 'us-west-004', 100, 2);

set role service_role;
do language plpgsql '
declare
  first_media_id uuid;
  second_media_id uuid;
  first_alias text;
  second_alias text;
  first_used bigint;
  second_used bigint;
begin
  select r.media_id, r.storage_alias into first_media_id, first_alias
  from public.reserve_blog_media_upload(
    ''first.jpg'', ''image/jpeg'', 80,
    ''00000000-0000-0000-0000-000000000002'', ''{}''::uuid[]
  ) as r;

  if first_alias <> ''primary'' then
    raise exception ''first upload should use the highest-priority account'';
  end if;

  select r.media_id, r.storage_alias into second_media_id, second_alias
  from public.reserve_blog_media_upload(
    ''second.jpg'', ''image/jpeg'', 30,
    ''00000000-0000-0000-0000-000000000002'', ''{}''::uuid[]
  ) as r;

  if second_alias <> ''secondary'' then
    raise exception ''upload should fail over when the first account lacks capacity'';
  end if;

  select used_bytes into first_used
  from public.blog_media_storage_accounts where alias = ''primary'';
  select used_bytes into second_used
  from public.blog_media_storage_accounts where alias = ''secondary'';

  if first_used <> 80 or second_used <> 30 then
    raise exception ''storage reservations were not accounted for correctly'';
  end if;

  begin
    perform * from public.reserve_blog_media_upload(
      ''too-large.jpg'', ''image/jpeg'', 101,
      ''00000000-0000-0000-0000-000000000002'', ''{}''::uuid[]
    );
    raise exception ''expected no-capacity reservation to fail'';
  exception when sqlstate ''P0001'' then
    if sqlerrm <> ''NO_CONFIGURED_STORAGE_CAPACITY'' then
      raise;
    end if;
  end;

  if not public.cancel_blog_media_upload(first_media_id) then
    raise exception ''first reservation could not be cancelled'';
  end if;
  if not public.cancel_blog_media_upload(second_media_id) then
    raise exception ''second reservation could not be cancelled'';
  end if;

  select used_bytes into first_used
  from public.blog_media_storage_accounts where alias = ''primary'';
  select used_bytes into second_used
  from public.blog_media_storage_accounts where alias = ''secondary'';

  if first_used <> 0 or second_used <> 0 then
    raise exception ''cancelled reservations did not release capacity'';
  end if;
end;
';
reset role;

delete from public.blog_media_storage_accounts where alias in ('primary', 'secondary');

\echo 'Blog CMS RLS and multi-account B2 reservation tests passed.'
