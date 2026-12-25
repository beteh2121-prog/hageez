-- Reference-aware B2 media deletion and exact ledger-release tests.
grant select, insert, update, delete on public.blog_posts, public.blog_revisions to service_role;
insert into public.blog_media_storage_accounts (
  alias, bucket_name, endpoint_url, region, capacity_bytes, priority
) values (
  'deletion', 'hageez-deletion-test',
  'https://s3.us-east-005.backblazeb2.com', 'us-east-005', 100, 1
);

set role service_role;
do $$
declare
  media_id uuid;
  media_url text;
  reserved_bytes bigint;
begin
  select r.media_id into media_id
  from public.reserve_blog_media_upload(
    'deletion-test.jpg', 'image/jpeg', 11,
    '00000000-0000-0000-0000-000000000002', '{}'::uuid[]
  ) as r;

  media_url := '/api/blog-media/' || media_id::text;
  update public.blog_media
    set upload_status = 'ready', public_url = media_url
    where id = media_id;

  -- A featured-image reference blocks deletion.
  insert into public.blog_posts (title, slug, featured_image_url)
  values ('Media reference test', 'media-reference-test', media_url);

  begin
    perform * from public.begin_blog_media_deletion(media_id);
    raise exception 'referenced media unexpectedly entered deletion';
  exception when sqlstate '23503' then
    if sqlerrm <> 'BLOG_MEDIA_STILL_REFERENCED' then raise; end if;
  end;

  delete from public.blog_posts where slug = 'media-reference-test';

  -- Historical revision snapshots also block deletion.
  insert into public.blog_revisions (post_id, revision_number, snapshot)
  values (
    '10000000-0000-0000-0000-000000000001',
    991,
    jsonb_build_object('featured_image_url', media_url, 'media_id', media_id::text)
  );

  begin
    perform * from public.begin_blog_media_deletion(media_id);
    raise exception 'media referenced by a revision unexpectedly entered deletion';
  exception when sqlstate '23503' then
    if sqlerrm <> 'BLOG_MEDIA_STILL_REFERENCED' then raise; end if;
  end;

  delete from public.blog_revisions
  where post_id = '10000000-0000-0000-0000-000000000001'
    and revision_number = 991;

  perform * from public.begin_blog_media_deletion(media_id);
  if not exists (
    select 1 from public.blog_media
    where id = media_id and upload_status = 'deleting'
  ) then
    raise exception 'unreferenced media was not moved into deleting state';
  end if;

  -- A second request cannot acquire the same active deletion lease.
  if exists (select 1 from public.begin_blog_media_deletion(media_id)) then
    raise exception 'a concurrent deletion request acquired an active lease';
  end if;

  -- An abandoned claim becomes retryable after its 30-minute lease expires.
  update public.blog_media
    set reconciliation_started_at = now() - interval '31 minutes'
    where id = media_id;
  if not exists (select 1 from public.begin_blog_media_deletion(media_id)) then
    raise exception 'an expired deletion lease could not be reclaimed';
  end if;

  -- A new article/revision cannot race a deletion after the deletion lease.
  begin
    insert into public.blog_posts (title, slug, featured_image_url)
    values ('Late media reference', 'late-media-reference', media_url);
    raise exception 'new reference to deleting media unexpectedly succeeded';
  exception when check_violation then
    if sqlerrm <> 'BLOG_MEDIA_ALREADY_DELETING_OR_DELETED' then raise; end if;
  end;

  if not public.finalize_blog_media_deletion(media_id) then
    raise exception 'verified deletion could not finalize';
  end if;

  if public.finalize_blog_media_deletion(media_id) then
    raise exception 'a second finalization unexpectedly released capacity again';
  end if;

  select used_bytes into reserved_bytes
  from public.blog_media_storage_accounts where alias = 'deletion';
  if reserved_bytes <> 0 then
    raise exception 'storage capacity was not released exactly once';
  end if;

  if not exists (
    select 1 from public.blog_media where id = media_id and upload_status = 'deleted'
  ) then
    raise exception 'deleted media tombstone was not retained';
  end if;

  -- Tombstones prevent stale IDs/URLs from being reintroduced in later content.
  begin
    insert into public.blog_posts (title, slug, content)
    values ('Tombstone reference', 'tombstone-reference',
      jsonb_build_array(jsonb_build_object('mediaId', media_id::text, 'url', media_url)));
    raise exception 'reference to deleted media unexpectedly succeeded';
  exception when check_violation then
    if sqlerrm <> 'BLOG_MEDIA_ALREADY_DELETING_OR_DELETED' then raise; end if;
  end;

  delete from public.blog_posts where slug = 'tombstone-reference';
  delete from public.blog_media where id = media_id;
end;
$$;
reset role;

delete from public.blog_media_storage_accounts where alias = 'deletion';
