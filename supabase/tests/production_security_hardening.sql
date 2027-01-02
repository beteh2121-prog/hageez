-- Isolated regression tests for production_security_hardening_proposal.sql.
-- Included by blog_cms_rls.sql in the disposable PostgreSQL CI database.
\set ON_ERROR_STOP on

-- Extend the shared profile fixture to mirror the production columns and grants.
alter table public.profiles
  add column full_name text,
  add column avatar_url text,
  add column email text;

alter table public.profiles enable row level security;
grant insert, update on public.profiles to anon, authenticated;
-- UPDATE ... WHERE id also requires SELECT on the predicate column.
-- Production service_role already has table-wide SELECT; mirror that fixture grant.
grant select, insert, update on public.profiles to service_role;

create policy "Fixture users read own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = id);
create policy "Users update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id);

-- Model the existing Supabase Auth signup trigger so the proposal verifies
-- that direct client INSERT revocation does not break Auth-managed creation.
alter table public.profiles alter column role set default 'customer';
create table auth.users (
  id uuid primary key,
  email text,
  raw_user_meta_data jsonb not null default '{}'::jsonb
);
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $handle_new_user$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$handle_new_user$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Minimal production-shaped catalog and analytics fixtures.
create table public.kdp_books (
  id uuid primary key,
  title text not null,
  asin text,
  author text,
  cover_image_url text,
  created_at timestamptz not null default now(),
  is_featured boolean not null default false,
  is_published boolean not null default false
);
create table public.affiliate_clicks (
  id uuid primary key,
  book_id uuid references public.kdp_books(id),
  user_id uuid,
  session_id uuid,
  clicked_at timestamptz not null default now()
);
create table public.merch (
  id uuid primary key,
  title text not null,
  price_cents integer not null default 0,
  images jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  status text not null,
  created_at timestamptz not null default now()
);
create table public.downloads (
  id uuid primary key,
  title text not null,
  price_cents integer not null default 0,
  preview_url text,
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.kdp_books enable row level security;
alter table public.affiliate_clicks enable row level security;
alter table public.merch enable row level security;
alter table public.downloads enable row level security;

grant select on public.kdp_books, public.affiliate_clicks,
  public.merch, public.downloads to anon, authenticated;
grant select on public.kdp_books, public.affiliate_clicks,
  public.merch, public.downloads to service_role;

create policy "Fixture public published books"
  on public.kdp_books for select to anon, authenticated
  using (is_published);
create policy "Fixture admin all books"
  on public.kdp_books for all to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));
create policy "Fixture admin read affiliate clicks"
  on public.affiliate_clicks for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));
create policy "Fixture users read own clicks"
  on public.affiliate_clicks for select to authenticated
  using (auth.uid() = user_id);
create policy "Fixture public active merch"
  on public.merch for select to anon, authenticated
  using (status = 'active');
create policy "Fixture admin all merch"
  on public.merch for all to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));
create policy "Fixture public downloads"
  on public.downloads for select to anon, authenticated
  using (true);
create policy "Fixture admin all downloads"
  on public.downloads for all to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));

insert into public.kdp_books (id, title, asin, author, is_featured, is_published) values
  ('20000000-0000-0000-0000-000000000001', 'Published featured book', 'ASIN-PUB', 'Author', true, true),
  ('20000000-0000-0000-0000-000000000002', 'Draft featured book', 'ASIN-DRAFT', 'Author', true, false),
  ('20000000-0000-0000-0000-000000000003', 'Published non-featured book', 'ASIN-NONFEATURED', 'Author', false, true);

insert into public.affiliate_clicks (id, book_id, user_id, session_id) values
  ('30000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-000000000001',
   '40000000-0000-0000-0000-000000000001');

insert into public.merch (id, title, featured, status) values
  ('50000000-0000-0000-0000-000000000001', 'Active featured merch', true, 'active'),
  ('50000000-0000-0000-0000-000000000002', 'Inactive featured merch', true, 'inactive');
insert into public.downloads (id, title, featured) values
  ('60000000-0000-0000-0000-000000000001', 'Featured download', true);

-- Start with owner-rights views to model the production configuration.
create view public.affiliate_stats as
select b.id, b.title, b.asin, b.author,
       count(ac.id) as total_clicks,
       count(ac.id) filter (where ac.clicked_at > now() - interval '7 days') as clicks_7d,
       count(ac.id) filter (where ac.clicked_at > now() - interval '30 days') as clicks_30d,
       count(distinct ac.session_id) as unique_sessions
from public.kdp_books b
left join public.affiliate_clicks ac on ac.book_id = b.id
group by b.id, b.title, b.asin, b.author;

create view public.featured_content as
select 'merch'::text as type, m.id, m.title, m.price_cents as price,
       (m.images -> 0) ->> 'url'::text as image,
       null::text as asin, m.created_at
from public.merch m where m.featured = true and m.status = 'active'
union all
select 'download'::text, d.id, d.title, d.price_cents, d.preview_url,
       null::text, d.created_at
