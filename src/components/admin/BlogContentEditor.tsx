'use client';

import { useEffect, useRef, useState } from 'react';
import { AlignCenter, AlignLeft, AlignRight, Bold, ImagePlus, Italic, Link2, List, ListOrdered, Redo2, Strikethrough, Underline, Undo2, Video, Minus, Info, BookOpen, Table2, Type } from 'lucide-react';

type PortableBlock = Record<string, unknown> & { _type: string; _key?: string };
type Span = { _type: 'span'; _key: string; text: string; marks: string[] };
const key = (prefix: string) => prefix + '-' + Math.random().toString(36).slice(2, 10);
function esc(value: string) { return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c); }
function htmlFor(blocks: PortableBlock[]) {
  return blocks.map((block) => {
    if (block._type === 'block') {
      const markDefs = Array.isArray(block.markDefs) ? block.markDefs as Record<string, unknown>[] : [];
      const children = Array.isArray(block.children) ? block.children.map((raw) => {
        const span = raw as Record<string, unknown>;
        let text = esc(String(span.text ?? ''));
        const marks = Array.isArray(span.marks) ? span.marks : [];
        if (marks.includes('strong')) text = '<strong>' + text + '</strong>';
        if (marks.includes('em')) text = '<em>' + text + '</em>';
        if (marks.includes('underline')) text = '<u>' + text + '</u>';
        if (marks.includes('strike-through')) text = '<s>' + text + '</s>';
        if (marks.includes('highlight')) text = '<mark>' + text + '</mark>';
        for (const mark of marks) {
          const definition = markDefs.find((item) => item._key === mark && item._type === 'link');
          if (definition && typeof definition.url === 'string') text = '<a href=\"' + esc(definition.url) + '\" data-open-new-tab=\"' + String(definition.openInNewTab !== false) + '\" data-no-follow=\"' + String(Boolean(definition.noFollow)) + '\">' + text + '</a>';
        }
        return text;
      }).join('') : '';
      const style = String(block.style ?? 'normal');
      const tag = style === 'h2' || style === 'h3' || style === 'h4' || style === 'blockquote' ? style : 'p';
      if (block.listItem === 'bullet' || block.listItem === 'number') return '<' + (block.listItem === 'bullet' ? 'ul' : 'ol') + '><li>' + children + '</li></' + (block.listItem === 'bullet' ? 'ul' : 'ol') + '>';
      return '<' + tag + '>' + (children || '<br>') + '</' + tag + '>';
    }
    const raw = esc(JSON.stringify(block));
    if (block._type === 'imageBlock') return '<figure data-editor-block="' + raw + '" contenteditable="false" class="editor-image"><img src="' + esc(String(block.url ?? '')) + '" alt="' + esc(String(block.alt ?? '')) + '"><figcaption>' + esc(String(block.caption ?? '')) + '</figcaption></figure><p><br></p>';
    return '<div data-editor-block="' + raw + '" contenteditable="false" class="editor-embed">▧ ' + esc(block._type) + ' · embedded content preserved</div><p><br></p>';
  }).join('') || '<p><br></p>';
}
function portableFrom(root: HTMLElement): PortableBlock[] {
  const result: PortableBlock[] = [];
  function spans(node: Node, marks: string[] = [], markDefs: Record<string, unknown>[] = []): Span[] {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ? [{ _type: 'span', _key: key('span'), text: node.textContent, marks }] : [];
    if (!(node instanceof HTMLElement) || node.hasAttribute('data-editor-block')) return [];
    const tag = node.tagName.toLowerCase();
    const next = marks.slice();
    if (tag === 'b' || tag === 'strong') next.push('strong');
    if (tag === 'i' || tag === 'em') next.push('em');
    if (tag === 'u') next.push('underline');
    if (tag === 's' || tag === 'strike') next.push('strike-through');
    if (tag === 'mark') next.push('highlight');
    if (tag === 'a') {
      const href = node.getAttribute('href');
      if (href) {
        const markKey = key('link');
        markDefs.push({ _key: markKey, _type: 'link', url: href, openInNewTab: node.getAttribute('data-open-new-tab') !== 'false', noFollow: node.getAttribute('data-no-follow') === 'true' });
        next.push(markKey);
      }
    }
    return Array.from(node.childNodes).flatMap((child) => spans(child, next, markDefs));
  }
  function visit(node: Node) {
    if (!(node instanceof HTMLElement)) return;
    const saved = node.getAttribute('data-editor-block');
    if (saved) { try { result.push(JSON.parse(saved) as PortableBlock); } catch { /* malformed editor metadata */ } return; }
    const tag = node.tagName.toLowerCase();
    if (tag === 'ul' || tag === 'ol') {
      Array.from(node.children).forEach((li) => { const markDefs: Record<string, unknown>[] = []; result.push({ _type: 'block', _key: key('block'), style: 'normal', listItem: tag === 'ul' ? 'bullet' : 'number', markDefs, children: spans(li, [], markDefs) }); });
      return;
    }
    if (['p', 'h2', 'h3', 'h4', 'blockquote'].includes(tag)) {
      const markDefs: Record<string, unknown>[] = [];
      const children = spans(node, [], markDefs);
      if (children.length || tag !== 'p') result.push({ _type: 'block', _key: key('block'), style: tag === 'p' ? 'normal' : tag, markDefs, children: children.length ? children : [{ _type: 'span', _key: key('span'), text: '', marks: [] }] });
      return;
    }
    Array.from(node.childNodes).forEach(visit);
  }
  Array.from(root.childNodes).forEach(visit);
  return result;
}
export default function BlogContentEditor({ value, onChange }: { value: unknown; onChange: (value: PortableBlock[]) => void }) {
  const editor = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const blocks = Array.isArray(value) ? value.filter((x): x is PortableBlock => !!x && typeof x === 'object' && typeof (x as { _type?: unknown })._type === 'string') : [];
  useEffect(() => {
    if (editor.current && !initialized.current) { editor.current.innerHTML = htmlFor(blocks); initialized.current = true; }
  }, [blocks]);
  function sync() { if (editor.current) onChange(portableFrom(editor.current)); }
  function command(name: string, val?: string) { editor.current?.focus(); document.execCommand(name, false, val); sync(); }
  function insert(html: string) { editor.current?.focus(); document.execCommand('insertHTML', false, html); sync(); }
  async function uploadImage(file?: File) {
    if (!file) return;
    setUploadError('');
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'].includes(file.type)) { setUploadError('Choose a JPEG, PNG, WebP, GIF, or AVIF image.'); return; }
    if (file.size > 5 * 1024 * 1024) { setUploadError('Images must be 5 MB or smaller.'); return; }
    const alt = window.prompt('Describe this image for accessibility (required)');
    if (!alt?.trim()) { setUploadError('Alternative text is required before inserting an image.'); return; }
    const caption = window.prompt('Image caption (optional)') ?? '';
    setUploading(true);
    try {
      const data = new FormData(); data.append('file', file);
      const response = await fetch('/api/admin/blog/media', { method: 'POST', body: data, credentials: 'same-origin' });
      const uploaded = await response.json() as { id?: string; url?: string; error?: string };
      if (!response.ok || !uploaded.id || !uploaded.url) { setUploadError(uploaded.error ?? 'Image upload failed.'); return; }
      const block: PortableBlock = { _type: 'imageBlock', _key: key('image'), mediaId: uploaded.id, url: uploaded.url, alt: alt.trim(), caption: caption.trim(), size: 'full', alignment: 'center' };
      insert('<figure data-editor-block="' + esc(JSON.stringify(block)) + '" contenteditable="false" class="editor-image"><img src="' + esc(uploaded.url) + '" alt="' + esc(alt.trim()) + '"><figcaption>' + esc(caption.trim()) + '</figcaption></figure><p><br></p>');
    } catch { setUploadError('Image upload failed because the server could not be reached.'); }
    finally { setUploading(false); }
  }
  function embed(type: string) {
    let block: PortableBlock;
    if (type === 'youtubeEmbed') { const url = window.prompt('Paste the YouTube URL'); if (!url) return; block = { _type: type, _key: key('youtube'), url, caption: '' }; }
    else if (type === 'calloutBox') { const body = window.prompt('Callout text'); if (!body) return; block = { _type: type, _key: key('callout'), type: 'info', title: '', body }; }
    else if (type === 'kdpBookEmbed') { const asin = window.prompt('Enter the 10-character book ASIN'); if (!asin) return; block = { _type: type, _key: key('book'), bookAsin: asin.trim().toUpperCase().slice(0, 10) }; }
    else if (type === 'tableBlock') block = { _type: type, _key: key('table'), caption: '', rows: [{ cells: ['Heading 1', 'Heading 2'], isHeader: true }, { cells: ['Cell 1', 'Cell 2'], isHeader: false }] };
    else block = { _type: 'divider', _key: key('divider'), style: 'gold' };
    insert('<div data-editor-block="' + esc(JSON.stringify(block)) + '" contenteditable="false" class="editor-embed">▧ ' + esc(type) + ' · embedded content</div><p><br></p>');
  }
  function link() { const url = window.prompt('Enter link URL'); if (url) command('createLink', url); }
  function tool(label: string, icon: React.ReactNode, action: () => void) {
    return <button key={label} type="button" title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={action} className="inline-flex h-9 w-9 items-center justify-center rounded text-charcoal/70 hover:bg-white hover:text-brown">{icon}</button>;
  }
  return <div className="overflow-hidden rounded-brand border border-gold/20 bg-white">
    <div role="toolbar" aria-label="Article formatting" className="flex flex-wrap items-center gap-1 border-b border-gold/15 bg-cream-dark/60 p-2">
      <select aria-label="Text style" defaultValue="P" onChange={(e) => command('formatBlock', e.target.value)} className="h-9 rounded border border-gold/20 bg-white px-2 text-sm"><option value="P">Paragraph</option><option value="H2">Heading 2</option><option value="H3">Heading 3</option><option value="H4">Heading 4</option><option value="BLOCKQUOTE">Quote</option></select>
      {tool('Bold', <Bold size={16}/>, () => command('bold'))}{tool('Italic', <Italic size={16}/>, () => command('italic'))}{tool('Underline', <Underline size={16}/>, () => command('underline'))}{tool('Strikethrough', <Strikethrough size={16}/>, () => command('strikeThrough'))}
      {tool('Align left', <AlignLeft size={16}/>, () => command('justifyLeft'))}{tool('Center', <AlignCenter size={16}/>, () => command('justifyCenter'))}{tool('Align right', <AlignRight size={16}/>, () => command('justifyRight'))}
      {tool('Bulleted list', <List size={16}/>, () => command('insertUnorderedList'))}{tool('Numbered list', <ListOrdered size={16}/>, () => command('insertOrderedList'))}{tool('Add link', <Link2 size={16}/>, link)}
      {tool('Undo', <Undo2 size={16}/>, () => command('undo'))}{tool('Redo', <Redo2 size={16}/>, () => command('redo'))}
    </div>
    <div className="flex flex-wrap gap-2 border-b border-gold/15 px-3 py-2">
      <label className={'btn-secondary inline-flex cursor-pointer items-center gap-1 text-xs ' + (uploading ? 'pointer-events-none opacity-50' : '')}><ImagePlus className="h-3.5 w-3.5"/>{uploading ? 'Uploading…' : 'Image'}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="sr-only" disabled={uploading} onChange={(e) => { void uploadImage(e.target.files?.[0]); e.currentTarget.value = ''; }}/></label>
      <button type="button" onClick={() => embed('youtubeEmbed')} className="btn-secondary inline-flex items-center gap-1 text-xs"><Video size={14}/> YouTube</button>
      <button type="button" onClick={() => embed('calloutBox')} className="btn-secondary inline-flex items-center gap-1 text-xs"><Info size={14}/> Callout</button>
      <button type="button" onClick={() => embed('divider')} className="btn-secondary inline-flex items-center gap-1 text-xs"><Minus size={14}/> Divider</button>
      <button type="button" onClick={() => embed('kdpBookEmbed')} className="btn-secondary inline-flex items-center gap-1 text-xs"><BookOpen size={14}/> Book</button>
      <button type="button" onClick={() => embed('tableBlock')} className="btn-secondary inline-flex items-center gap-1 text-xs"><Table2 size={14}/> Table</button>
      <button type="button" onClick={() => command('removeFormat')} className="btn-secondary inline-flex items-center gap-1 text-xs"><Type size={14}/> Clear formatting</button>
    </div>
    {uploadError && <p role="alert" className="border-b border-red-100 bg-red-50 p-3 text-xs text-red-700">{uploadError}</p>}
    <div ref={editor} contentEditable suppressContentEditableWarning role="textbox" aria-label="Article body" aria-multiline="true" onInput={sync} onBlur={sync} data-placeholder="Start writing your article…" className="blog-rich-editor min-h-[520px] px-6 py-6 text-base leading-8 text-charcoal outline-none"/>
    <div className="flex justify-between border-t border-gold/10 bg-cream/40 px-4 py-2 text-xs text-charcoal/45"><span>Click to write · Select text to format · Ctrl/Cmd + Z to undo</span><span>{blocks.length} content items</span></div>
    <style jsx>{`
      .blog-rich-editor:empty:before { content: attr(data-placeholder); color: #9ca3af; pointer-events: none; }
      .blog-rich-editor :global(h2) { font: 600 1.65rem/1.3 Georgia,serif; margin: 1.5rem 0 .6rem; color: #553b2b; }
      .blog-rich-editor :global(h3) { font: 600 1.35rem/1.35 Georgia,serif; margin: 1.25rem 0 .5rem; color: #553b2b; }
      .blog-rich-editor :global(p) { margin: .6rem 0; min-height: 1.5rem; }
      .blog-rich-editor :global(blockquote) { border-left: 4px solid #c49a43; padding-left: 1rem; font-style: italic; }
      .blog-rich-editor :global(ul) { list-style: disc; padding-left: 1.5rem; }
      .blog-rich-editor :global(ol) { list-style: decimal; padding-left: 1.5rem; }
      .blog-rich-editor :global(.editor-image) { margin: 1.25rem auto; max-width: 100%; border: 1px solid #eadfc9; padding: .75rem; text-align: center; }
      .blog-rich-editor :global(.editor-image img) { display: block; max-height: 360px; max-width: 100%; margin: auto; object-fit: contain; }
      .blog-rich-editor :global(.editor-embed) { border: 1px dashed #c49a43; background: #faf6ed; padding: .9rem; margin: 1rem 0; color: #765a2b; border-radius: .4rem; }
    `}</style>
  </div>;
}
