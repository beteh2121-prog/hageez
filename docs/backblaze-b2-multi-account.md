# HaGeez Backblaze B2 multi-account media storage

This document describes the proposed B2 setup for HaGeez. It does not authorize a production database migration, Cloudflare secret change, merge, or deployment.

## Architecture

- HaGeez uploads images through its authenticated Next.js API route.
- Supabase stores non-secret B2 account metadata and an atomic byte-reservation ledger.
- Each B2 account uses a private bucket and a bucket-restricted B2 application key.
- The account alias selects two Cloudflare Worker secrets:
  - `B2_<ALIAS>_KEY_ID`
  - `B2_<ALIAS>_APPLICATION_KEY`
- The Worker signs S3-compatible requests with AWS Signature Version 4 and performs uploads/downloads directly against the account's regional B2 endpoint.
- Every media item stores its own `storage_account_id` and object key. Its public HaGeez URL is stable: `/api/blog-media/<media-uuid>`.
- The image route checks the authoritative Supabase media registry before serving a cached response. This prevents a stale regional cache entry from bypassing a deleted-media tombstone. Cache behavior on the current `workers.dev` deployment remains unverified; see the cache limitation below.
- No public B2 bucket is required. B2 credentials are never stored in Supabase, source control, or browser code.

## Adding a B2 account

For each account you want HaGeez to use:

1. Create a private B2 bucket dedicated to HaGeez blog images.
2. Create a standard application key restricted to that bucket (and, if desired, the `blog/` object-key prefix). Do not use the master application key. For the complete upload/read/reconciliation/deletion workflow, grant the capabilities `readFiles`, `writeFiles`, `deleteFiles`, and `listAllBucketNames`. Backblaze requires `listAllBucketNames` for List Object Versions even with a bucket-restricted key, and documents that permanent version deletion needs both `deleteFiles` and `writeFiles`. If these capabilities are not present, deletion/reconciliation fails closed and capacity remains reserved.
3. Record the bucket's exact S3 endpoint and region from the B2 console. The endpoint must match `https://s3.<region>.backblazeb2.com`.
4. Use a globally unique B2 bucket name (Backblaze bucket names are unique across accounts), and keep one dedicated bucket per registered B2 account.
5. Add the two Worker secrets for the account alias. For alias `primary`, the names are:
   - `B2_PRIMARY_KEY_ID`
   - `B2_PRIMARY_APPLICATION_KEY`
6. Insert one non-secret account row into `public.blog_media_storage_accounts` in the HaGeez Supabase project.

Example SQL (replace every placeholder with the real values from that account):

```sql
insert into public.blog_media_storage_accounts (
  alias,
  bucket_name,
  endpoint_url,
  region,
  capacity_bytes,
  priority,
  enabled
) values (
  'primary',
  'YOUR_PRIVATE_BUCKET_NAME',
  'https://s3.YOUR_REGION.backblazeb2.com',
  'YOUR_REGION',
  9000000000,
  10,
  true
);
```

For a second account, repeat the process with a different alias such as `secondary`, a different bucket, the matching endpoint/region, and secrets named `B2_SECONDARY_KEY_ID` and `B2_SECONDARY_APPLICATION_KEY`. More aliases can be added without changing application code, provided their aliases meet the database rule and matching Worker secrets are added.

## Capacity and automatic failover

- `capacity_bytes` is HaGeez's own conservative allocation limit for the registered bucket. It is not a live reading of the entire Backblaze account.
- Backblaze's free storage allowance is account-level, not a separate allowance for every bucket. To make this ledger a safe approximation, dedicate the entire B2 account to HaGeez and use one registered bucket in that account. Do not put unrelated files or additional untracked buckets in the same account if you rely on the configured capacity cap to stay within the free allowance.
- `used_bytes` is maintained atomically by the Supabase reservation functions. It counts files uploaded through HaGeez.
- Keep each bucket dedicated to HaGeez. If it already contains other files, include that usage in the initial `used_bytes` value before enabling uploads.
- Set the application capacity below the actual free allowance you intend to stay within, leaving a safety margin. Do not assume the app's ledger sees files uploaded outside HaGeez.
- Uploads use accounts in ascending `priority` order. If B2 explicitly rejects an upload, HaGeez releases that reservation and tries the next configured account.
- If the result is ambiguous (network timeout or server error), HaGeez holds the reservation instead of risking duplicate objects or under-counting storage.
- If no configured account has remaining application capacity, the upload is rejected. There is no paid fallback, automatic billing, or automatic account creation.

