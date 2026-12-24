-- HaGeez Supabase keep-alive RPC.
-- Read-only: returns a constant and does not access or modify application data.
-- The anon role is the only API role granted EXECUTE.

create or replace function public.hageez_keepalive()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select true;
$$;

revoke all on function public.hageez_keepalive() from public;
revoke all on function public.hageez_keepalive() from anon;
revoke all on function public.hageez_keepalive() from authenticated;
revoke all on function public.hageez_keepalive() from service_role;

grant execute on function public.hageez_keepalive() to anon;
