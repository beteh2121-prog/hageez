import Image from 'next/image';
import type { PortableTextComponents } from '@portabletext/react';
import AffiliateButton from '@/features/books/components/AffiliateButton';
import type { KdpBook } from '@/types';

interface BlogImageValue {
  url?: string;
  asset?: { url?: string };
}

interface ImageBlockValue {
  image?: BlogImageValue;
  url?: string;
  alt?: string;
  caption?: string;
  size?: 'small' | 'medium' | 'full';
  width?: string;
  height?: string;
  alignment?: 'left' | 'center' | 'right';
}

interface YoutubeEmbedValue {
  url: string;
  caption?: string;
  width?: string;
  height?: string;
  alignment?: 'left' | 'center' | 'right';
}

interface AudioEmbedValue {
  audioFile?: { asset?: { url?: string } };
  title: string;
  description?: string;
  width?: string;
  height?: string;
  alignment?: 'left' | 'center' | 'right';
}

interface CalloutBoxValue {
  type: 'info' | 'warning' | 'quote' | 'tip';
  title?: string;
  body: string;
  width?: string;
  height?: string;
  alignment?: 'left' | 'center' | 'right';
}

interface KdpBookEmbedValue {
  bookAsin: string;
  width?: string;
  height?: string;
  alignment?: 'left' | 'center' | 'right';
}

interface TableRow {
  cells: string[];
  isHeader: boolean;
}

interface TableBlockValue {
  caption?: string;
  rows: TableRow[];
  width?: string;
  height?: string;
  alignment?: 'left' | 'center' | 'right';
}

interface LinkMarkValue {
  url?: string;
  openInNewTab?: boolean;
  noFollow?: boolean;
}

interface HighlightMarkValue {
  color?: 'gold' | 'cream' | 'none';
}

interface TextStyleMarkValue { color?: string; backgroundColor?: string; fontFamily?: string; fontSize?: string; }
function safeTextStyle(value: TextStyleMarkValue | undefined): React.CSSProperties {
  const colors = (color?: string) => color && /^#[0-9a-f]{6}$/i.test(color) ? color : undefined;
  const textColor = value?.color === 'initial' ? 'initial' : colors(value?.color);
  const highlightColor = value?.backgroundColor === 'transparent' ? 'transparent' : colors(value?.backgroundColor);
  const fonts = new Set(['Georgia','Arial','Verdana','Tahoma','Times New Roman','Trebuchet MS','Palatino Linotype','Garamond','Courier New','Comic Sans MS','Impact','Noto Sans Ethiopic','Noto Serif Ethiopic','Abyssinica SIL','Roboto','Open Sans','Lato','Montserrat','Merriweather','Lora','Ubuntu','Source Sans 3','Playfair Display','Inter']);
  const safeFontSize = (size?: string) => !!size && /^(?:[8-9]|[1-8][0-9]|9[0-6])px$/.test(size);
  return { ...(textColor ? { color: textColor } : {}), ...(highlightColor ? { backgroundColor: highlightColor } : {}), ...(value?.fontFamily && fonts.has(value.fontFamily) ? { fontFamily: value.fontFamily } : {}), ...(safeFontSize(value?.fontSize) ? { fontSize: value?.fontSize } : {}) };
}
function safeAlign(value: unknown): React.CSSProperties { return typeof value === 'string' && ['left','center','right','justify'].includes(value) ? { textAlign: value as React.CSSProperties['textAlign'] } : {}; }
function safeBlockLayout(value: { width?: string; height?: string; alignment?: string }): React.CSSProperties {
  const width = value.width && /^(?:[1-9]|[1-9]\\d|100)(?:\\.\\d+)?%$/.test(value.width) ? value.width : '100%';
  const height = value.height && /^(?:[6-9]\\d|[1-9]\\d{2}|1[01]\\d{2}|1200)px$/.test(value.height) ? value.height : undefined;
  const alignment = ['left','right','center'].includes(value.alignment ?? '') ? value.alignment : 'center';
  return { width, ...(height ? { height } : {}), maxWidth: '100%', boxSizing: 'border-box', float: alignment === 'left' ? 'left' : alignment === 'right' ? 'right' : 'none', margin: alignment === 'left' ? '1rem 1rem 1rem 0' : alignment === 'right' ? '1rem 0 1rem 1rem' : '1.25rem auto' };
}