Backblaze's Storage Usage API is not a general solution for this application: its current documentation limits availability to customers with access to the Enterprise Web Console. Therefore, the initial design uses an application-side ledger and a dedicated-bucket assumption rather than claiming to read total B2 account usage automatically.

## Operational notes and limitations

- Adding a new account requires a private bucket, a bucket-restricted application key, two Cloudflare secrets, and one Supabase account row. It does not require a code change.
- Existing images remain attached to the account recorded in their media row; adding another account does not move old files.
- The image delivery URL is independent of B2 account names, buckets, and regions.
- The current route sets `Cache-Control: public, max-age=300, s-maxage=3600` and attempts `caches.default`. This does not establish that edge caching is active on the current `workers.dev` hostname. Cloudflare's newer Workers Cache supports `workers.dev`, but enabling it makes cached hits count as normal Worker requests; the account's billing plan and usage must be checked before enabling it. Do not change the Worker compatibility date or Wrangler version just to turn this on without a separate review. If Workers Cache is later enabled, define and test an explicit cache invalidation policy before production.
- Media deletion is reference-aware: the database checks current post fields/content and retained revision snapshots, then places an atomic deletion tombstone. Database triggers prevent a concurrent editor from adding a new reference once deletion has been claimed. The endpoint lists every version and delete marker for the exact object key, deletes each exact version ID, and performs a fresh listing before asking Supabase to release the ledger bytes. A failed or ambiguous B2 operation leaves the tombstone and reservation in place for retry.
- The database ledger only tracks HaGeez-managed objects. It is not a substitute for monitoring the B2 console. A pending upload after an ambiguous provider response holds its reserved bytes until it is manually reconciled.
- B2 buckets are versioned by default. A simple S3 `DELETE` can create a delete marker while older versions remain stored, so this first implementation deliberately does not claim that deleting a media row reclaims B2 bytes. A proper deletion workflow must account for object versions before reducing the ledger.
- This implementation has not yet been proven against live B2 accounts. CI can verify compilation and tests, but real uploads and private-bucket reads must be tested before merging or deploying.

## Required verification before production

1. Apply the SQL script only after reviewing it against the live HaGeez schema.
2. Configure one private B2 account and test upload, public image retrieval, cache hit, and an intentionally rejected upload.
3. Configure a second account and verify that new uploads fail over when the first account reaches its configured application capacity or explicitly rejects the upload.
4. Confirm that a failed or ambiguous upload does not silently reduce the capacity ledger.
5. Verify the actual Cloudflare Worker response and cache behavior.
6. Do not merge or deploy until the tests pass and the user approves.


## Cache verification note — 2026-12-25

- Source inspection confirms the current HaGeez Worker config has no `cache.enabled` setting and its recorded public URL is `https://ethio-orthodox-store.beteh2121.workers.dev`.
- The media route's `caches.default` code is best-effort and catches cache errors, so an unavailable cache does not block image delivery. However, Cloudflare's Cache API documentation says functional operations are available on custom domains; do not claim that the current `workers.dev` deployment is benefiting from this cache.
- Cloudflare's newer Workers Cache is designed to work on `workers.dev` and caches before Worker execution, but it charges each incoming request at the normal Workers request rate even on cache hits. Cloudflare documents 100,000 requests/day on Workers Free and Error 1027 when the daily limit is exceeded. The connected account's actual plan/usage is not verified, so this feature remains disabled pending a billing-safety check.
- No cache configuration, Worker compatibility date, Wrangler version, or production deployment was changed during this review.


## Deletion and version-accounting decision — 2026-12-25

