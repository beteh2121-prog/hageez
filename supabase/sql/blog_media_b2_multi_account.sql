-- HaGeez multi-account Backblaze B2 media storage.
-- Apply only after reviewing this script against the live HaGeez database.
-- Credentials are NEVER stored in Supabase; only non-secret account metadata lives here.

begin;

create table if not exists public.blog_media_storage_accounts (
  id uuid primary key default gen_random_uuid(),
  alias text not null unique check (
    char_length(alias) between 1 and 30
    and left(alias, 1) ~ '[a-z]'
    and alias !~ '[^a-z0-9]'
  ),
  bucket_name text not null check (
    char_length(bucket_name) between 6 and 63
    and left(bucket_name, 1) ~ '[a-z0-9]'
    and right(bucket_name, 1) ~ '[a-z0-9]'
    and bucket_name !~ '[^a-z0-9.-]'
    and position('..' in bucket_name) = 0
    and left(bucket_name, 3) <> 'b2-'
    and left(bucket_name, 4) <> 'xn--'
    and left(bucket_name, 7) <> 'sthree-'
    and left(bucket_name, 13) <> 'amzn-s3-demo-'
    and right(bucket_name, 8) <> '-s3alias'
    and right(bucket_name, 7) <> '--ol-s3'
    and right(bucket_name, 5) <> '.mrap'
    and right(bucket_name, 6) <> '--x-s3'
    and right(bucket_name, 10) <> '--table-s3'
  ),
  endpoint_url text not null,
  region text not null check (
    char_length(region) between 3 and 30
    and region !~ '[^a-z0-9-]'
  ),
  capacity_bytes bigint not null check (capacity_bytes > 0),
  used_bytes bigint not null default 0
    check (used_bytes >= 0 and used_bytes <= capacity_bytes),
  priority integer not null default 100,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (bucket_name),
  constraint blog_media_storage_endpoint_region_check
    check (endpoint_url = 'https://s3.' || region || '.backblazeb2.com')
);

create index if not exists blog_media_storage_accounts_allocation_idx
  on public.blog_media_storage_accounts (enabled, priority, created_at);

alter table public.blog_media
  add column if not exists storage_account_id uuid
    references public.blog_media_storage_accounts(id) on delete restrict;

alter table public.blog_media
  add column if not exists upload_status text not null default 'ready'
    check (upload_status in ('uploading', 'ready'));

create index if not exists blog_media_storage_account_idx
  on public.blog_media (storage_account_id, upload_status);

alter table public.blog_media_storage_accounts enable row level security;

revoke all on public.blog_media_storage_accounts from public, anon, authenticated;
grant select, insert, update, delete on public.blog_media_storage_accounts to service_role;
grant select, insert, update, delete on public.blog_media to service_role;

create or replace function public.reserve_blog_media_upload(
  p_file_name text,
  p_mime_type text,
  p_size_bytes bigint,
  p_uploaded_by uuid,
  p_excluded_account_ids uuid[] default '{}'::uuid[]
)
returns table (
  media_id uuid,
  storage_account_id uuid,
  storage_alias text,
  bucket_name text,
  endpoint_url text,
  region text,
  object_key text
)
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_candidate record;
  v_account public.blog_media_storage_accounts%rowtype;
  v_media_id uuid;
  v_object_key text;
  v_extension text;