const CALLOUT_STYLES: Record<CalloutBoxValue['type'], string> = {
  info: 'bg-blue-50 border-blue-400',
  warning: 'bg-amber-50 border-amber-400',
  quote: 'bg-cream border-gold',
  tip: 'bg-green-50 border-green-400',
};

function extractYoutubeId(value: string): string | null {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (!['youtube.com', 'm.youtube.com', 'youtube-nocookie.com'].includes(host)) return null;
    const parts = url.pathname.split('/').filter(Boolean);
    const id = url.pathname === '/watch' ? url.searchParams.get('v') : ['embed', 'shorts', 'live'].includes(parts[0] ?? '') ? parts[1] : null;
    return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}

function extractBlockText(children: unknown): string {
  if (!Array.isArray(children)) return '';
  return children
    .map((child) => {
      if (typeof child === 'object' && child !== null && 'text' in child) {
        const text = (child as { text?: unknown }).text;
        return typeof text === 'string' ? text : '';
      }
      return '';
    })
    .join('');
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-');
}

/**
 * Builds the Portable Text renderer for blog posts. Takes a pre-fetched
 * map of ASIN -> KdpBook so kdpBookEmbed can render synchronously without
 * an async component (which third-party PortableText typings don't model
 * cleanly) and without an extra database round trip per embed.
 */
