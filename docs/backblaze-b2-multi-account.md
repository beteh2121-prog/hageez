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
- Image reads check Cloudflare's edge cache first. A cache miss checks the Supabase media registry and retrieves the object from its original B2 account.
- No public B2 bucket is required. B2 credentials are never stored in Supabase, source control, or browser code.

## Adding a B2 account

For each account you want HaGeez to use:

1. Create a private B2 bucket dedicated to HaGeez blog images.
2. Create a standard application key restricted to that bucket with read and write access. Do not use the master application key. The application does not need bucket-list access for normal image uploads or reads.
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
- Cache-first delivery avoids a Supabase lookup on edge cache hits. The current edge cache TTL is one hour; a deleted image can remain cached until that TTL expires.
- A full media deletion/library workflow is not included in this first B2 implementation. Do not manually delete B2 objects while HaGeez still references them.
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
