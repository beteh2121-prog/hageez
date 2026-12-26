-- Add accessible metadata for native blog featured images.
begin;
alter table public.blog_posts
  add column if not exists featured_image_alt text,
  add column if not exists featured_image_caption text;
commit;