export function createPortableTextComponents(bookMap: Record<string, KdpBook>): PortableTextComponents {
  return {
    block: {
      h2: ({ children, value }) => (
        <h2
          id={slugifyHeading(extractBlockText(value.children))}
          className="mb-4 mt-8 font-serif text-2xl font-semibold text-brown"
        >
          {children}
        </h2>
      ),
      h3: ({ children, value }) => (
        <h3
          id={slugifyHeading(extractBlockText(value.children))}
          className="mb-3 mt-6 font-serif text-xl font-semibold text-brown"
        >
          {children}
        </h3>
      ),
      h4: ({ children }) => (
        <h4 className="mb-2 mt-4 font-serif text-lg font-semibold text-brown-light">{children}</h4>
      ),
      blockquote: ({ children }) => (
        <blockquote className="border-l-4 border-gold pl-4 italic text-charcoal/70">{children}</blockquote>
      ),
      normal: ({ children, value }) => <p style={safeAlign((value as { align?: unknown }).align)} className="mb-4 leading-relaxed text-charcoal">{children}</p>,
    },
    marks: {
      link: ({ children, value }) => {
        const linkValue = value as LinkMarkValue | undefined;
        return (
          <a
            href={linkValue?.url}
            target={linkValue?.openInNewTab === false ? undefined : '_blank'}
            rel={linkValue?.noFollow ? 'nofollow noopener noreferrer' : 'noopener noreferrer'}
            className="text-gold underline"
          >
            {children}
          </a>
        );
      },
      textStyle: ({ children, value }) => <span style={safeTextStyle(value as TextStyleMarkValue | undefined)}>{children}</span>,
      highlight: ({ children, value }) => {
        const highlightValue = value as HighlightMarkValue | undefined;
        const colorClass =
          highlightValue?.color === 'gold'
            ? 'bg-gold/20'
            : highlightValue?.color === 'cream'
              ? 'bg-cream-dark'
              : '';
        return <span className={colorClass}>{children}</span>;
      },
    },
    types: {
      imageBlock: ({ value }: { value: ImageBlockValue }) => {
        const imageUrl = value.url ?? value.image?.url ?? value.image?.asset?.url;
        if (!imageUrl) return null;
        return (
          <figure
            style={safeBlockLayout(value)}
            className="my-6"
          >
            <Image
              src={imageUrl}
              alt={value.alt ?? ''}
              width={1200}
              height={800}
              sizes="(max-width: 768px) 100vw, 800px"
              className="w-full rounded-brand-md" style={value.height && /^(?:[6-9]\\d|[1-9]\\d{2}|1[01]\\d{2}|1200)px$/.test(value.height) ? { height: value.height, objectFit: 'contain' } : undefined}
            />
            {value.caption && (
              <figcaption className="mt-2 text-center text-sm italic text-gold">{value.caption}</figcaption>
            )}
          </figure>
        );
      },
      youtubeEmbed: ({ value }: { value: YoutubeEmbedValue }) => {
        const videoId = extractYoutubeId(value.url);
        if (!videoId) return null;
        return (
          <figure className="my-6" style={safeBlockLayout(value)}>
            <div className="overflow-hidden rounded-brand-md" style={value.height && /^(?:[6-9]\\d|[1-9]\\d{2}|1[01]\\d{2}|1200)px$/.test(value.height) ? { height: value.height } : { aspectRatio: '16 / 9' }}>
              <iframe
                src={`https://www.youtube.com/embed/${videoId}`}
                title="YouTube video"
                className="h-full w-full"
                allowFullScreen
              />
            </div>
            {value.caption && <figcaption className="mt-2 text-sm italic text-gold">{value.caption}</figcaption>}
            <p className="mt-1 text-xs text-charcoal/40">Video hosted by YouTube</p>
          </figure>
        );
      },
      audioEmbed: ({ value }: { value: AudioEmbedValue }) => (
        <div style={safeBlockLayout(value)} className="my-6 rounded-brand-md border border-gold/30 bg-cream-dark p-4">
          <p className="font-serif text-base text-brown">{value.title}</p>
          {value.description && <p className="mt-1 text-sm text-charcoal/60">{value.description}</p>}
          <audio controls preload="metadata" className="mt-3 w-full">
            {value.audioFile?.asset?.url && <source src={value.audioFile.asset.url} />}
          </audio>
        </div>
      ),
      calloutBox: ({ value }: { value: CalloutBoxValue }) => (
        <div style={safeBlockLayout(value)} className={`my-6 border-l-4 p-4 ${CALLOUT_STYLES[value.type]}`}>
          {value.title && <p className="mb-1 font-serif font-semibold text-brown">{value.title}</p>}
          <p className={value.type === 'quote' ? 'font-serif italic text-brown' : 'text-charcoal/80'}>
            {value.body}
          </p>
        </div>
      ),
      kdpBookEmbed: ({ value }: { value: KdpBookEmbedValue }) => {
        const book = bookMap[value.bookAsin];
        if (!book) {
          return <p className="text-xs text-gray-400">Book currently unavailable</p>;
        }
        return (
          <div style={safeBlockLayout(value)} className="my-6 flex gap-4 rounded-brand-md border border-gold/20 bg-cream-dark p-4">
            {book.cover_image_url && (
              <Image
                src={book.cover_image_url}
                alt={book.title}
                width={80}
                height={120}
                className="h-[120px] w-[80px] rounded-brand object-cover"
              />
            )}
            <div className="flex flex-col gap-2">
              <p className="font-serif text-base text-brown">{book.title}</p>
              <p className="text-sm text-charcoal/60">by {book.author}</p>
              <AffiliateButton book={book} size="sm" />
            </div>
          </div>
        );
      },
      divider: () => <hr className="gold-divider" />,
      tableBlock: ({ value }: { value: TableBlockValue }) => (
        <div style={safeBlockLayout(value)} className="my-6 overflow-x-auto">
          {value.caption && <p className="mb-2 text-sm italic text-charcoal/60">{value.caption}</p>}
          <table className="h-full w-full border border-gray-200">
            <tbody>
              {value.rows.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  className={row.isHeader ? 'bg-brown text-cream' : rowIndex % 2 === 0 ? 'bg-gray-50' : ''}
                >
                  {row.cells.map((cell, cellIndex) => row.isHeader ? (
                    <th key={cellIndex} scope="col" className="border border-gray-200 px-3 py-2 font-bold">{cell}</th>
                  ) : (
                    <td key={cellIndex} className="border border-gray-200 px-3 py-2">{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ),
    },
  };
}