from public.downloads d where d.featured = true
union all
select 'book'::text, b.id, b.title, 0, b.cover_image_url,
       b.asin, b.created_at
from public.kdp_books b where b.is_featured = true and b.is_published = true;

-- Mirror the broad current production view ACLs before applying the proposal.
grant all privileges on public.affiliate_stats, public.featured_content
  to anon, authenticated, service_role;

-- Apply the proposed hardening only to this disposable fixture.
\i supabase/sql/production_security_hardening_proposal.sql

-- Auth-managed signup must still create a customer profile and map full_name.
insert into auth.users (id, email, raw_user_meta_data)
values (
  '00000000-0000-0000-0000-000000000005',
  'signup-trigger@example.test',
  '{"full_name":"Trigger Signup"}'::jsonb
);
do $signup_trigger$
begin
  if not exists (
    select 1 from public.profiles
    where id = '00000000-0000-0000-0000-000000000005'
      and email = 'signup-trigger@example.test'
      and full_name = 'Trigger Signup'
      and role = 'customer'
  ) then
    raise exception 'Auth signup trigger did not create the expected customer profile';
  end if;
  if not exists (
    select 1 from pg_proc p
    where p.oid = 'public.handle_new_user()'::regprocedure
      and p.proconfig @> array['search_path=""']
  ) then
    raise exception 'Auth signup trigger search_path is not pinned empty';
  end if;
end;
$signup_trigger$;

-- Client profile INSERT and broad UPDATE grants must be gone; only allowed
-- profile UPDATE columns remain. The auth.users SECURITY DEFINER trigger is
-- the supported client-signup creation path and is not a direct client INSERT.
do $profile_privileges$
begin
  if has_table_privilege('anon', 'public.profiles', 'INSERT')
    or has_table_privilege('authenticated', 'public.profiles', 'INSERT') then
    raise exception 'client profile INSERT privilege remains';
  end if;
  if has_table_privilege('anon', 'public.profiles', 'UPDATE')
    or has_table_privilege('authenticated', 'public.profiles', 'UPDATE') then
    raise exception 'broad profile UPDATE privilege remains';
  end if;
  if not has_column_privilege('authenticated', 'public.profiles', 'full_name', 'UPDATE')
    or not has_column_privilege('authenticated', 'public.profiles', 'avatar_url', 'UPDATE') then
    raise exception 'allowed profile columns are not updateable';
  end if;
  if has_column_privilege('authenticated', 'public.profiles', 'role', 'UPDATE')
    or has_column_privilege('authenticated', 'public.profiles', 'email', 'UPDATE') then
    raise exception 'sensitive profile column remains updateable';
  end if;
  if has_table_privilege('anon', 'public.affiliate_stats', 'SELECT') then
    raise exception 'anon retains affiliate_stats SELECT';
  end if;
  if not has_table_privilege('authenticated', 'public.affiliate_stats', 'SELECT')
    or not has_table_privilege('service_role', 'public.affiliate_stats', 'SELECT') then
    raise exception 'authorized affiliate_stats SELECT access was removed';
  end if;
  if not has_table_privilege('anon', 'public.featured_content', 'SELECT')
    or not has_table_privilege('authenticated', 'public.featured_content', 'SELECT')
    or not has_table_privilege('service_role', 'public.featured_content', 'SELECT') then
    raise exception 'featured_content public/read access was removed';
  end if;
end;
$profile_privileges$;

-- Neither view should retain DML/maintenance privileges for client or service roles.
do $view_privileges$
declare
  role_name text;
  view_name text;
  privilege_name text;
begin
  foreach role_name in array array['anon', 'authenticated', 'service_role'] loop
    foreach view_name in array array['public.affiliate_stats', 'public.featured_content'] loop
      foreach privilege_name in array array['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'] loop
        if has_table_privilege(role_name, view_name, privilege_name) then
          raise exception '% retains % on %', role_name, privilege_name, view_name;
        end if;
      end loop;
    end loop;
  end loop;
end;
$view_privileges$;

-- Anonymous clients retain no profile INSERT or UPDATE path.
set role anon;
do $profile_anon$
begin
  begin
    insert into public.profiles (id, role, email)
    values ('00000000-0000-0000-0000-000000000004', 'admin', 'anon-insert@example.test');
    raise exception 'anon unexpectedly inserted a profile';
  exception when insufficient_privilege then
    null;
  end;
  begin
    update public.profiles set role = 'admin'
      where id = '00000000-0000-0000-0000-000000000001';
    if found then
      raise exception 'anon unexpectedly updated a profile';
    end if;
  exception when insufficient_privilege then
    null;
  end;
end;
$profile_anon$;
reset role;

do $profile_anon_postcondition$
begin
  if (select role from public.profiles
      where id = '00000000-0000-0000-0000-000000000001') <> 'customer' then
    raise exception 'anon changed the customer profile role';
  end if;
end;
$profile_anon_postcondition$;

