# Isolated Backblaze B2 connectivity test

This diagnostic Worker is intentionally separate from the HaGeez website Worker. It does not use Supabase, blog media records, the production upload routes, or the production deployment workflow.

## Safety properties

- Worker name: `hageez-b2-smoke-test`; the website Worker remains `ethio-orthodox-store`.
- It targets only the existing private bucket `hageez-blog-media-primary` in region `us-east-005`.
- It accepts only authenticated `POST /write`, `GET /read/<uuid>`, and `POST /cleanup/<uuid>` requests after the explicit enable guard is enabled.
- The write endpoint creates a random object key under `hageez-smoke-tests/` and writes a fixed, tiny plain-text payload. Callers cannot choose the key or upload arbitrary bytes.
- The read endpoint accepts only a UUID and verifies the exact fixed payload.
- All responses are non-cacheable. No CORS access is granted.
- Its cleanup endpoint lists versions only under the exact UUID-derived object key, deletes each returned version and delete marker by exact `versionId`, then lists again to verify that no versions remain. It fails closed on malformed/truncated listings, unexpected keys, failed deletes, or failed final verification. It has no arbitrary list, arbitrary delete, bucket-management, or arbitrary-object operation.
- It does not automatically delete test objects. B2 versioning is enabled on the bucket; do not assume a normal object delete reclaims all stored versions. Every version must be removed by exact file/version identity.

## Deployment workflow

The separate workflow is `.github/workflows/deploy-b2-smoke-test.yml`.

- It is manual-only; it has no push, pull-request, schedule, or production deployment trigger.
- The dispatch input defaults to `NO`. The job runs only when the operator selects the exact confirmation `DEPLOY hageez-b2-smoke-test`.
- It explicitly deploys with `wrangler.b2-smoke-test.jsonc`, whose Worker name is checked before deployment.
- It uses the existing GitHub Actions secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` only. It does not copy B2 credentials into GitHub Actions or alter production Worker secrets.
- GitHub only accepts `workflow_dispatch` for workflows present on the default branch. This workflow is currently in PR #31, so it cannot be dispatched until it is on the default branch. Merging PR #31 would also trigger the existing production deployment workflow; do not merge merely to make this workflow available. A safe way to publish/dispatch the workflow without an unintended production deployment must be arranged first.
- The deployed Worker remains disabled and has no B2 secrets. Requests return HTTP 503 until cleanup design/lifecycle controls are independently verified, the three diagnostic secrets are configured on this Worker only, and an operator explicitly sets `B2_SMOKE_TEST_ENABLED=true`.
- Never trigger this workflow as a substitute for production deployment. It cannot deploy `ethio-orthodox-store` because it supplies the isolated config explicitly.

## Diagnostic Worker secrets — Cloudflare dashboard only

After a safe isolated deployment and only when preparing the approved test, configure these secrets on `hageez-b2-smoke-test` only:

- `B2_SMOKE_KEY_ID` — a dedicated B2 key ID, not the website's primary key.
- `B2_SMOKE_APPLICATION_KEY` — the dedicated key's application key.
- `B2_SMOKE_TEST_TOKEN` — a separate high-entropy bearer token.

Do not copy the production Worker secrets automatically. Create a separate application key restricted to bucket `hageez-blog-media-primary` and file-name prefix `hageez-smoke-tests/`. Grant only `listFiles`, `readFiles`, `writeFiles`, and `deleteFiles`; do not grant bucket-management or lifecycle-rule permissions. `listFiles` is required for List Object Versions, and `deleteFiles` is required for permanent version-specific deletion. Do not reuse the production `B2_PRIMARY_*` key. Never put secret values in source control, GitHub Actions secrets, issue comments, chat, command arguments, or screenshots.

## Build-only verification

CI runs this command without deploying or contacting B2:

```bash
npx wrangler deploy --config wrangler.b2-smoke-test.jsonc --dry-run --outdir /tmp/hageez-b2-smoke-test
```

## Version-aware cleanup implementation

The diagnostic now includes authenticated `POST /cleanup/<uuid>`:

1. It derives the only permitted object key from the UUID; callers cannot supply an arbitrary key.
2. It lists object versions using the exact key as the prefix and a maximum of 1,000 results.
3. It rejects malformed XML, missing version IDs, unexpected keys, or truncated results before deleting anything.
4. It permanently deletes each version and delete marker using its exact `versionId`.
5. It lists again and reports success only when B2 confirms that no versions remain.

A retry is safe after a partial/ambiguous outcome: it lists the current versions again and attempts cleanup of what remains. The implementation never uses a name-only delete, which would create a delete marker rather than permanently remove a specific version. The code and tests do not contact B2.

## Lifecycle backstop — manual configuration still required

After the isolated diagnostic key and Worker are configured, add a prefix-only lifecycle rule to the bucket in the Backblaze dashboard. Use a custom rule for exactly `hageez-smoke-tests/`:

- Hide current objects after 1 day (`Expiration: Days = 1`).
- Permanently delete noncurrent versions after 1 day (`NoncurrentVersionExpiration: NoncurrentDays = 1`).
- Enable expired delete-marker cleanup where the console/API offers that option.

Backblaze applies lifecycle rules on a daily cycle; this is a recovery backstop, not immediate cleanup. Confirm the rule's prefix carefully: it must not be blank and must not target the website's media prefixes. The diagnostic application key must not have bucket lifecycle-management permissions; configure this rule separately in the dashboard. See [Backblaze lifecycle rules](https://www.backblaze.com/docs/en/cloud-storage-lifecycle-rules) and [S3 lifecycle configuration support](https://www.backblaze.com/apidocs/s3-put-lifecycle-configuration).

## Live-test gate — not yet cleared

The cleanup implementation is covered by unit tests but has not yet been exercised against a real B2 bucket. Do not set `B2_SMOKE_TEST_ENABLED=true` until a separate prefix-restricted diagnostic key is created, its `listFiles` and `deleteFiles` permissions are confirmed, the prefix-only lifecycle rule is configured, and the isolated Worker is safely deployed. Then run exactly one PUT/GET/cleanup cycle and verify in the B2 dashboard that no versions remain.

No diagnostic Worker has been deployed, no B2 PUT/GET/DELETE or version-list request has been performed, no test object has been created, and no lifecycle rule has been changed.

## Explicitly out of scope

This smoke test does not prove the Next.js/OpenNext runtime binding, Supabase reservation flow, admin/editor authorization, blog image delivery route, multi-account failover, CDN caching, or production deletion workflow. Those require separate tests. It does not authorize merging PR #31 or deploying the website.
