'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';
import { ArrowDown, ArrowUp, Bold, ImagePlus, Italic, Plus, Quote, Trash2 } from 'lucide-react';

type Span = { _type: 'span'; _key: string; text: string; marks: string[] };
type TextBlock = {
  _type: 'block'; _key: string; style?: string; listItem?: 'bullet' | 'number';
  markDefs?: unknown[]; children: Span[]; [key: string]: unknown;
};
type PortableBlock = Record<string, unknown> & { _type: string; _key?: string };

function key(prefix: string) {
  return prefix + '-' + Math.random().toString(36).slice(2, 10);
}

function makeTextBlock(style = 'normal'): TextBlock {
  return { _type: 'block', _key: key('block'), style, markDefs: [], children: [{ _type: 'span', _key: key('span'), text: '', marks: [] }] };
}

function readText(block: PortableBlock) {
  if (!Array.isArray(block.children)) return '';
  return block.children.map((child) => {
    if (typeof child === 'object' && child !== null && 'text' in child && typeof child.text === 'string') return child.text;
    return '';
  }).join('');
}

function updateText(block: PortableBlock, text: string): PortableBlock {
  const first = Array.isArray(block.children) && typeof block.children[0] === 'object' && block.children[0] !== null
    ? block.children[0] as Record<string, unknown> : {};
  return { ...block, children: [{ _type: 'span', _key: typeof first._key === 'string' ? first._key : key('span'), text, marks: Array.isArray(first.marks) ? first.marks : [] }] };
}

function toggleMark(block: PortableBlock, mark: string): PortableBlock {
  const spans = Array.isArray(block.children) ? block.children : [];
  return { ...block, children: spans.map((child) => {
    if (typeof child !== 'object' || child === null) return child;
    const span = child as Record<string, unknown>;
    const marks = Array.isArray(span.marks) ? span.marks.filter((item): item is string => typeof item === 'string') : [];
    return { ...span, marks: marks.includes(mark) ? marks.filter((item) => item !== mark) : [...marks, mark] };
  }) };
}