begin
  if p_size_bytes is null or p_size_bytes <= 0 or p_size_bytes > 5242880 then
    raise exception using errcode = '22023', message = 'INVALID_MEDIA_SIZE';
  end if;

  if p_uploaded_by is null or p_file_name is null or length(p_file_name) = 0
     or p_mime_type is null or p_mime_type not in ('image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif') then
    raise exception using errcode = '22023', message = 'INVALID_MEDIA_METADATA';
  end if;

  v_extension := case p_mime_type
    when 'image/jpeg' then 'jpg'
    when 'image/png' then 'png'
    when 'image/webp' then 'webp'
    when 'image/gif' then 'gif'
    when 'image/avif' then 'avif'
  end;

  -- The conditional UPDATE is the atomic capacity reservation. Concurrent
  -- uploads cannot reserve the same remaining bytes twice.
  for v_candidate in
    select a.id
    from public.blog_media_storage_accounts as a
    where a.enabled = true
      and a.capacity_bytes - a.used_bytes >= p_size_bytes
      and not (a.id = any(coalesce(p_excluded_account_ids, '{}'::uuid[])))
    order by a.priority asc, a.created_at asc, a.id asc
  loop
    update public.blog_media_storage_accounts as a
      set used_bytes = a.used_bytes + p_size_bytes,
          updated_at = pg_catalog.now()
      where a.id = v_candidate.id
        and a.enabled = true
        and a.capacity_bytes - a.used_bytes >= p_size_bytes
      returning a.* into v_account;

    if found then
      v_object_key := 'blog/' || pg_catalog.gen_random_uuid()::text || '.' || v_extension;

      insert into public.blog_media (
        object_key, file_name, mime_type, size_bytes, uploaded_by,
        storage_account_id, upload_status
      )
      values (
        v_object_key, p_file_name, p_mime_type, p_size_bytes, p_uploaded_by,
        v_account.id, 'uploading'
      )
      returning id into v_media_id;

      return query
        select v_media_id, v_account.id, v_account.alias, v_account.bucket_name,
               v_account.endpoint_url, v_account.region, v_object_key;
      return;
    end if;
  end loop;

  raise exception using errcode = 'P0001', message = 'NO_CONFIGURED_STORAGE_CAPACITY';
end;
$function$;

