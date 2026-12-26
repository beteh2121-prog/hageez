export interface PortableTextBlockLike {
  _type: string;
  _key: string;
  style?: string;
  children?: { text?: string; [key: string]: unknown }[];
  bookAsin?: string;
  [key: string]: unknown;
}

export function asPortableTextBlocks(body: unknown): PortableTextBlockLike[] {
  return Array.isArray(body) ? (body as PortableTextBlockLike[]) : [];
}

/** Use one reading-time calculation for draft previews and published articles. */
export function getPortableTextReadingTime(content: unknown): number {
  const blocks = Array.isArray(content) ? content : [];
  const text = blocks.map((raw) => {
    if (!raw || typeof raw !== 'object') return '';
    const block = raw as { children?: unknown[]; body?: unknown };
    if (Array.isArray(block.children)) {
      return block.children.map((child) => {
        if (!child || typeof child !== 'object' || !('text' in child)) return '';
        const value = (child as { text?: unknown }).text;
        return typeof value === 'string' ? value : '';
      }).join(' ');
    }
    return typeof block.body === 'string' ? block.body : '';
  }).join(' ');
  return Math.max(1, Math.ceil(text.trim().split(/\\s+/).filter(Boolean).length / 220));
}
