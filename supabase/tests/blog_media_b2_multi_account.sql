-- Exercises the B2 account registry and atomic allocation functions.
-- Included by blog_cms_rls.sql after the proposed B2 schema has been applied
-- to this isolated CI database.

set role anon;
do language plpgsql '
begin
  if has_table_privilege(current_user, ''public.blog_media_storage_accounts'', ''select'') then
    raise exception ''anon unexpectedly has SELECT privilege on B2 storage account metadata'';
  end if;
  if has_table_privilege(current_user, ''public.blog_media'', ''insert'')
     or has_table_privilege(current_user, ''public.blog_media'', ''update'')
     or has_table_privilege(current_user, ''public.blog_media'', ''delete'') then
    raise exception ''anon unexpectedly has write privileges on B2 media metadata'';
  end if;
end;
';
reset role;

set role authenticated;
do language plpgsql '
begin
  if has_table_privilege(current_user, ''public.blog_media_storage_accounts'', ''select'') then
    raise exception ''authenticated unexpectedly has SELECT privilege on B2 storage account metadata'';
  end if;
  if has_table_privilege(current_user, ''public.blog_media'', ''insert'')
     or has_table_privilege(current_user, ''public.blog_media'', ''delete'')
     or has_column_privilege(current_user, ''public.blog_media'', ''object_key'', ''update'')
     or has_column_privilege(current_user, ''public.blog_media'', ''storage_account_id'', ''update'')
     or has_column_privilege(current_user, ''public.blog_media'', ''size_bytes'', ''update'') then
    raise exception ''authenticated unexpectedly has write access to B2 storage accounting fields'';
  end if;
  if not has_column_privilege(current_user, ''public.blog_media'', ''alt_text'', ''update'')
     or not has_column_privilege(current_user, ''public.blog_media'', ''caption'', ''update'') then
    raise exception ''authenticated must retain update access to descriptive media fields'';
  end if;
end;
';
reset role;

grant usage on schema public to service_role;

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
  reconciliation_media_id uuid;
  reconciliation_alias text;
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

  if public.cancel_blog_media_upload(first_media_id) then
    raise exception ''cancelling an already-released reservation must return false'';
  end if;

  -- A corrupt/under-counted ledger must fail closed and roll back the row delete.
  insert into public.blog_media (
    object_key, file_name, mime_type, size_bytes, uploaded_by,
    storage_account_id, upload_status
  )
  select ''blog/ledger-underflow-test.jpg'', ''ledger-test.jpg'', ''image/jpeg'', 10,
         ''00000000-0000-0000-0000-000000000002'', id, ''uploading''
  from public.blog_media_storage_accounts where alias = ''primary'';

  begin
    perform public.cancel_blog_media_upload(
      (select id from public.blog_media where object_key = ''blog/ledger-underflow-test.jpg'')
    );
    raise exception ''expected ledger underflow to fail closed'';
  exception when sqlstate ''P0001'' then
    if sqlerrm <> ''BLOG_MEDIA_STORAGE_LEDGER_UNDERFLOW'' then
      raise;
    end if;
  end;

  if not exists (select 1 from public.blog_media where object_key = ''blog/ledger-underflow-test.jpg'') then
    raise exception ''ledger underflow must roll back the media-row deletion'';
  end if;
  delete from public.blog_media where object_key = ''blog/ledger-underflow-test.jpg'';

  -- A stale ambiguous upload with an existing B2 object is finalized without
  -- releasing its reserved capacity.
  select r.media_id into reconciliation_media_id
  from public.reserve_blog_media_upload(
    ''reconcile-present.jpg'', ''image/jpeg'', 12,
    ''00000000-0000-0000-0000-000000000002'', ''{}''::uuid[]
  ) as r;

  update public.blog_media
    set created_at = now() - interval ''1 hour''
    where id = reconciliation_media_id;

  select c.storage_alias into reconciliation_alias
  from public.claim_blog_media_upload_reconciliation(900, 25) as c
  where c.media_id = reconciliation_media_id;

  if reconciliation_alias <> ''primary'' then
    raise exception ''stale upload was not claimed for reconciliation'';
  end if;

  if not public.finalize_blog_media_reconciliation(reconciliation_media_id) then
    raise exception ''confirmed existing object could not be finalized'';
  end if;

  if not exists (
    select 1 from public.blog_media
    where id = reconciliation_media_id
      and upload_status = ''ready''
      and public_url = ''/api/blog-media/'' || reconciliation_media_id::text
  ) then
    raise exception ''reconciliation did not mark the media record ready'';
  end if;

  select used_bytes into first_used
  from public.blog_media_storage_accounts where alias = ''primary'';
  if first_used <> 12 then
    raise exception ''finalizing an existing object must retain its capacity reservation'';
  end if;

  delete from public.blog_media where id = reconciliation_media_id;
  update public.blog_media_storage_accounts
    set used_bytes = used_bytes - 12
    where alias = ''primary'' and used_bytes >= 12;

  -- A confirmed-absent object may be released after its row is leased as
  -- reconciling; this exercises the SQL transition used by the 404 recovery branch.
  select r.media_id into reconciliation_media_id
  from public.reserve_blog_media_upload(
    ''reconcile-absent.jpg'', ''image/jpeg'', 7,
    ''00000000-0000-0000-0000-000000000002'', ''{}''::uuid[]
  ) as r;

  update public.blog_media
    set created_at = now() - interval ''1 hour''
    where id = reconciliation_media_id;

  perform c.media_id
  from public.claim_blog_media_upload_reconciliation(900, 25) as c
  where c.media_id = reconciliation_media_id;

  if not exists (
    select 1 from public.blog_media
    where id = reconciliation_media_id and upload_status = ''reconciling''
  ) then
    raise exception ''stale absent-object fixture was not claimed for reconciliation'';
  end if;

  if not public.cancel_blog_media_upload(reconciliation_media_id) then
    raise exception ''reconciling upload reservation could not be released after confirmed absence'';
  end if;

  if exists (select 1 from public.blog_media where id = reconciliation_media_id) then
    raise exception ''cancelled reconciling media row should be removed'';
  end if;

  if public.cancel_blog_media_upload(reconciliation_media_id) then
    raise exception ''reconciling reservation must not be released twice'';
  end if;

  select used_bytes into first_used
  from public.blog_media_storage_accounts where alias = ''primary'';
  if first_used <> 0 then
    raise exception ''reconciling cancellation did not release exactly its reservation'';
  end if;
end;
';
reset role;

delete from public.blog_media_storage_accounts where alias in ('primary', 'secondary');
