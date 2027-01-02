#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
: "${SUPABASE_DB_URL:?SUPABASE_DB_URL must point to the disposable local Supabase database}"

psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 \
  -f "$ROOT_DIR/e2e/supabase/bootstrap.sql"

ARTIFACTS_FILE="$(mktemp)"
trap 'rm -f "$ARTIFACTS_FILE"' EXIT

cat \
  "$ROOT_DIR/supabase/sql/seo_research_assistant_foundation.sql" \
  "$ROOT_DIR/supabase/sql/seo_research_project_search_scope.sql" \
  "$ROOT_DIR/supabase/sql/seo_research_candidates.sql" \
  "$ROOT_DIR/supabase/sql/seo_prewrite_decision_history.sql" \
  "$ROOT_DIR/supabase/sql/seo_search_result_observations.sql" \
  "$ROOT_DIR/supabase/sql/seo_keyword_metrics.sql" \
  > "$ARTIFACTS_FILE"

psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f "$ARTIFACTS_FILE"

echo "Disposable local Supabase SEO schema bootstrapped from tracked SQL artifacts."
