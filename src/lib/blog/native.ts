import type { BlogPost } from '@/types';
import { createStaticClient } from '@/lib/supabase/static';

type NativePostRow = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: unknown;
  featured_image_url: string | null;
  featured_image_alt: string | null;
  featured_image_caption: string | null;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  canonical_url: string | null;
  social_image_url: string | null;
  author?: { id: string; display_name: string; bio: string | null; avatar_url: string | null } | null;
  category?: { id: string; name: string; slug: string } | null;
  post_tags?: { tag?: { name: string; slug: string } | null }[];
};

function readingTime(content: unknown): number {
  const text = Array.isArray(content)
    ? content.map((block) => {
        if (typeof block !== 'object' || block === null) return '';
        const item = block as { children?: unknown[]; body?: unknown };
        if (Array.isArray(item.children)) {
          return item.children.map((child) =>
            typeof child === 'object' && child !== null && 'text' in child
              ? String((child as { text: unknown }).text)
              : ''
          ).join(' ');
        }
        return typeof item.body === 'string' ? item.body : '';
      }).join(' ')
    : '';
  return Math.max(1, Math.ceil(text.trim().split(/\s+/).filter(Boolean).length / 220));
}

function mapPost(row: NativePostRow): BlogPost {
  const tags = (row.post_tags ?? [])
    .map((relation) => relation.tag?.name)
    .filter((tag): tag is string => Boolean(tag));

  return {
    _id: row.id,
    title: row.title,
    // The CMS excerpt is the public article subtitle; keep both model fields aligned.
    subtitle: row.excerpt,
    slug: row.slug,
    excerpt: row.excerpt,
    body: row.content,
    coverImage: row.featured_image_url,
    coverImageAlt: row.featured_image_alt ?? row.title,
    coverImageCaption: row.featured_image_caption, 
    publishedAt: row.published_at ?? new Date().toISOString(),
    tags,
    featured: false,
    categories: row.category ? [{ _id: row.category.id, title: row.category.name, slug: row.category.slug }] : [],
    author: row.author ? {
      _id: row.author.id,
      name: row.author.display_name,
      image: row.author.avatar_url,
      bio: row.author.bio,
    } : null,
    readingTime: readingTime(row.content),
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    seoKeywords: null,
    canonicalUrl: row.canonical_url,
    noIndex: false,
    ogImage: row.social_image_url,
    relatedPosts: [],
    tableOfContents: false,
  };
}

const postSelection = `
  id,title,slug,excerpt,content,featured_image_url,featured_image_alt,featured_image_caption,published_at,
  seo_title,seo_description,canonical_url,social_image_url,
  author:blog_authors(id,display_name,bio,avatar_url),
  category:blog_categories(id,name,slug),
  post_tags:blog_post_tags(tag:blog_tags(name,slug))
`;

export async function getNativeBlogPosts(): Promise<BlogPost[]> {
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from('blog_posts')
    .select(postSelection)
    .eq('status', 'published')
    .not('published_at', 'is', null)
    .lte('published_at', new Date().toISOString())
    .order('published_at', { ascending: false });

  if (error) throw new Error(`Native blog query failed: ${error.message}`);
  return ((data ?? []) as unknown as NativePostRow[]).map(mapPost);
}

export async function getNativeBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  const supabase = createStaticClient();
  const { data, error } = await supabase
    .from('blog_posts')
    .select(postSelection)
    .eq('slug', slug)
    .eq('status', 'published')
    .not('published_at', 'is', null)
    .lte('published_at', new Date().toISOString())
    .maybeSingle();

  if (error) throw new Error(`Native blog query failed: ${error.message}`);
  return data ? mapPost(data as unknown as NativePostRow) : null;
}
