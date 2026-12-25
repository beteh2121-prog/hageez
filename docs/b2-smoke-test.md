# Isolated Backblaze B2 connectivity test

This diagnostic Worker is intentionally separate from the HaGeez website Worker. It does not use Supabase, blog media records, the production upload routes, or the production deployment workflow.

## Safety properties

- Worker name: `hageez-b2-smoke-test`; the website Worker remains `ethio-orthodox-store`.
- It targets only the existing private bucket `hageez-blog-media-primary` in region `us-east-005`.
- It accepts only authenticated `POST /write` and `GET /read/<uuid>` requests after the explicit enable guard is enabled.
- The write endpoint creates a random object key under `hageez-smoke-tests/` and writes a fixed, tiny plain-text payload. Callers cannot choose the key or upload arbitrary bytes.
- The read endpoint accepts only a UUID and verifies the exact fixed payload.
- All responses are non-cacheable. No CORS access is granted.
- It has no delete, list, bucket-management, or arbitrary-object operation.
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

- `B2_PRIMARY_KEY_ID`
- `B2_PRIMARY_APPLICATION_KEY`
- `B2_SMOKE_TEST_TOKEN` — a separate high-entropy token.

Do not copy the production Worker secrets automatically. Use the bucket-restricted B2 application key. Never put secret values in source control, GitHub Actions secrets, issue comments, chat, command arguments, or screenshots.

## Build-only verification

CI runs this command without deploying or contacting B2:

```bash
npx wrangler deploy --config wrangler.b2-smoke-test.jsonc --dry-run --outdir /tmp/hageez-b2-smoke-test
```

## Live-test gate — not yet cleared

Do not set `B2_SMOKE_TEST_ENABLED=true` and do not send a write request yet. The current worker has no version-aware cleanup endpoint, and the required B2 permission for deleting exact historical versions has not been verified. First design and test cleanup against a disposable test object, including all object versions, and establish a safe lifecycle backstop for the `hageez-smoke-tests/` prefix. Do not configure automatic expiry unless ledger reconciliation is designed for provider-side deletion. Only then should the enable guard be set and a single PUT/GET/cleanup cycle be run.

No diagnostic Worker has been deployed, no B2 PUT/GET has been performed, and no test object has been created.

## Explicitly out of scope

This smoke test does not prove the Next.js/OpenNext runtime binding, Supabase reservation flow, admin/editor authorization, blog image delivery route, multi-account failover, CDN caching, or production deletion workflow. Those require separate tests. It does not authorize merging PR #31 or deploying the website.
