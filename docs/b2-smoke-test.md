# Isolated Backblaze B2 diagnostic Worker

This is a separate Cloudflare Worker named `hageez-b2-smoke-test`. It is not the HaGeez website Worker and does not use Supabase, blog media records, or production upload routes.

## Scope and safety

- It targets only the private bucket `hageez-blog-media-primary` in region `us-east-005`.
- Only authenticated fixed-payload `POST /write`, `GET /read/<uuid>`, and `POST /cleanup/<uuid>` routes are supported.
- Callers cannot choose object keys or upload arbitrary data. Objects are created only under `hageez-smoke-tests/`.
- The Worker remains disabled unless `B2_SMOKE_TEST_ENABLED=true`; while disabled it returns HTTP 503 without contacting B2.
- Cleanup lists versions for the exact UUID-derived key, rejects malformed/truncated listings and unexpected keys, deletes each exact version ID, then verifies that no versions remain.
- The signing module is isolated under `scripts/` and is not imported by production application code.

## Dedicated Worker secrets

Configure these only on the isolated Worker, never on the production Worker: `B2_SMOKE_KEY_ID`, `B2_SMOKE_APPLICATION_KEY`, and `B2_SMOKE_TEST_TOKEN`. Leave `B2_SMOKE_TEST_ENABLED` unset or false until the live-test gate is cleared.

Use a separate B2 application key restricted to bucket `hageez-blog-media-primary` and prefix `hageez-smoke-tests/`. Grant only `listFiles`, `readFiles`, `writeFiles`, and `deleteFiles`. Do not grant bucket or lifecycle management. Never place secret values in source control, GitHub Actions, chat, logs, or screenshots.

## Lifecycle backstop

Before enabling a live test, configure a Backblaze lifecycle rule restricted exactly to `hageez-smoke-tests/`: `daysFromUploadingToHiding = 1` and `daysFromHidingToDeleting = 1`. This is a recovery backstop, not immediate cleanup. Verify the prefix in the Backblaze dashboard; do not target other media paths.

## Verification boundaries

CI builds the diagnostic Worker with Wrangler dry-run and runs unit tests. Those checks do not deploy the Worker or contact B2. A live PUT/GET/version-aware cleanup test remains a separate, explicitly gated operation. This diagnostic does not prove production upload, multi-account failover, CDN caching, or production deletion behavior.
