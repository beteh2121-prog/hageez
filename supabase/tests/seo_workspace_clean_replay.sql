-- Reproducible clean replay of the tracked SEO workspace SQL artifacts.
-- Run only in a fresh isolated PostgreSQL database after the CI Supabase
-- primitives (roles, auth.uid(), profiles and is_blog_editor()) are installed.
-- This is not a Supabase migration and must not be applied to persistent DBs.
\set ON_ERROR_STOP on

-- Base dependency order: foundation -> additive search scope -> candidates -> decisions.
-- Manual SERP observations and keyword metrics are appended after the base manifest.
\i supabase/sql/seo_research_assistant_foundation.sql
\i supabase/sql/seo_research_project_search_scope.sql
\i supabase/sql/seo_research_candidates.sql
\i supabase/sql/seo_prewrite_decision_history.sql

-- Assert the resulting catalog before exercising role/lifecycle behavior.
\i supabase/tests/seo_schema_manifest.sql

-- Additive SERP observation storage is checked separately so the base
-- foundation manifest remains a stable baseline for the preceding slice.
\i supabase/sql/seo_search_result_observations.sql
\i supabase/tests/seo_search_result_observations.sql
\i supabase/sql/seo_keyword_metrics.sql
\i supabase/tests/seo_keyword_metrics.sql

\echo 'SEO workspace clean artifact replay and catalog manifest passed.'
