PART A - ebooks vs downloads categories
1. github.dev: drag the folders "src" and "supabase" from this zip into your repo root (accept "replace" for the 3 changed files). Commit to main.
2. Supabase -> SQL Editor: paste supabase/sql/downloads_kind_migration.sql and Run. (Do this BEFORE or right after the deploy finishes.)
3. Wait for the GitHub Action "Deploy to Cloudflare" to go green. Pages refresh within ~30 min (revalidate), or sooner after redeploy.
Files: supabase/sql/downloads_kind_migration.sql, src/lib/catalog/classify.ts (new),
src/__tests__/lib/catalog/classify.test.ts (new), src/types/index.ts, src/app/(storefront)/ebooks/page.tsx, src/app/(storefront)/downloads/page.tsx
