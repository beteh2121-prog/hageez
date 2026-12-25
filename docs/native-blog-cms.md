# Native HaGeez Blog CMS — database foundation

## Scope
This schema is the foundation for the WordPress-style editorial system inside
the HaGeez admin dashboard. The user confirmed Sanity contains no content and
authorized replacing it. The public blog now reads from the native Supabase CMS;
Sanity Studio and its application integration are removed in this change.

## Tables
- `blog_posts`: article data, publication state, SEO fields, and
  Portable-Text-compatible JSON content.
- `blog_categories` and `blog_tags`: editorial taxonomy, separate from
  commerce `categories`.
- `blog_post_tags`: post/tag relation.
- `blog_authors`: public-safe author fields only; profile identifiers and
  email addresses are not exposed in public author records.
- `blog_revisions`: snapshots for revision history and restore.
- `blog_media`: media metadata/object keys. Binary files are not stored in
  Postgres; R2 integration is a later application task.

## Security
All new tables have RLS enabled. Public users can read published posts and
public taxonomy/author metadata. Drafts, revisions, and media metadata are
restricted to authenticated users whose existing `profiles.role` is
`admin` or `editor`.

`public.is_blog_editor()` is SECURITY DEFINER because current profile RLS
allows users to read only their own profile. It returns only a boolean, fixes
its search path, and is executable only by authenticated users. It does not
expose profile rows or alter existing profile policies.

## Rollout safety
- Proposed SQL only; it has not been run against the live Supabase project.
- Creates new tables/functions/triggers/policies only. It does not drop, rename,
  or alter existing tables, policies, views, functions, or storage.
- There is no Sanity content to migrate, per the user's confirmation.
- Public blog listing and article routes now read from the native Supabase CMS.
- The native CMS still requires production verification, B2 media upload support,
  and end-to-end publishing acceptance before it can be called complete.
- Before live application, run policy tests against a local PostgreSQL test
  instance or another genuinely free isolated environment. Do not create a
  paid Supabase branch for this project. Verify anon cannot read drafts and
  customer-role users cannot write editorial records.
- Scheduled status is only stored by this schema; a free scheduler must be
  implemented and tested before scheduled publishing is advertised.
- Later application work must connect editor save/publish actions, revision
  snapshots, R2 uploads, and the existing rich-content renderer.