Backblaze B2 buckets are versioned by default. The S3-compatible `DELETE` request without a `versionId` creates a delete marker; it does not physically remove the previous object version. A request with a specific `versionId` permanently deletes that version. Backblaze documents these behaviors in its [S3 Delete Object API](https://www.backblaze.com/apidocs/s3-delete-object), [S3-Compatible Bucket Versions guide](https://www.backblaze.com/docs/cloud-storage-s3-compatible-api-bucket-versions), and [File Versions guide](https://www.backblaze.com/docs/cloud-storage-file-versions).

A safe future deletion workflow must therefore:

1. Confirm that the media item is not referenced by any current post or retained revision snapshot. Removing a block from the editor is not proof that the image is unused.
2. Atomically claim the media record for deletion so another editor cannot attach it while deletion is in progress.
3. List every version for the exact object key, including delete markers, handling pagination.
4. Delete each version by its exact version ID. A plain `DELETE` by key is not sufficient.
5. List versions again and verify that no version remains for that key.
6. Only after provider-side absence is confirmed, atomically decrement the matching account's `used_bytes` by the media record's size and remove/finalize the metadata row.
7. If listing, deletion, or verification has an ambiguous result, keep the media record and its reserved bytes for retry/review. Never free capacity merely because a delete marker was created.

Backblaze also provides lifecycle rules for automatically expiring older versions, but enabling those rules without a corresponding ledger-reconciliation mechanism would make HaGeez's `used_bytes` ledger drift from actual B2 usage. Do not enable automatic version expiry for these registered buckets until the ledger can safely account for provider-side lifecycle deletions.

### Media-table permission hardening

The initial CMS schema granted editors broad INSERT, UPDATE, and DELETE privileges on `blog_media`. That is unsafe for B2 accounting: direct client writes could bypass the reservation/cancellation RPCs. The B2 migration now revokes direct INSERT/DELETE and broad UPDATE privileges from client roles. Editors retain column-level UPDATE only for `alt_text` and `caption`, which the current article editor uses. Storage fields and media-row creation/deletion remain service-role controlled. SQL tests assert these permissions.

### Media deletion implementation and key permissions

The current PR adds an authenticated deletion endpoint at `POST /api/admin/blog/media/<media-uuid>/delete`. It rejects media referenced by current articles or saved revision snapshots. A media row remains as a `deleted` tombstone after cleanup so the same media ID/URL cannot be reintroduced by a later edit. The storage ledger is decremented only after B2 returns a complete, empty version listing for the exact key. If B2 listing/deletion fails, the row remains `deleting` and its bytes remain reserved; retrying the endpoint resumes the operation.

For this lifecycle, use a bucket-restricted application key with these capabilities:

- `readFiles`: image GET/HEAD and metadata checks.
- `writeFiles`: image upload and, per Backblaze's documented S3 key requirements, permanent deletion of a specific version.
- `deleteFiles`: permanent deletion of specific versions.
- `listAllBucketNames`: Backblaze maps List Object Versions to this capability even when the key is restricted to one bucket.

Do not treat a key with only read/write access as sufficient for cleanup. Backblaze's official [S3 application-key capability guide](https://www.backblaze.com/docs/cloud-storage-s3-compatible-app-keys), [List Object Versions API](https://www.backblaze.com/apidocs/s3-list-object-versions), and [Delete Object API](https://www.backblaze.com/apidocs/s3-delete-object) define these requirements. No key values belong in this repository or in chat.

### Cache invalidation limitation

The media route currently returns `Cache-Control: public, max-age=300, s-maxage=3600`. The shared-cache TTL is one hour, not five minutes. Cloudflare's Cache API is data-center-local and does not replicate globally; a `cache.delete()` from one data center would not guarantee global invalidation. The current `workers.dev` deployment does not have functional `caches.default` operations according to Cloudflare's Cache API documentation. Cloudflare's newer Workers Cache is a separate mechanism and is not enabled in `wrangler.jsonc`. Do not claim cache hits or globally invalidated deletion until the chosen cache mechanism is configured and tested.

References:
- [Cloudflare Workers Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/)
- [Cloudflare Cache behavior in Workers](https://developers.cloudflare.com/workers/reference/how-the-cache-works/)
- [Cloudflare Workers Cache](https://developers.cloudflare.com/workers/cache/)
