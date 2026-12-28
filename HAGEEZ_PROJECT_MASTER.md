undefined

## 36. SEO & AI-search research assistant — Phase 1 architecture audit — 2026-12-28

- The read-only Phase 1 architecture audit is documented in [docs/seo-ai-search-phase-1-architecture-audit.md](docs/seo-ai-search-phase-1-architecture-audit.md). The native Blog CMS, custom Portable Text-compatible editor, admin auth boundary, SEO dashboard, and current blog RLS model were inspected.
- The research assistant must be additive: keep the existing CMS/editor and publishing flow as the only article-authoring and publishing system. Research projects, source references, and content briefs must be stored separately from `blog_posts`.
- The authoritative Supabase project `ppyvxclxdyyvtrmeklqq` was confirmed ACTIVE_HEALTHY on PostgreSQL 17.6. Live table inspection confirmed the existing blog tables are present and RLS-enabled. Supabase checks report two pre-existing critical SECURITY DEFINER view findings on `public.affiliate_stats` and `public.featured_content`, plus other existing warnings. These are not introduced by the research-assistant work and are not changed in this phase; track them as a separate security-hardening task.
- Phase 1A is defined as a manual-first research workspace: topic/keyword context, source URL capture with provenance, and editable content briefs. No arbitrary URL fetching, SERP scraping, paid API dependency, auto-writing, auto-publishing, or changes to the current editor in this first release.
- No application code, database schema, production data, secrets, or deployment configuration was changed during the audit. The implementation PR must add only reviewed schema/UI/API changes, explicit RLS policies and isolated tests, and pass full CI/Cloudflare/production regression checks before any production migration or deployment.