create or replace function public.cancel_blog_media_upload(p_media_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_account_id uuid;
  v_size_bytes bigint;
begin
  delete from public.blog_media
  where id = p_media_id and upload_status = 'uploading'
  returning storage_account_id, size_bytes
    into v_account_id, v_size_bytes;

  if not found then
    return false;
  end if;

  update public.blog_media_storage_accounts
    set used_bytes = case when used_bytes >= v_size_bytes then used_bytes - v_size_bytes else 0 end,
        updated_at = pg_catalog.now()
    where id = v_account_id;

  return true;
end;
$function$;

revoke all on function public.reserve_blog_media_upload(text, text, bigint, uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.cancel_blog_media_upload(uuid) from public, anon, authenticated;
grant execute on function public.reserve_blog_media_upload(text, text, bigint, uuid, uuid[]) to service_role;
grant execute on function public.cancel_blog_media_upload(uuid) to service_role;

commit;
),
  bucket_name text not null,
  endpoint_url text not null
    check (endpoint_url ~ '^https://s3\.[a-z0-9-]+\.backblazeb2\.com$'),
  region text not null
    check (region ~ '^[a-z0-9-]+$'),
  capacity_bytes bigint not null check (capacity_bytes > 0),
  used_bytes bigint not null default 0
    check (used_bytes >= 0 and used_bytes <= capacity_bytes),
  priority integer not null default 100,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists blog_media_storage_accounts_allocation_idx
  on public.blog_media_storage_accounts (enabled, priority, created_at);

alter table public.blog_media
  add column if not exists storage_account_id uuid
    references public.blog_media_storage_accounts(id) on delete restrict;

alter table public.blog_media
  add column if not exists upload_status text not null default 'ready'
    check (upload_status in ('uploading', 'ready'));

create index if not exists blog_media_storage_account_idx
  on public.blog_media (storage_account_id, upload_status);

alter table public.blog_media_storage_accounts enable row level security;

revoke all on public.blog_media_storage_accounts from public, anon, authenticated;
grant select, insert, update, delete on public.blog_media_storage_accounts to service_role;
grant select, insert, update, delete on public.blog_media to service_role;

create or replace function public.reserve_blog_media_upload(
  p_file_name text,
  p_mime_type text,
  p_size_bytes bigint,
  p_uploaded_by uuid,
  p_excluded_account_ids uuid[] default '{}'::uuid[]
)
returns table (
  media_id uuid,
  storage_account_id uuid,
  storage_alias text,
  bucket_name text,
  endpoint_url text,
  region text,
  object_key text
)
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_candidate record;
  v_account public.blog_media_storage_accounts%rowtype;
  v_media_id uuid;
  v_object_key text;
  v_extension text;
begin
  if p_size_bytes is null or p_size_bytes <= 0 or p_size_bytes > 5242880 then
    raise exception using errcode = '22023', message = 'INVALID_MEDIA_SIZE';
  end if;

  if p_uploaded_by is null or p_file_name is null or length(p_file_name) = 0
     or p_mime_type is null or p_mime_type not in ('image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif') then
    raise exception using errcode = '22023', message = 'INVALID_MEDIA_METADATA';
  end if;

  v_extension := case p_mime_type
    when 'image/jpeg' then 'jpg'
    when 'image/png' then 'png'
    when 'image/webp' then 'webp'
    when 'image/gif' then 'gif'
    when 'image/avif' then 'avif'
  end;

  -- The conditional UPDATE is the atomic capacity reservation. Concurrent
  -- uploads cannot reserve the same remaining bytes twice.
  for v_candidate in
    select a.id
    from public.blog_media_storage_accounts as a
    where a.enabled = true
      and a.capacity_bytes - a.used_bytes >= p_size_bytes
      and not (a.id = any(coalesce(p_excluded_account_ids, '{}'::uuid[])))
    order by a.priority asc, a.created_at asc, a.id asc
  loop
    update public.blog_media_storage_accounts as a
      set used_bytes = a.used_bytes + p_size_bytes,
          updated_at = pg_catalog.now()
      where a.id = v_candidate.id
        and a.enabled = true
        and a.capacity_bytes - a.used_bytes >= p_size_bytes
      returning a.* into v_account;

    if found then
      v_object_key := 'blog/' || pg_catalog.gen_random_uuid()::text || '.' || v_extension;

      insert into public.blog_media (
        object_key, file_name, mime_type, size_bytes, uploaded_by,
        storage_account_id, upload_status
      )
      values (
        v_object_key, p_file_name, p_mime_type, p_size_bytes, p_uploaded_by,
        v_account.id, 'uploading'
      )
      returning id into v_media_id;

      return query
        select v_media_id, v_account.id, v_account.alias, v_account.bucket_name,
               v_account.endpoint_url, v_account.region, v_object_key;
      return;
    end if;
  end loop;

  raise exception using errcode = 'P0001', message = 'NO_CONFIGURED_STORAGE_CAPACITY';
end;
$function$;

create or replace function public.cancel_blog_media_upload(p_media_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_account_id uuid;
  v_size_bytes bigint;
begin
  delete from public.blog_media
  where id = p_media_id and upload_status = 'uploading'
  returning storage_account_id, size_bytes
    into v_account_id, v_size_bytes;

  if not found then
    return false;
  end if;

  update public.blog_media_storage_accounts
    set used_bytes = case when used_bytes >= v_size_bytes then used_bytes - v_size_bytes else 0 end,
        updated_at = pg_catalog.now()
    where id = v_account_id;

  return true;
end;
$function$;

revoke all on function public.reserve_blog_media_upload(text, text, bigint, uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.cancel_blog_media_upload(uuid) from public, anon, authenticated;
grant execute on function public.reserve_blog_media_upload(text, text, bigint, uuid, uuid[]) to service_role;
grant execute on function public.cancel_blog_media_upload(uuid) to service_role;

commit;
),
  endpoint_url text not null
    check (endpoint_url ~ '^https://s3\.[a-z0-9-]+\.backblazeb2\.com$'),
  region text not null
    check (region ~ '^[a-z0-9-]+$'),
  capacity_bytes bigint not null check (capacity_bytes > 0),
  used_bytes bigint not null default 0
    check (used_bytes >= 0 and used_bytes <= capacity_bytes),
  priority integer not null default 100,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists blog_media_storage_accounts_allocation_idx
  on public.blog_media_storage_accounts (enabled, priority, created_at);

alter table public.blog_media
  add column if not exists storage_account_id uuid
    references public.blog_media_storage_accounts(id) on delete restrict;

alter table public.blog_media
  add column if not exists upload_status text not null default 'ready'
    check (upload_status in ('uploading', 'ready'));

create index if not exists blog_media_storage_account_idx
  on public.blog_media (storage_account_id, upload_status);

alter table public.blog_media_storage_accounts enable row level security;

revoke all on public.blog_media_storage_accounts from public, anon, authenticated;
grant select, insert, update, delete on public.blog_media_storage_accounts to service_role;
grant select, insert, update, delete on public.blog_media to service_role;

create or replace function public.reserve_blog_media_upload(
  p_file_name text,
  p_mime_type text,
  p_size_bytes bigint,
  p_uploaded_by uuid,
  p_excluded_account_ids uuid[] default '{}'::uuid[]
)
returns table (
  media_id uuid,
  storage_account_id uuid,
  storage_alias text,
  bucket_name text,
  endpoint_url text,
  region text,
  object_key text
)
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_candidate record;
  v_account public.blog_media_storage_accounts%rowtype;
  v_media_id uuid;
  v_object_key text;
  v_extension text;
begin
  if p_size_bytes is null or p_size_bytes <= 0 or p_size_bytes > 5242880 then
    raise exception using errcode = '22023', message = 'INVALID_MEDIA_SIZE';
  end if;

  if p_uploaded_by is null or p_file_name is null or length(p_file_name) = 0
     or p_mime_type is null or p_mime_type not in ('image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif') then
    raise exception using errcode = '22023', message = 'INVALID_MEDIA_METADATA';
  end if;

  v_extension := case p_mime_type
    when 'image/jpeg' then 'jpg'
    when 'image/png' then 'png'
    when 'image/webp' then 'webp'
    when 'image/gif' then 'gif'
    when 'image/avif' then 'avif'
  end;

  -- The conditional UPDATE is the atomic capacity reservation. Concurrent
  -- uploads cannot reserve the same remaining bytes twice.
  for v_candidate in
    select a.id
    from public.blog_media_storage_accounts as a
    where a.enabled = true
      and a.capacity_bytes - a.used_bytes >= p_size_bytes
      and not (a.id = any(coalesce(p_excluded_account_ids, '{}'::uuid[])))
    order by a.priority asc, a.created_at asc, a.id asc
  loop
    update public.blog_media_storage_accounts as a
      set used_bytes = a.used_bytes + p_size_bytes,
          updated_at = pg_catalog.now()
      where a.id = v_candidate.id
        and a.enabled = true
        and a.capacity_bytes - a.used_bytes >= p_size_bytes
      returning a.* into v_account;

    if found then
      v_object_key := 'blog/' || pg_catalog.gen_random_uuid()::text || '.' || v_extension;

      insert into public.blog_media (
        object_key, file_name, mime_type, size_bytes, uploaded_by,
        storage_account_id, upload_status
      )
      values (
        v_object_key, p_file_name, p_mime_type, p_size_bytes, p_uploaded_by,
        v_account.id, 'uploading'
      )
      returning id into v_media_id;

      return query
        select v_media_id, v_account.id, v_account.alias, v_account.bucket_name,
               v_account.endpoint_url, v_account.region, v_object_key;
      return;
    end if;
  end loop;

  raise exception using errcode = 'P0001', message = 'NO_CONFIGURED_STORAGE_CAPACITY';
end;
$function$;

create or replace function public.cancel_blog_media_upload(p_media_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_account_id uuid;
  v_size_bytes bigint;
begin
  delete from public.blog_media
  where id = p_media_id and upload_status = 'uploading'
  returning storage_account_id, size_bytes
    into v_account_id, v_size_bytes;

  if not found then
    return false;
  end if;

  update public.blog_media_storage_accounts
    set used_bytes = case when used_bytes >= v_size_bytes then used_bytes - v_size_bytes else 0 end,
        updated_at = pg_catalog.now()
    where id = v_account_id;

  return true;
end;
$function$;

revoke all on function public.reserve_blog_media_upload(text, text, bigint, uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.cancel_blog_media_upload(uuid) from public, anon, authenticated;
grant execute on function public.reserve_blog_media_upload(text, text, bigint, uuid, uuid[]) to service_role;
grant execute on function public.cancel_blog_media_upload(uuid) to service_role;

commit;
),
  bucket_name text not null,
  endpoint_url text not null
    check (endpoint_url ~ '^https://s3\.[a-z0-9-]+\.backblazeb2\.com$'),
  region text not null
    check (region ~ '^[a-z0-9-]+$'),
  capacity_bytes bigint not null check (capacity_bytes > 0),
  used_bytes bigint not null default 0
    check (used_bytes >= 0 and used_bytes <= capacity_bytes),
  priority integer not null default 100,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists blog_media_storage_accounts_allocation_idx
  on public.blog_media_storage_accounts (enabled, priority, created_at);

alter table public.blog_media
  add column if not exists storage_account_id uuid
    references public.blog_media_storage_accounts(id) on delete restrict;

alter table public.blog_media
  add column if not exists upload_status text not null default 'ready'
    check (upload_status in ('uploading', 'ready'));

create index if not exists blog_media_storage_account_idx
  on public.blog_media (storage_account_id, upload_status);

alter table public.blog_media_storage_accounts enable row level security;

revoke all on public.blog_media_storage_accounts from public, anon, authenticated;
grant select, insert, update, delete on public.blog_media_storage_accounts to service_role;
grant select, insert, update, delete on public.blog_media to service_role;

create or replace function public.reserve_blog_media_upload(
  p_file_name text,
  p_mime_type text,
  p_size_bytes bigint,
  p_uploaded_by uuid,
  p_excluded_account_ids uuid[] default '{}'::uuid[]
)
returns table (
  media_id uuid,
  storage_account_id uuid,
  storage_alias text,
  bucket_name text,
  endpoint_url text,
  region text,
  object_key text
)
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_candidate record;
  v_account public.blog_media_storage_accounts%rowtype;
  v_media_id uuid;
  v_object_key text;
  v_extension text;
begin
  if p_size_bytes is null or p_size_bytes <= 0 or p_size_bytes > 5242880 then
    raise exception using errcode = '22023', message = 'INVALID_MEDIA_SIZE';
  end if;

  if p_uploaded_by is null or p_file_name is null or length(p_file_name) = 0
     or p_mime_type is null or p_mime_type not in ('image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif') then
    raise exception using errcode = '22023', message = 'INVALID_MEDIA_METADATA';
  end if;

  v_extension := case p_mime_type
    when 'image/jpeg' then 'jpg'
    when 'image/png' then 'png'
    when 'image/webp' then 'webp'
    when 'image/gif' then 'gif'
    when 'image/avif' then 'avif'
  end;

  -- The conditional UPDATE is the atomic capacity reservation. Concurrent
  -- uploads cannot reserve the same remaining bytes twice.
  for v_candidate in
    select a.id
    from public.blog_media_storage_accounts as a
    where a.enabled = true
      and a.capacity_bytes - a.used_bytes >= p_size_bytes
      and not (a.id = any(coalesce(p_excluded_account_ids, '{}'::uuid[])))
    order by a.priority asc, a.created_at asc, a.id asc
  loop
    update public.blog_media_storage_accounts as a
      set used_bytes = a.used_bytes + p_size_bytes,
          updated_at = pg_catalog.now()
      where a.id = v_candidate.id
        and a.enabled = true
        and a.capacity_bytes - a.used_bytes >= p_size_bytes
      returning a.* into v_account;

    if found then
      v_object_key := 'blog/' || pg_catalog.gen_random_uuid()::text || '.' || v_extension;

      insert into public.blog_media (
        object_key, file_name, mime_type, size_bytes, uploaded_by,
        storage_account_id, upload_status
      )
      values (
        v_object_key, p_file_name, p_mime_type, p_size_bytes, p_uploaded_by,
        v_account.id, 'uploading'
      )
      returning id into v_media_id;

      return query
        select v_media_id, v_account.id, v_account.alias, v_account.bucket_name,
               v_account.endpoint_url, v_account.region, v_object_key;
      return;
    end if;
  end loop;

  raise exception using errcode = 'P0001', message = 'NO_CONFIGURED_STORAGE_CAPACITY';
end;
$function$;

create or replace function public.cancel_blog_media_upload(p_media_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_account_id uuid;
  v_size_bytes bigint;
begin
  delete from public.blog_media
  where id = p_media_id and upload_status = 'uploading'
  returning storage_account_id, size_bytes
    into v_account_id, v_size_bytes;

  if not found then
    return false;
  end if;

  update public.blog_media_storage_accounts
    set used_bytes = case when used_bytes >= v_size_bytes then used_bytes - v_size_bytes else 0 end,
        updated_at = pg_catalog.now()
    where id = v_account_id;

  return true;
end;
$function$;

revoke all on function public.reserve_blog_media_upload(text, text, bigint, uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.cancel_blog_media_upload(uuid) from public, anon, authenticated;
grant execute on function public.reserve_blog_media_upload(text, text, bigint, uuid, uuid[]) to service_role;
grant execute on function public.cancel_blog_media_upload(uuid) to service_role;

commit;
