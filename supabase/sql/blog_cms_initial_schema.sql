-- HaGeez native editorial CMS: additive foundation only.
-- Proposed migration: review and test before applying to the live project.

begin;

-- Profiles are intentionally readable only by their owner. This helper
-- checks editorial role without exposing profile rows through RLS.
create or replace function public.is_blog_editor()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $function$
  select exists (
    select 1 from public.profiles as p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'editor')
  );
$function$;

revoke all on function public.is_blog_editor() from public;
revoke all on function public.is_blog_editor() from anon;
grant execute on function public.is_blog_editor() to authenticated;

create table public.blog_authors (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  display_name text not null,
  bio text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.blog_categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.blog_categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index blog_categories_parent_id_idx on public.blog_categories(parent_id);

create table public.blog_tags (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.blog_authors(id) on delete set null,
  category_id uuid references public.blog_categories(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null,
  title text not null,
  slug text not null unique,
  excerpt text,
  -- Portable-Text-compatible JSON preserves support for existing rich blocks.
  content jsonb not null default '[]'::jsonb,
  status text not null default 'draft'
    check (status in ('draft', 'scheduled', 'published', 'archived')),
  featured_image_url text,
  published_at timestamptz,
  scheduled_at timestamptz,
  seo_title text,
  seo_description text,
  canonical_url text,
  social_image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint blog_posts_scheduled_at_check
    check (status <> 'scheduled' or scheduled_at is not null)
);
create index blog_posts_status_published_at_idx
  on public.blog_posts(status, published_at desc);
create index blog_posts_category_id_idx on public.blog_posts(category_id);
create index blog_posts_author_id_idx on public.blog_posts(author_id);
create index blog_posts_created_by_idx on public.blog_posts(created_by);

create table public.blog_post_tags (
  post_id uuid not null references public.blog_posts(id) on delete cascade,
  tag_id uuid not null references public.blog_tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, tag_id)
);
create index blog_post_tags_tag_id_idx on public.blog_post_tags(tag_id);

create table public.blog_revisions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.blog_posts(id) on delete cascade,
  revision_number integer not null check (revision_number > 0),
  snapshot jsonb not null,
  changed_by uuid references public.profiles(id) on delete set null,
  change_note text,
  created_at timestamptz not null default now(),
  unique (post_id, revision_number)
);
create index blog_revisions_post_created_idx
  on public.blog_revisions(post_id, created_at desc);

create table public.blog_media (
  id uuid primary key default gen_random_uuid(),
  object_key text not null unique,
  public_url text,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  alt_text text,
  caption text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index blog_media_uploaded_by_idx on public.blog_media(uploaded_by);

create or replace function public.set_blog_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $function$
begin
  new.updated_at := now();
  return new;
end;
$function$;

revoke all on function public.set_blog_updated_at() from public, anon, authenticated;

create trigger blog_authors_set_updated_at
  before update on public.blog_authors
  for each row execute function public.set_blog_updated_at();
create trigger blog_categories_set_updated_at
  before update on public.blog_categories
  for each row execute function public.set_blog_updated_at();
create trigger blog_posts_set_updated_at
  before update on public.blog_posts
  for each row execute function public.set_blog_updated_at();

alter table public.blog_authors enable row level security;
alter table public.blog_categories enable row level security;
alter table public.blog_tags enable row level security;
alter table public.blog_posts enable row level security;
alter table public.blog_post_tags enable row level security;
alter table public.blog_revisions enable row level security;
alter table public.blog_media enable row level security;

-- Remove Supabase/Postgres default client grants before granting the
-- minimum operations required below. RLS policies do not revoke table grants.
revoke all on table public.blog_authors, public.blog_categories, public.blog_tags,
  public.blog_posts, public.blog_post_tags, public.blog_revisions, public.blog_media
  from public, anon, authenticated;

grant select on public.blog_posts, public.blog_categories, public.blog_tags,
  public.blog_authors, public.blog_post_tags to anon, authenticated;
grant insert, update, delete on public.blog_authors, public.blog_categories,
  public.blog_tags, public.blog_posts, public.blog_post_tags,
  public.blog_revisions, public.blog_media to authenticated;
grant select on public.blog_revisions, public.blog_media to authenticated;

create policy "Anyone reads published blog posts"
  on public.blog_posts for select to anon, authenticated
  using (status = 'published' and published_at is not null and published_at <= now());
create policy "Editors read all blog posts"
  on public.blog_posts for select to authenticated
  using (public.is_blog_editor());
create policy "Editors insert blog posts"
  on public.blog_posts for insert to authenticated
  with check (public.is_blog_editor());
create policy "Editors update blog posts"
  on public.blog_posts for update to authenticated
  using (public.is_blog_editor()) with check (public.is_blog_editor());
create policy "Editors delete blog posts"
  on public.blog_posts for delete to authenticated
  using (public.is_blog_editor());

create policy "Anyone reads blog categories"
  on public.blog_categories for select to anon, authenticated using (true);
create policy "Editors manage blog categories"
  on public.blog_categories for all to authenticated
  using (public.is_blog_editor()) with check (public.is_blog_editor());

create policy "Anyone reads blog tags"
  on public.blog_tags for select to anon, authenticated using (true);
create policy "Editors manage blog tags"
  on public.blog_tags for all to authenticated
  using (public.is_blog_editor()) with check (public.is_blog_editor());

create policy "Anyone reads public author profiles"
  on public.blog_authors for select to anon, authenticated using (true);
create policy "Editors manage blog authors"
  on public.blog_authors for all to authenticated
  using (public.is_blog_editor()) with check (public.is_blog_editor());

create policy "Readers see tags for published posts"
  on public.blog_post_tags for select to anon, authenticated
  using (exists (
    select 1 from public.blog_posts as p
    where p.id = blog_post_tags.post_id and p.status = 'published'
      and p.published_at is not null and p.published_at <= now()
  ));
create policy "Editors manage post tags"
  on public.blog_post_tags for all to authenticated
  using (public.is_blog_editor()) with check (public.is_blog_editor());

create policy "Editors read blog revisions"
  on public.blog_revisions for select to authenticated
  using (public.is_blog_editor());
create policy "Editors create blog revisions"
  on public.blog_revisions for insert to authenticated
  with check (public.is_blog_editor());
create policy "Editors delete blog revisions"
  on public.blog_revisions for delete to authenticated
  using (public.is_blog_editor());

create policy "Editors read blog media"
  on public.blog_media for select to authenticated
  using (public.is_blog_editor());
create policy "Editors add blog media"
  on public.blog_media for insert to authenticated
  with check (public.is_blog_editor());
create policy "Editors update blog media"
  on public.blog_media for update to authenticated
  using (public.is_blog_editor()) with check (public.is_blog_editor());
create policy "Editors delete blog media"
  on public.blog_media for delete to authenticated
  using (public.is_blog_editor());

commit;
