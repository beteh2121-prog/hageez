# Isolated Backblaze B2 connectivity test

This diagnostic Worker is intentionally separate from the HaGeez website Worker. It does not use Supabase, blog media records, the production upload routes, or the production deployment workflow.

## Safety properties

- Worker name: `hageez-b2-smoke-test`; the website Worker remains `ethio-orthodox-store`.
- It targets only the existing private bucket `hageez-blog-media-primary` in region `us-east-005`.
- It accepts only authenticated `POST /write` and `GET /read/<uuid>` requests.
- The write endpoint creates a random object key under `hageez-smoke-tests/` and writes a fixed, tiny plain-text payload. Callers cannot choose the key or upload arbitrary bytes.
- The read endpoint accepts only a UUID and verifies the exact fixed payload.
- All responses are non-cacheable. No CORS access is granted.
- It has no delete, list, bucket-management, or arbitrary-object operation.
- It does not automatically delete test objects. B2 versioning is enabled on the bucket; do not assume deleting an object in the dashboard reclaims all stored versions. Review and remove every version of each test object by its exact file/version identity when cleaning up.

## Required secrets — on the diagnostic Worker only

Configure these three secrets on `hageez-b2-smoke-test`, never on the website Worker for this diagnostic:

- `B2_PRIMARY_KEY_ID`
- `B2_PRIMARY_APPLICATION_KEY`
- `B2_SMOKE_TEST_TOKEN` — a separate, high-entropy random token used to authorize diagnostic requests.

The B2 credentials should be the existing bucket-restricted Read/Write application key. Never put secret values in source control, issue comments, chat, command arguments, or screenshots.

## Build-only verification

CI runs this command without deploying or contacting B2:

```bash
npx wrangler deploy --config wrangler.b2-smoke-test.jsonc --dry-run --outdir /tmp/hageez-b2-smoke-test
```

## Manual live-test procedure (not yet performed)

Only after the build-only CI job passes and the user explicitly approves creating the separate diagnostic Worker:

1. Authenticate Wrangler to the correct Cloudflare account.
2. Deploy only this configuration: `npx wrangler deploy --config wrangler.b2-smoke-test.jsonc`. Confirm the output names `hageez-b2-smoke-test`; stop if it names `ethio-orthodox-store`.
3. Add the three secrets above to this diagnostic Worker using the Cloudflare dashboard's Worker secrets interface. Do not copy values into chat.
4. Send an authenticated `POST /write` request with the diagnostic token. Record the returned UUID.
5. Send an authenticated `GET /read/<returned-uuid>` request. Success requires `verified: true`.
6. Confirm unauthenticated requests return 401 and unsupported methods/paths are rejected.
7. Record the exact object key and clean up every stored version in the B2 dashboard after the test. Confirm the version list is empty for that key.

Example request shape (replace the host and provide the token locally; do not paste the token into this document):

```bash
curl -X POST "https://hageez-b2-smoke-test.<your-workers-subdomain>.workers.dev/write" \
  -H "Authorization: Bearer <your-local-test-token>"

curl "https://hageez-b2-smoke-test.<your-workers-subdomain>.workers.dev/read/<uuid-from-write>" \
  -H "Authorization: Bearer <your-local-test-token>"
```

## Explicitly out of scope

This smoke test does not prove the Next.js/OpenNext runtime binding, Supabase reservation flow, admin/editor authorization, blog image delivery route, multi-account failover, CDN caching, or deletion workflow. Those require separate tests. It does not authorize merging PR #31 or deploying the website.