export default function BlogContentEditor({ value, onChange }: { value: unknown; onChange: (value: PortableBlock[]) => void }) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const blocks = useMemo(() => Array.isArray(value) ? value.filter((item): item is PortableBlock => typeof item === 'object' && item !== null && typeof (item as { _type?: unknown })._type === 'string') : [], [value]);

  async function uploadImage(file?: File) {
    if (!file) return;
    setUploadError('');
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
    if (!allowedTypes.includes(file.type)) {
      setUploadError('Choose a JPEG, PNG, WebP, GIF, or AVIF image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Images must be 5 MB or smaller.');
      return;
    }
    setUploading(true);
    const supabase = createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      setUploadError('Your admin session could not be verified. Please sign in again.');
      setUploading(false);
      return;
    }
    const safeName = file.name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-').slice(-100) || 'image';
    const objectKey = `articles/${crypto.randomUUID()}-${safeName}`;
    const { error: storageError } = await supabase.storage.from('blog-media').upload(objectKey, file, {
      cacheControl: '31536000',
      contentType: file.type,
      upsert: false,
    });
    if (storageError) {
      setUploadError(storageError.message);
      setUploading(false);
      return;
    }
    const { data: publicData } = supabase.storage.from('blog-media').getPublicUrl(objectKey);
    const { data: media, error: mediaError } = await supabase.from('blog_media').insert({
      object_key: objectKey,
      public_url: publicData.publicUrl,
      file_name: file.name,
      mime_type: file.type,
      size_bytes: file.size,
      uploaded_by: userData.user.id,
    }).select('id').single();
    if (mediaError || !media) {
      await supabase.storage.from('blog-media').remove([objectKey]);
      setUploadError(mediaError?.message ?? 'Image metadata could not be saved.');
      setUploading(false);
      return;
    }
    add({
      _type: 'imageBlock',
      _key: key('image'),
      mediaId: media.id,
      url: publicData.publicUrl,
      alt: '',
      caption: '',
      size: 'full',
      alignment: 'center',
    });
    setUploading(false);
  }

  function patch(index: number, changes: Record<string, unknown>) {
    onChange(blocks.map((block, i) => i === index ? { ...block, ...changes } : block));
  }
  function patchText(index: number, text: string) {
    onChange(blocks.map((block, i) => i === index ? updateText(block, text) : block));
  }
  function add(block: PortableBlock) {
    onChange([...blocks, block]);
  }
  function remove(index: number) {
    onChange(blocks.filter((_, i) => i !== index));
  }
  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    const currentBlock = next[index];
    const targetBlock = next[target];
    if (!currentBlock || !targetBlock) return;
    next[index] = targetBlock;
    next[target] = currentBlock;
    onChange(next);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 rounded-brand border border-gold/15 bg-cream-dark/60 p-3">
        <button type="button" onClick={() => add(makeTextBlock())} className="btn-secondary inline-flex items-center gap-1 text-xs"><Plus className="h-3 w-3" /> Paragraph</button>
        <label className={`btn-secondary inline-flex cursor-pointer items-center gap-1 text-xs ${uploading ? 'pointer-events-none opacity-50' : ''}`}>
          <ImagePlus className="h-3 w-3" /> {uploading ? 'Uploading…' : 'Add image'}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="sr-only" disabled={uploading} onChange={(event) => { void uploadImage(event.target.files?.[0]); event.currentTarget.value = ''; }} />
        </label>
        <button type="button" onClick={() => add(makeTextBlock('h2'))} className="btn-secondary text-xs">Heading 2</button>
        <button type="button" onClick={() => add(makeTextBlock('h3'))} className="btn-secondary text-xs">Heading 3</button>
        <button type="button" onClick={() => add(makeTextBlock('blockquote'))} className="btn-secondary inline-flex items-center gap-1 text-xs"><Quote className="h-3 w-3" /> Quote</button>
        <button type="button" onClick={() => add({ ...makeTextBlock(), listItem: 'bullet' })} className="btn-secondary text-xs">Bullet list</button>
        <button type="button" onClick={() => add({ ...makeTextBlock(), listItem: 'number' })} className="btn-secondary text-xs">Numbered list</button>
        <button type="button" onClick={() => add({ _type: 'youtubeEmbed', _key: key('youtube'), url: '', caption: '' })} className="btn-secondary text-xs">YouTube</button>
        <button type="button" onClick={() => add({ _type: 'calloutBox', _key: key('callout'), type: 'info', title: '', body: '' })} className="btn-secondary text-xs">Callout</button>
        <button type="button" onClick={() => add({ _type: 'divider', _key: key('divider'), style: 'gold' })} className="btn-secondary text-xs">Divider</button>
        <button type="button" onClick={() => add({ _type: 'kdpBookEmbed', _key: key('book'), bookAsin: '' })} className="btn-secondary text-xs">Book embed</button>
      </div>

      {uploadError && <p role="alert" className="rounded-brand border border-red-200 bg-red-50 p-3 text-xs text-red-700">{uploadError}</p>}
      {blocks.length === 0 && <p className="rounded-brand border border-dashed border-gold/30 p-8 text-center text-sm text-charcoal/50">Add a paragraph or content block to begin writing.</p>}

      {blocks.map((block, index) => {
        const isText = block._type === 'block';
        const text = isText ? readText(block) : '';
        const spans = Array.isArray(block.children) ? block.children : [];
        const canEditText = spans.length <= 1 && (!Array.isArray(block.markDefs) || block.markDefs.length === 0);
        const marks = spans.length && typeof spans[0] === 'object' && spans[0] !== null && 'marks' in spans[0] && Array.isArray(spans[0].marks) ? spans[0].marks as string[] : [];
        return (
          <section key={String(block._key ?? index)} className="rounded-brand border border-gold/15 bg-white p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-charcoal/45">{isText ? (block.listItem ? block.listItem + ' list item' : String(block.style ?? 'paragraph')) : String(block._type)}</span>
              <div className="flex items-center gap-1">
                <button type="button" aria-label="Move block up" disabled={index === 0} onClick={() => move(index, -1)} className="rounded p-1 text-charcoal/50 hover:bg-cream disabled:opacity-25"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" aria-label="Move block down" disabled={index === blocks.length - 1} onClick={() => move(index, 1)} className="rounded p-1 text-charcoal/50 hover:bg-cream disabled:opacity-25"><ArrowDown className="h-4 w-4" /></button>
                <button type="button" aria-label="Remove block" onClick={() => remove(index)} className="rounded p-1 text-red-500 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
            {isText ? (
              <>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <select aria-label="Text style" value={String(block.style ?? 'normal')} onChange={(event) => patch(index, { style: event.target.value })} className="rounded border border-gold/20 px-2 py-1 text-xs">
                    <option value="normal">Paragraph</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="h4">Heading 4</option><option value="blockquote">Blockquote</option><option value="pullQuote">Pull quote</option><option value="caption">Caption</option>
                  </select>
                  <select aria-label="List style" value={String(block.listItem ?? '')} onChange={(event) => patch(index, { listItem: event.target.value || undefined })} className="rounded border border-gold/20 px-2 py-1 text-xs">
                    <option value="">No list</option><option value="bullet">Bullet</option><option value="number">Numbered</option>
                  </select>
                  <button type="button" aria-label="Toggle bold" aria-pressed={marks.includes('strong')} onClick={() => patch(index, toggleMark(block, 'strong'))} className="rounded border border-gold/20 p-1.5 aria-pressed:bg-cream"><Bold className="h-4 w-4" /></button>
                  <button type="button" aria-label="Toggle italic" aria-pressed={marks.includes('em')} onClick={() => patch(index, toggleMark(block, 'em'))} className="rounded border border-gold/20 p-1.5 aria-pressed:bg-cream"><Italic className="h-4 w-4" /></button>
                </div>
                {canEditText ? (
                  <textarea value={text} onChange={(event) => patchText(index, event.target.value)} rows={Math.min(8, Math.max(2, Math.ceil(text.length / 90)))} className="w-full rounded border border-gold/15 p-3 text-sm leading-6 outline-none focus:border-gold" placeholder="Write this block…" />
                ) : (
                  <p className="rounded bg-amber-50 p-3 text-xs text-amber-800">This text contains multiple styled or linked spans. It is shown read-only here to avoid removing existing formatting. A full inline-format editor is planned next.</p>
                )}
              </>
            ) : block._type === 'imageBlock' ? (
              <div className="grid gap-2">
                {typeof block.url === 'string' && <Image src={block.url} alt={String(block.alt ?? '')} width={1200} height={800} unoptimized className="max-h-64 w-auto rounded border border-gold/15 object-contain" />}
                <input value={String(block.alt ?? '')} onChange={(event) => patch(index, { alt: event.target.value })} className="w-full rounded border border-gold/15 p-2 text-sm" placeholder="Alternative text (required before saving)" aria-label="Image alternative text" />
                <input value={String(block.caption ?? '')} onChange={(event) => patch(index, { caption: event.target.value })} className="w-full rounded border border-gold/15 p-2 text-sm" placeholder="Image caption (optional)" aria-label="Image caption" />
                <div className="grid gap-2 sm:grid-cols-2">
                  <select value={String(block.size ?? 'full')} onChange={(event) => patch(index, { size: event.target.value })} className="rounded border border-gold/15 p-2 text-sm" aria-label="Image size">
                    <option value="small">Small</option><option value="medium">Medium</option><option value="full">Full width</option>
                  </select>
                  <select value={String(block.alignment ?? 'center')} onChange={(event) => patch(index, { alignment: event.target.value })} className="rounded border border-gold/15 p-2 text-sm" aria-label="Image alignment">
                    <option value="left">Left</option><option value="center">Center</option><option value="right">Right</option>
                  </select>
                </div>
              </div>
            ) : block._type === 'youtubeEmbed' ? (
              <div className="grid gap-2">
                <input value={String(block.url ?? '')} onChange={(event) => patch(index, { url: event.target.value })} className="w-full rounded border border-gold/15 p-2 text-sm" placeholder="https://www.youtube.com/watch?v=…" />
                <input value={String(block.caption ?? '')} onChange={(event) => patch(index, { caption: event.target.value })} className="w-full rounded border border-gold/15 p-2 text-sm" placeholder="Video caption (optional)" />
              </div>
            ) : block._type === 'calloutBox' ? (
              <div className="grid gap-2">
                <select value={String(block.type ?? 'info')} onChange={(event) => patch(index, { type: event.target.value })} className="rounded border border-gold/15 p-2 text-sm"><option value="info">Information</option><option value="warning">Warning</option><option value="quote">Quote</option><option value="tip">Tip</option></select>
                <input value={String(block.title ?? '')} onChange={(event) => patch(index, { title: event.target.value })} className="rounded border border-gold/15 p-2 text-sm" placeholder="Callout title (optional)" />
                <textarea value={String(block.body ?? '')} onChange={(event) => patch(index, { body: event.target.value })} rows={3} className="rounded border border-gold/15 p-2 text-sm" placeholder="Callout text" />
              </div>
            ) : block._type === 'kdpBookEmbed' ? (
              <input value={String(block.bookAsin ?? '')} onChange={(event) => patch(index, { bookAsin: event.target.value.toUpperCase().slice(0, 10) })} className="w-full rounded border border-gold/15 p-2 text-sm" placeholder="10-character book ASIN" maxLength={10} />
            ) : block._type === 'divider' ? (
              <p className="py-2 text-sm text-charcoal/50">A decorative divider will appear in the article.</p>
            ) : (
              <p className="text-xs text-charcoal/50">This existing “{block._type}” block is preserved as-is. Editing its media fields will be available in the media-library stage.</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
