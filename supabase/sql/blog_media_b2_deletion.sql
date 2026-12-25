-- Safe, reference-aware B2 media deletion.
-- The media row remains as a tombstone after object versions are removed so
-- old media URLs cannot be reintroduced into future posts or revisions.

begin;

alter table public.blog_media
  drop constraint if exists blog_media_upload_status_check;
alter table public.blog_media
  add constraint blog_media_upload_status_check
    check (upload_status in ('uploading', 'reconciling', 'ready', 'deleting', 'deleted'));

create or replace function public.prevent_deleted_blog_media_references()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_media record;
  v_document text := pg_catalog.to_jsonb(new)::text;
begin
  -- Lock every media row referenced by the new document. This serializes a
  -- post/revision write against begin_blog_media_deletion(): either the write
  -- commits first and deletion sees the reference, or deletion marks the row
  -- first and this trigger rejects the new reference.
  for v_media in
    select m.id, m.public_url, m.upload_status
    from public.blog_media as m
    where pg_catalog.strpos(v_document, m.id::text) > 0
       or (m.public_url is not null and pg_catalog.strpos(v_document, m.public_url) > 0)
    order by m.id
    for share
  loop
    if v_media.upload_status in ('deleting', 'deleted') then
      raise exception using errcode = '23514',
        message = 'BLOG_MEDIA_ALREADY_DELETING_OR_DELETED';
    end if;
  end loop;
  return new;
end;
$function$;

revoke all on function public.prevent_deleted_blog_media_references() from public, anon, authenticated;

drop trigger if exists blog_posts_prevent_deleted_media_reference on public.blog_posts;
create trigger blog_posts_prevent_deleted_media_reference
  before insert or update of content, featured_image_url, social_image_url
  on public.blog_posts
  for each row execute function public.prevent_deleted_blog_media_references();

drop trigger if exists blog_revisions_prevent_deleted_media_reference on public.blog_revisions;
create trigger blog_revisions_prevent_deleted_media_reference
  before insert or update of snapshot
  on public.blog_revisions
  for each row execute function public.prevent_deleted_blog_media_references();

create or replace function public.begin_blog_media_deletion(p_media_id uuid)
returns table (
  media_id uuid,
  storage_account_id uuid,
  storage_alias text,
  bucket_name text,
  endpoint_url text,
  region text,
  object_key text,
  size_bytes bigint
)
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_media public.blog_media%rowtype;
  v_account public.blog_media_storage_accounts%rowtype;
begin
  select * into v_media
  from public.blog_media
  where id = p_media_id
  for update;

  if not found or v_media.upload_status = 'deleted' then
    return;
  end if;

  if v_media.upload_status not in ('ready', 'deleting') then
    raise exception using errcode = '55000', message = 'BLOG_MEDIA_NOT_READY_FOR_DELETION';
  end if;

  if v_media.upload_status = 'ready' then
    if exists (
      select 1
      from public.blog_posts as p
      where (v_media.public_url is not null and (
          p.featured_image_url = v_media.public_url
          or p.social_image_url = v_media.public_url
          or pg_catalog.strpos(p.content::text, v_media.public_url) > 0
        ))
        or pg_catalog.strpos(p.content::text, v_media.id::text) > 0
    ) or exists (
      select 1
      from public.blog_revisions as r
      where (v_media.public_url is not null
        and pg_catalog.strpos(r.snapshot::text, v_media.public_url) > 0)
        or pg_catalog.strpos(r.snapshot::text, v_media.id::text) > 0
    ) then
      raise exception using errcode = '23503', message = 'BLOG_MEDIA_STILL_REFERENCED';
    end if;

    -- The row lock above makes this transition an exclusive deletion claim.
    update public.blog_media
      set upload_status = 'deleting',
          reconciliation_started_at = pg_catalog.now()
      where id = p_media_id
      returning * into v_media;
  elsif v_media.reconciliation_started_at is not null
     and v_media.reconciliation_started_at > pg_catalog.now() - interval '30 minutes' then
    -- Another request owns the active deletion lease (30-minute safety window). Do not let concurrent
    -- requests delete the same object versions or race ledger finalization.
    return;
  else
    -- Resume a stale/abandoned deletion claim after the lease expires.
    update public.blog_media
      set reconciliation_started_at = pg_catalog.now()
      where id = p_media_id
      returning * into v_media;
  end if;

  select * into v_account
  from public.blog_media_storage_accounts
  where id = v_media.storage_account_id;

  if not found then
    raise exception using errcode = '23503', message = 'BLOG_MEDIA_STORAGE_ACCOUNT_MISSING';
  end if;

  return query select v_media.id, v_account.id, v_account.alias,
    v_account.bucket_name, v_account.endpoint_url, v_account.region,
    v_media.object_key, v_media.size_bytes;
end;
$function$;

create or replace function public.finalize_blog_media_deletion(p_media_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_account_id uuid;
  v_size_bytes bigint;
begin
  select storage_account_id, size_bytes
    into v_account_id, v_size_bytes
  from public.blog_media
  where id = p_media_id and upload_status = 'deleting'
  for update;

  if not found then
    return false;
  end if;

  update public.blog_media_storage_accounts
    set used_bytes = used_bytes - v_size_bytes,
        updated_at = pg_catalog.now()
    where id = v_account_id
      and used_bytes >= v_size_bytes;

  if not found then
    raise exception using errcode = 'P0001', message = 'BLOG_MEDIA_STORAGE_LEDGER_UNDERFLOW';
  end if;

  update public.blog_media
    set upload_status = 'deleted',
        reconciliation_started_at = null
    where id = p_media_id and upload_status = 'deleting';

  return found;
end;
$function$;

revoke all on function public.begin_blog_media_deletion(uuid) from public, anon, authenticated;
revoke all on function public.finalize_blog_media_deletion(uuid) from public, anon, authenticated;
grant execute on function public.begin_blog_media_deletion(uuid) to service_role;
grant execute on function public.finalize_blog_media_deletion(uuid) to service_role;

commit;
