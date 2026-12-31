# Authenticated SEO browser acceptance

This suite runs against a **disposable local Supabase stack**, never either hosted HaGeez project.

- Local project config: `e2e/supabase/config.toml`
- Test-only profile/auth bootstrap: `e2e/supabase/bootstrap.sql`
- SEO schema: replayed from the tracked `supabase/sql/seo_*.sql` artifacts by `scripts/bootstrap-local-supabase.sh`
- Test accounts: created through the local Supabase Auth admin API with a randomly generated password
- Browser runner: pinned Playwright Test 1.66.1

The E2E workdir is separate from the repository's `supabase/` directory. It has no remote project reference and migrations/seeds are disabled. Do not run `supabase link` from this workdir or point its URL at a hosted project.

## Local run

Requirements: Node 22+, Docker-compatible runtime, Supabase CLI 3.5.0, and PostgreSQL client tools.

```bash
npm ci
npm install --no-save --no-package-lock @playwright/test@1.66.1
npx playwright install chromium
supabase --workdir e2e start
eval "$(supabase --workdir e2e status --output env)"
export NEXT_PUBLIC_SUPABASE_URL="$API_URL"
export NEXT_PUBLIC_SUPABASE_ANON_KEY="$ANON_KEY"
export SUPABASE_SERVICE_ROLE_KEY="$SERVICE_ROLE_KEY"
export SUPABASE_DB_URL="$DB_URL"
export E2E_TEST_PASSWORD="$(openssl rand -hex 24)"
bash e2e/scripts/bootstrap-local-supabase.sh
node e2e/scripts/seed-users.mjs
npx playwright test --config=playwright.seo.config.ts
supabase --workdir e2e stop
```

The suite covers unauthenticated route protection, customer denial, editor/admin access, and an editor's create/source/brief/edit/reload workflow including persisted target-market and device scope.

These tests validate the local Supabase Auth + PostgREST + RLS path in a real browser. They do not prove hosted-project schema equivalence, production behavior, or release readiness. The local schema is built from tracked SQL artifacts; persistent production and test projects remain untouched.
