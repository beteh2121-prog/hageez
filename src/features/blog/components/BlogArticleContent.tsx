import Image from 'next/image';
import Link from 'next/link';
import { Clock, Tag } from 'lucide-react';
import { PortableText } from '@portabletext/react';
import type { PortableTextComponents } from '@portabletext/react';
import TableOfContents from '@/features/blog/components/TableOfContents';
import { formatDate } from '@/lib/utils/formatDate';
import type { BlogPost } from '@/types';
import type { PortableTextBlockLike } from '@/lib/blog/portableText';
import styles from './BlogArticleContent.module.css';

type Props = {
  post: BlogPost;
  blocks: PortableTextBlockLike[];
  components: PortableTextComponents;
  preview?: boolean;
};

function normalizeImageUrl(value: string): string {
  try {
    const url = new URL(value);
    url.search = '';
    url.hash = '';
    let normalized = `${url.origin}${url.pathname}`;
    while (normalized.endsWith('/')) normalized = normalized.slice(0, -1);
    return normalized.toLowerCase();
  } catch {
    let normalized = (value.split(/[?#]/, 1)[0] ?? '').trim();
    while (normalized.endsWith('/')) normalized = normalized.slice(0, -1);
    return normalized.toLowerCase();
  }
}

function getImageBlockUrl(block: PortableTextBlockLike): string | null {
  const value = block as Record<string, unknown>;
  const image = value.image as { url?: string; asset?: { url?: string } } | string | undefined;
  const asset = value.asset as { url?: string } | undefined;
  const media = value.media as { url?: string } | undefined;
  if (typeof value.url === 'string') return value.url;
  if (typeof value.src === 'string') return value.src;
  if (typeof image === 'string') return image;
  const imageObject = typeof image === 'object' && image !== null ? image : undefined;
  return imageObject?.url ?? imageObject?.asset?.url ?? asset?.url ?? media?.url ?? null;
}

function withoutFeaturedImage(blocks: PortableTextBlockLike[], coverImage: string | null): PortableTextBlockLike[] {
  if (!coverImage) return blocks;
  const featuredUrl = normalizeImageUrl(coverImage);
  return blocks.filter((block) => {
    if (!['imageBlock', 'image', 'image-block'].includes(block._type)) return true;
    const bodyImage = getImageBlockUrl(block);
    return !bodyImage || normalizeImageUrl(bodyImage) !== featuredUrl;
  });
}

export default function BlogArticleContent({ post, blocks, components, preview = false }: Props) {
  const articleBlocks = withoutFeaturedImage(blocks, post.coverImage);
  const headingBlocks = articleBlocks.filter((block) => block._type === 'block');

  return (
    <div className={`order-1 min-w-0 xl:order-2 ${styles.article}`}>
      {post.tags?.[0] && (
        <span className="mb-4 inline-block rounded-full bg-gold px-3 py-1 text-xs text-cream">
          {post.tags[0]}
        </span>
      )}
      <h1 className="font-serif text-3xl font-bold leading-tight text-brown md:text-5xl">{post.title || 'Untitled article'}</h1>
      {post.subtitle && <p className="mt-3 max-w-3xl text-lg leading-relaxed text-charcoal/70">{post.subtitle}</p>}

      {post.categories?.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {post.categories.map((category) => (
            <span key={category._id} className="rounded-full border border-gold/30 px-3 py-1 text-xs text-brown">
              {category.title}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-charcoal/50">
        {post.author?.name && <span>by {post.author.name}</span>}
        {post.readingTime > 0 && (
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {post.readingTime} min read
          </span>
        )}
        <span>{preview && !post.publishedAt ? 'Preview · not published' : formatDate(post.publishedAt)}</span>
      </div>

      {post.coverImage && (
        <div className="relative mt-8 aspect-video overflow-hidden rounded-brand-md">
          <Image src={post.coverImage} alt={post.coverImageAlt || post.title} fill sizes="(max-width: 768px) 100vw, 760px" className="object-cover" />
        </div>
      )}
      {post.coverImage && post.coverImageCaption && (
        <p className="mt-2 text-center text-xs text-charcoal/50">{post.coverImageCaption}</p>
      )}

      {post.tableOfContents && (
        <div className="mt-6 lg:hidden">
          <TableOfContents blocks={headingBlocks} />
        </div>
      )}

      <div className="prose blog-article-body mt-10 max-w-none after:clear-both after:block after:content-['']">
        {articleBlocks.length ? <PortableText value={articleBlocks} components={components} /> : (
          <p className="text-charcoal/50">{preview ? 'No article content yet.' : ' '}</p>
        )}
      </div>

      {post.tags?.length > 0 && (
        <div className="mt-10 flex flex-wrap gap-2 border-t border-gold/15 pt-8">
          {post.tags.map((tag) => (
            <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-cream-dark px-2.5 py-1 text-xs text-charcoal/60">
              <Tag className="h-3 w-3" />
              {tag}
            </span>
          ))}
        </div>
      )}

      {post.author && (
        <div className="mt-10 flex items-center gap-4 border-t border-gold/15 pt-8">
          {post.author.image && (
            <Image src={post.author.image} alt={post.author.name} width={56} height={56} className="rounded-full" />
          )}
          <div>
            <p className="font-serif text-base text-brown">{post.author.name}</p>
            {post.author.bio && <p className="text-sm text-charcoal/60">{post.author.bio}</p>}
          </div>
        </div>
      )}

      {post.relatedPosts?.length > 0 && (
        <div className="mt-10">
          <h2 className="font-serif text-2xl font-bold text-brown">Related Posts</h2>
          <ul className="mt-4 flex flex-col gap-2">
            {post.relatedPosts.map((related) => (
              <li key={related.slug}>
                <Link href={`/blog/${related.slug}`} className="text-gold hover:underline">{related.title}</Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
