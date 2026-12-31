-- Test-only Supabase primitives for the disposable local browser environment.
-- This file is never a production migration and is not linked to either hosted project.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'customer'
    check (role in ('customer', 'editor', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant usage on schema public, auth to authenticated;
grant execute on function auth.uid() to authenticated;
grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;

create policy "Users can read their own local E2E profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create or replace function public.is_blog_editor()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $function$
  select exists (
    select 1
    from public.profiles as p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'editor')
  );
$function$;

revoke all on function public.is_blog_editor() from public, anon;
grant execute on function public.is_blog_editor() to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name'
  )
  on conflict (id) do nothing;
  return new;
end;
$function$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