-- Customer cannot directly insert profiles; signup uses the auth.users trigger.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
do $profile_customer_insert$
begin
  begin
    insert into public.profiles (id, role, email)
    values ('00000000-0000-0000-0000-000000000004', 'admin', 'client-insert@example.test');
    raise exception 'customer unexpectedly inserted a profile';
  exception when insufficient_privilege then
    null;
  end;
end;
$profile_customer_insert$;
reset role;

-- Customer can edit their own ordinary profile fields, but cannot change role/email.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false);
do $profile_customer$
begin
  update public.profiles set full_name = 'Customer updated' where id = auth.uid();
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and full_name = 'Customer updated'
  ) then
    raise exception 'customer could not update allowed profile field';
  end if;
  update public.profiles set avatar_url = 'https://example.test/avatar.png'
    where id = auth.uid();
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and avatar_url = 'https://example.test/avatar.png'
  ) then
    raise exception 'customer could not update allowed avatar_url field';
  end if;
  begin
    update public.profiles set role = 'admin' where id = auth.uid();
    raise exception 'customer unexpectedly updated role';
  exception when insufficient_privilege then
    null;
  end;
  begin
    update public.profiles set email = 'changed@example.org' where id = auth.uid();
    raise exception 'customer unexpectedly updated email';
  exception when insufficient_privilege then
    null;
  end;
  update public.profiles set full_name = 'Other user tamper'
    where id = '00000000-0000-0000-0000-000000000002';
  if found then
    raise exception 'customer updated another profile';
  end if;
  if (select count(*) from public.affiliate_stats) <> 0 then
    raise exception 'customer can read affiliate aggregates';
  end if;
  if (select count(*) from public.featured_content) <> 3 then
    raise exception 'customer featured-content visibility changed unexpectedly';
  end if;
end;
$profile_customer$;
reset role;

-- Editors must not gain analytics access and cannot promote themselves.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false);
do $profile_editor$
begin
  begin
    update public.profiles set role = 'admin' where id = auth.uid();
    raise exception 'editor unexpectedly updated role';
  exception when insufficient_privilege then
    null;
  end;
  if (select count(*) from public.affiliate_stats) <> 0 then
    raise exception 'editor can read affiliate aggregates';
  end if;
  if (select count(*) from public.featured_content) <> 3 then
    raise exception 'editor featured-content visibility differs from public source policies';
  end if;
end;
$profile_editor$;
reset role;

-- Admin sees the unchanged aggregate contract and its expected values.
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', false);
do $profile_admin$
declare
  stats record;
begin
  select * into stats from public.affiliate_stats
  where id = '20000000-0000-0000-0000-000000000001';
  if stats.total_clicks <> 1 or stats.clicks_7d <> 1
    or stats.clicks_30d <> 1 or stats.unique_sessions <> 1 then
    raise exception 'admin aggregate values or output contract are incorrect';
  end if;
  if (select count(*) from public.featured_content) <> 3 then
    raise exception 'admin featured-content visibility changed unexpectedly';
  end if;
  begin
    update public.profiles set role = 'customer' where id = auth.uid();
    raise exception 'authenticated admin unexpectedly changed their role';
  exception when insufficient_privilege then
    null;
  end;
end;
$profile_admin$;
reset role;

-- The trusted service role retains profile INSERT/administration and aggregate access.
set role service_role;
do $profile_service$
begin
  insert into public.profiles (id, role, email)
  values ('00000000-0000-0000-0000-000000000004', 'customer', 'service-created@example.test');
  if not exists (select 1 from public.profiles where id = '00000000-0000-0000-0000-000000000004') then
    raise exception 'service_role profile INSERT was removed';
  end if;
  update public.profiles set role = 'admin'
    where id = '00000000-0000-0000-0000-000000000001';
  if not found then
    raise exception 'service_role profile administration was removed';
  end if;
  if (select count(*) from public.affiliate_stats) <> 3 then
    raise exception 'service_role cannot read affiliate aggregates';
  end if;
  if (select count(*) from public.featured_content) <> 3 then
    raise exception 'service_role featured-content access changed unexpectedly';
  end if;
end;
$profile_service$;
reset role;

-- Invoker rights must preserve source-table public RLS for featured content.
set role anon;
do $featured_public$
begin
  if (select count(*) from public.featured_content) <> 3 then
    raise exception 'anon featured content does not match public source policies';
  end if;
  if exists (
    select 1 from public.featured_content
    where id in (
      '50000000-0000-0000-0000-000000000002',
      '20000000-0000-0000-0000-000000000002',
      '20000000-0000-0000-0000-000000000003'
    )
  ) then
    raise exception 'inactive merchandise, unpublished book, or non-featured book leaked';
  end if;
end;
$featured_public$;
reset role;

do $$
begin
  if not (
    select reloptions @> array['security_invoker=true']
    from pg_class where oid = 'public.affiliate_stats'::regclass
  ) then
    raise exception 'affiliate_stats is not security_invoker';
  end if;
  if not (
    select reloptions @> array['security_invoker=true']
    from pg_class where oid = 'public.featured_content'::regclass
  ) then
    raise exception 'featured_content is not security_invoker';
  end if;
end;
$$;

\echo 'Production security hardening regression tests passed.'
