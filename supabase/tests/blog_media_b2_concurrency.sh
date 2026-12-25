#!/usr/bin/env bash
set -euo pipefail

: "${PGPASSWORD:?PGPASSWORD must be set}"
PGHOST="${PGHOST:-localhost}"
PGPORT="${PGPORT:-5432}"
PGUSER="${PGUSER:-postgres}"
PGDATABASE="${PGDATABASE:-hageez_test}"
export PGHOST PGPORT PGUSER PGDATABASE

psql_cmd() {
  psql -X -q -v ON_ERROR_STOP=1 "$@"
}

tmp_dir="$(mktemp -d)"
cleanup() {
  psql_cmd -c "
    delete from public.blog_media
    where storage_account_id = (
      select id from public.blog_media_storage_accounts where alias = 'concurrency'
    );
    delete from public.blog_media_storage_accounts where alias = 'concurrency';
  " >/dev/null 2>&1 || true
  rm -rf "$tmp_dir"
}
trap cleanup EXIT

psql_cmd -c "
  insert into public.blog_media_storage_accounts (
    alias, bucket_name, endpoint_url, region, capacity_bytes, priority
  ) values (
    'concurrency', 'hageez-concurrency-test',
    'https://s3.us-east-005.backblazeb2.com', 'us-east-005', 100, 1
  );
"

pids=()
for i in $(seq 1 40); do
  (
    psql_cmd -c "
      set role service_role;
      select media_id
      from public.reserve_blog_media_upload(
        'concurrent-${i}.jpg',
        'image/jpeg',
        10,
        '00000000-0000-0000-0000-000000000002'
      );
    " >"$tmp_dir/${i}.out" 2>"$tmp_dir/${i}.err"
  ) &
  pids+=("$!")
done

successes=0
capacity_rejections=0
unexpected_failures=0
for i in $(seq 1 "${#pids[@]}"); do
  if wait "${pids[$((i - 1))]}"; then
    successes=$((successes + 1))
  elif grep -q 'NO_CONFIGURED_STORAGE_CAPACITY' "$tmp_dir/${i}.err"; then
    capacity_rejections=$((capacity_rejections + 1))
  else
    unexpected_failures=$((unexpected_failures + 1))
    echo "Unexpected concurrent reservation failure (worker $i):" >&2
    cat "$tmp_dir/${i}.err" >&2
  fi
done

ledger_and_rows="$(psql_cmd -At -c "
  select a.used_bytes || ':' || count(m.id)
  from public.blog_media_storage_accounts a
  left join public.blog_media m
    on m.storage_account_id = a.id and m.upload_status = 'uploading'
  where a.alias = 'concurrency'
  group by a.used_bytes;
")"

if [[ "$successes" -ne 10 || "$capacity_rejections" -ne 30 || "$unexpected_failures" -ne 0 ]]; then
  echo "Expected 10 reservations and 30 capacity rejections; got successes=$successes rejections=$capacity_rejections unexpected=$unexpected_failures" >&2
  exit 1
fi

if [[ "$ledger_and_rows" != "100:10" ]]; then
  echo "Capacity ledger/media rows mismatch; expected 100:10, got '$ledger_and_rows'" >&2
  exit 1
fi

echo "Concurrent reservation test passed: 40 parallel requests, 10 accepted, 30 rejected, ledger=100 bytes, rows=10."
