'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { Trash2, ArrowUp, ArrowDown, Plus, GripVertical, Palette, FolderOpen, Search, X } from 'lucide-react';
import { AlignCenter, AlignLeft, AlignRight, Bold, ImagePlus, Italic, Link2, Unlink, List, ListOrdered, Redo2, Strikethrough, Underline, Undo2, Video, Minus, Info, BookOpen, Table2, Type } from 'lucide-react';

type PortableBlock = Record<string, unknown> & { _type: string; _key?: string };
type Span = { _type: 'span'; _key: string; text: string; marks: string[] };
const key = (prefix: string) => prefix + '-' + Math.random().toString(36).slice(2, 10);
function esc(value: string) { return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c); }

function youtubeVideoId(value: string): string | null {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') { const id = url.pathname.split('/').filter(Boolean)[0]; return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null; }
    if (!['youtube.com', 'm.youtube.com', 'youtube-nocookie.com'].includes(host)) return null;
    const parts = url.pathname.split('/').filter(Boolean);
    const id = url.pathname === '/watch' ? url.searchParams.get('v') : ['embed', 'shorts', 'live'].includes(parts[0] ?? '') ? parts[1] : null;
    return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
  } catch { return null; }
}
function blockLayoutStyle(block: PortableBlock) {
  const width = /^(?:[1-9]|[1-9]\d|100)(?:\.\d+)?%$/.test(String(block.width)) ? String(block.width) : '100%';
  const height = /^(?:[6-9]\d|[1-9]\d{2}|1[01]\d{2}|1200)px$/.test(String(block.height)) ? String(block.height) : '';
  const alignment = ['left','right','center'].includes(String(block.alignment)) ? String(block.alignment) : 'center';
  const float = alignment === 'left' ? 'left' : alignment === 'right' ? 'right' : 'none';
  const margin = alignment === 'left' ? '1rem 1rem 1rem 0' : alignment === 'right' ? '1rem 0 1rem 1rem' : '1.25rem auto';
  return 'width:' + width + ';' + (height ? 'height:' + height + ';' : '') + 'float:' + float + ';margin:' + margin + ';max-width:100%;box-sizing:border-box;';
}
function resizeHandlesHtml() {
  return ['n','ne','e','se','s','sw','w','nw'].map((direction) => '<span contenteditable="false" class="editor-resize-handle editor-resize-' + direction + '" data-resize="' + direction + '" title="Drag to resize" aria-label="Drag to resize"></span>').join('');
}
function embeddedBlockHtml(block: PortableBlock, raw: string) {
  const type = block._type;
  const layout = blockLayoutStyle(block);
  if (type === 'youtubeEmbed') {
    const id = youtubeVideoId(String(block.url ?? ''));
    const preview = id
      ? '<div class="editor-video-frame"><iframe src="https://www.youtube.com/embed/' + id + '" title="YouTube video" loading="lazy" allowfullscreen></iframe></div>'
      : '<p>Invalid YouTube URL</p>';
    return '<figure data-editor-block="' + raw + '" contenteditable="false" draggable="true" style="' + layout + '" class="editor-embed editor-youtube">' + preview + (block.caption ? '<figcaption class="editor-video-caption">' + esc(String(block.caption)) + '</figcaption>' : '') + '<p class="editor-video-credit">Video hosted by YouTube</p>' + resizeHandlesHtml() + '</figure><p><br></p>';
  }
  if (type === 'calloutBox') {
    const calloutType = ['info','warning','quote','tip'].includes(String(block.type)) ? String(block.type) : 'info';
    return '<div data-editor-block="' + raw + '" contenteditable="false" draggable="true" style="' + layout + '" class="editor-embed editor-callout editor-callout-' + calloutType + '">' + (block.title ? '<p class="editor-callout-title">' + esc(String(block.title)) + '</p>' : '') + '<p>' + esc(String(block.body ?? '')) + '</p>' + resizeHandlesHtml() + '</div><p><br></p>';
  }
  if (type === 'kdpBookEmbed') {
    return '<div data-editor-block="' + raw + '" contenteditable="false" draggable="true" style="' + layout + '" class="editor-embed editor-book"><strong>Book promotion</strong><p>ASIN: ' + esc(String(block.bookAsin ?? '')) + '</p>' + resizeHandlesHtml() + '</div><p><br></p>';
  }
  if (type === 'audioEmbed') {
    const audioUrl = String((block.audioFile as { asset?: { url?: string } } | undefined)?.asset?.url ?? '');
    const player = /^https:\/\//i.test(audioUrl) ? '<audio controls preload="metadata" src="' + esc(audioUrl) + '"></audio>' : '';
    return '<div data-editor-block="' + raw + '" contenteditable="false" draggable="true" style="' + layout + '" class="editor-embed editor-audio"><strong>' + esc(String(block.title || 'Audio')) + '</strong><p>' + esc(String(block.description ?? '')) + '</p>' + player + resizeHandlesHtml() + '</div><p><br></p>';
  }
  return '<div data-editor-block="' + raw + '" contenteditable="false" draggable="true" class="editor-embed"><strong>' + esc(type.replace(/([A-Z])/g, ' $1').replace(/Block$/, '').replace(/Embed$/, '')) + '</strong><p>Existing content block preserved.</p></div><p><br></p>';
}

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
          if (definition && typeof definition.url === 'string' && /^(https?:|mailto:)/i.test(definition.url)) text = '<a href=\"' + esc(definition.url) + '\" data-open-new-tab=\"' + String(definition.openInNewTab !== false) + '\" data-no-follow=\"' + String(Boolean(definition.noFollow)) + '\">' + text + '</a>';
          const textStyle = markDefs.find((item) => item._key === mark && item._type === 'textStyle');
          if (textStyle) { const validColor = (v: unknown) => typeof v === 'string' && (/^#[0-9a-f]{6}$/i.test(v) || v === 'initial'); const validFont = (v: unknown) => typeof v === 'string' && ['Georgia','Arial','Verdana','Tahoma','Times New Roman','Trebuchet MS','Palatino Linotype','Garamond','Courier New','Comic Sans MS','Impact','Noto Sans Ethiopic','Noto Serif Ethiopic','Abyssinica SIL','Roboto','Open Sans','Lato','Montserrat','Merriweather','Lora','Ubuntu','Source Sans 3','Playfair Display','Inter'].includes(v); const validSize = (v: unknown) => typeof v === 'string' && /^(?:[8-9]|[1-8][0-9]|9[0-6])px$/.test(v); const css = [validColor(textStyle.color) && 'color:' + textStyle.color, (typeof textStyle.backgroundColor === 'string' && (/^#[0-9a-f]{6}$/i.test(textStyle.backgroundColor) || textStyle.backgroundColor === 'transparent')) && 'background-color:' + textStyle.backgroundColor, validFont(textStyle.fontFamily) && 'font-family:' + textStyle.fontFamily, validSize(textStyle.fontSize) && 'font-size:' + textStyle.fontSize].filter(Boolean).join(';'); if (css) text = '<span style=\"' + esc(css) + '\">' + text + '</span>'; }
        }
        return text;
      }).join('') : '';
      const style = String(block.style ?? 'normal');
      const tag = style === 'h2' || style === 'h3' || style === 'h4' || style === 'blockquote' ? style : 'p';
      if (block.listItem === 'bullet' || block.listItem === 'number') return '<' + (block.listItem === 'bullet' ? 'ul' : 'ol') + '><li>' + children + '</li></' + (block.listItem === 'bullet' ? 'ul' : 'ol') + '>';
      const align = ['left','center','right','justify'].includes(String(block.align)) ? String(block.align) : '';
      return '<' + tag + (align ? ' style="text-align:' + align + '"' : '') + '>' + (children || '<br>') + '</' + tag + '>';
    }
    const raw = esc(JSON.stringify(block));
    if (block._type === 'tableBlock') { const rows = Array.isArray(block.rows) ? block.rows as { cells?: string[]; isHeader?: boolean }[] : []; return '<div data-editor-block=\"' + raw + '\" class=\"editor-table-frame\" style=\"' + blockLayoutStyle(block) + '\" draggable=\"true\"><table data-editor-table=\"true\" class=\"editor-table\"><tbody>' + rows.map((row) => '<tr>' + (Array.isArray(row.cells) ? row.cells : []).map((cell) => row.isHeader ? '<th contenteditable=\"true\">' + esc(String(cell)) + '</th>' : '<td contenteditable=\"true\">' + esc(String(cell)) + '</td>').join('') + '</tr>').join('') + '</tbody></table>' + resizeHandlesHtml() + '</div><p><br></p>'; }
    if (block._type === 'imageBlock') { const align = ['left','center','right'].includes(String(block.alignment)) ? String(block.alignment) : 'center'; return '<figure data-editor-block="' + raw + '" contenteditable="false" draggable="true" class="editor-image" style="' + blockLayoutStyle(block) + 'text-align:' + align + ';"><img src="' + esc(String(block.url ?? '')) + '" alt="' + esc(String(block.alt ?? '')) + '"><figcaption>' + esc(String(block.caption ?? '')) + '</figcaption>' + resizeHandlesHtml() + '</figure><p><br></p>'; }
    if (block._type === 'divider') return '<hr data-editor-block="' + raw + '" contenteditable="false" draggable="true" class="editor-divider" aria-label="Article divider"><p><br></p>';
    return embeddedBlockHtml(block, raw);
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
    if (tag === 'a') { const href = node.getAttribute('href'); if (href && /^(https?:|mailto:)/i.test(href)) { const markKey = key('link'); markDefs.push({ _key: markKey, _type: 'link', url: href, openInNewTab: node.getAttribute('data-open-new-tab') !== 'false', noFollow: node.getAttribute('data-no-follow') === 'true' }); next.push(markKey); } }
    if (tag === 'span') { const css = node.style; const mark: Record<string, unknown> = { _key: key('textstyle'), _type: 'textStyle' }; const color = css.color.match(/[0-9]+/g); if (/^#[0-9a-f]{6}$/i.test(css.color)) mark.color = css.color; else if (css.color === 'initial') mark.color = 'initial'; else if (color && color.length >= 3) mark.color = '#' + color.slice(0,3).map(v=>Number(v).toString(16).padStart(2,'0')).join(''); const bg = css.backgroundColor.match(/[0-9]+/g); if (/^#[0-9a-f]{6}$/i.test(css.backgroundColor)) mark.backgroundColor = css.backgroundColor; else if (css.backgroundColor === 'transparent') mark.backgroundColor = 'transparent'; else if (bg && bg.length >= 3) mark.backgroundColor = '#' + bg.slice(0,3).map(v=>Number(v).toString(16).padStart(2,'0')).join(''); const font = (css.fontFamily.replace(/[\"']/g,'').split(',')[0] ?? '').trim(); if (['Georgia','Arial','Verdana','Tahoma','Times New Roman','Trebuchet MS','Palatino Linotype','Garamond','Courier New','Comic Sans MS','Impact','Noto Sans Ethiopic','Noto Serif Ethiopic','Abyssinica SIL','Roboto','Open Sans','Lato','Montserrat','Merriweather','Lora','Ubuntu','Source Sans 3','Playfair Display','Inter'].includes(font)) mark.fontFamily=font; if (/^(?:[8-9]|[1-8][0-9]|9[0-6])px$/.test(css.fontSize)) mark.fontSize=css.fontSize; if (Object.keys(mark).length>2) { markDefs.push(mark); next.push(String(mark._key)); } }
    return Array.from(node.childNodes).flatMap((child) => spans(child, next, markDefs));
  }
  function visit(node: Node) {
    // Chromium may create DIVs for Enter in contentEditable. Preserve their text
    // as normal Portable Text paragraphs instead of silently dropping it.
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? '';
      if (text.trim()) result.push({ _type: 'block', _key: key('block'), style: 'normal', markDefs: [], children: [{ _type: 'span', _key: key('span'), text, marks: [] }] });
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    const saved = node.getAttribute('data-editor-block');
    const tag = node.tagName.toLowerCase();
    if (node.classList.contains('editor-table-frame')) { const savedTable = node.getAttribute('data-editor-block'); const table = node.querySelector('table'); if (savedTable && table) { try { const block = JSON.parse(savedTable) as PortableBlock; block.rows = Array.from((table as HTMLTableElement).rows).map((row) => ({ cells: Array.from(row.cells).map((cell) => cell.textContent ?? ''), isHeader: row.querySelector('th') !== null })); const width = node.style.width, height = node.style.height; const alignment = node.style.float === 'left' ? 'left' : node.style.float === 'right' ? 'right' : 'center'; if (/^(?:[1-9]|[1-9]\d|100)(?:\.\d+)?%$/.test(width)) block.width = width; if (height) block.height = height; block.alignment = alignment; result.push(block); } catch { /* malformed table metadata */ } } return; }
    if (tag === 'table' && node.hasAttribute('data-editor-table')) return;
    if (tag === 'figure' && node.classList.contains('editor-image') && saved) { try { const block = JSON.parse(saved) as PortableBlock; const width = node.style.width, height = node.style.height; if (/^(?:[1-9]|[1-9]\d|100)(?:\.\d+)?%$/.test(width)) block.width = width; if (height) block.height = height; block.alignment = node.style.float === 'left' ? 'left' : node.style.float === 'right' ? 'right' : 'center'; result.push(block); } catch { /* malformed image metadata */ } return; }
    if (saved) { try { const block = JSON.parse(saved) as PortableBlock; const width = node.style.width, height = node.style.height; const alignment = node.style.float === 'left' ? 'left' : node.style.float === 'right' ? 'right' : 'center'; if (/^(?:[1-9]|[1-9]\d|100)(?:\.\d+)?%$/.test(width)) block.width = width; if (height) block.height = height; if (['left','right','center'].includes(alignment)) block.alignment = alignment; result.push(block); } catch { /* malformed editor metadata */ } return; }
    if (tag === 'ul' || tag === 'ol') {
      Array.from(node.children).forEach((li) => { const markDefs: Record<string, unknown>[] = []; result.push({ _type: 'block', _key: key('block'), style: 'normal', listItem: tag === 'ul' ? 'bullet' : 'number', markDefs, children: spans(li, [], markDefs) }); });
      return;
    }
    if (['p', 'div', 'h2', 'h3', 'h4', 'blockquote'].includes(tag)) {
      const markDefs: Record<string, unknown>[] = [];
      const children = spans(node, [], markDefs);
      const style = tag === 'h2' || tag === 'h3' || tag === 'h4' || tag === 'blockquote' ? tag : 'normal';
      if (children.length || tag !== 'p') { const align = ['left','center','right','justify'].includes(node.style.textAlign) ? node.style.textAlign : undefined; result.push({ _type: 'block', _key: key('block'), style, ...(align ? { align } : {}), markDefs, children: children.length ? children : [{ _type: 'span', _key: key('span'), text: '', marks: [] }] }); }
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
  const [customFontSize, setCustomFontSize] = useState('16');
  const [fontSizeChoice, setFontSizeChoice] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [mediaLibraryOpen, setMediaLibraryOpen] = useState(false);
  const [mediaItems, setMediaItems] = useState<{ id: string; url: string; file_name: string; mime_type: string; size_bytes: number; width: number | null; height: number | null; alt_text: string | null; caption: string | null; created_at: string }[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaError, setMediaError] = useState('');
  const [mediaSearch, setMediaSearch] = useState('');
  const [mediaOffset, setMediaOffset] = useState(0);
  const [mediaTotal, setMediaTotal] = useState(0);
  const [selectedItem, setSelectedItem] = useState<HTMLElement | null>(null);
  const [tableSelected, setTableSelected] = useState<HTMLTableElement | null>(null);
  const dragged = useRef<HTMLElement | null>(null);
  const imageResize = useRef<{ element: HTMLElement; direction: string; startX: number; startY: number; startWidth: number; startHeight: number; editorWidth: number } | null>(null);
  const savedRange = useRef<Range | null>(null);
  const historyPast = useRef<string[]>([]);
  const historyFuture = useRef<string[]>([]);
  const lastSnapshot = useRef('');
  const blocks = Array.isArray(value) ? value.filter((x): x is PortableBlock => !!x && typeof x === 'object' && typeof (x as { _type?: unknown })._type === 'string') : [];
  useEffect(() => {
    if (editor.current && !initialized.current) {
      editor.current.innerHTML = htmlFor(blocks);
      lastSnapshot.current = editor.current.innerHTML;
      initialized.current = true;
    }
  }, [blocks]);
  function sync() {
    if (!editor.current) return;
    const snapshot = editor.current.innerHTML;
    if (snapshot !== lastSnapshot.current) {
      historyPast.current.push(lastSnapshot.current);
      if (historyPast.current.length > 100) historyPast.current.shift();
      historyFuture.current = [];
      lastSnapshot.current = snapshot;
    }
    onChange(portableFrom(editor.current));
  }
  function restoreHistory(snapshot: string) {
    const root = editor.current;
    if (!root) return;
    root.innerHTML = snapshot;
    lastSnapshot.current = snapshot;
    savedRange.current = null;
    selectItem(null);
    onChange(portableFrom(root));
    root.focus();
  }
  function undo() {
    if (!historyPast.current.length) return;
    const current = editor.current?.innerHTML ?? lastSnapshot.current;
    const previous = historyPast.current.pop();
    if (previous === undefined) return;
    historyFuture.current.push(current);
    restoreHistory(previous);
  }
  function redo() {
    if (!historyFuture.current.length) return;
    const current = editor.current?.innerHTML ?? lastSnapshot.current;
    const next = historyFuture.current.pop();
    if (next === undefined) return;
    historyPast.current.push(current);
    restoreHistory(next);
  }
  function rememberSelection() { const selection=window.getSelection(); if (selection?.rangeCount && editor.current?.contains(selection.anchorNode)) savedRange.current=selection.getRangeAt(0).cloneRange(); }
  function restoreSelection() { const root=editor.current; const selection=window.getSelection(); if (!root || !selection) return false; root.focus(); if (savedRange.current && root.contains(savedRange.current.commonAncestorContainer)) { selection.removeAllRanges(); selection.addRange(savedRange.current); return true; } return false; }
  function selectItem(item: HTMLElement | null) { selectedItem?.classList.remove('editor-item-selected'); item?.classList.add('editor-item-selected'); setSelectedItem(item); setTableSelected(item?.classList.contains('editor-table-frame') ? item.querySelector('table') : item?.tagName.toLowerCase() === 'table' ? item as HTMLTableElement : null); }
  function beginImageResize(event: React.PointerEvent<HTMLDivElement>) {
    const handle = (event.target as HTMLElement).closest('[data-resize]');
    const element = handle?.closest('.editor-image,.editor-table-frame,.editor-embed') as HTMLElement | null;
    if (!handle || !element || !editor.current) return;
    event.preventDefault(); event.stopPropagation(); selectItem(element);
    imageResize.current = { element, direction: handle.getAttribute('data-resize') ?? 'se', startX: event.clientX, startY: event.clientY, startWidth: element.getBoundingClientRect().width, startHeight: element.getBoundingClientRect().height, editorWidth: editor.current.clientWidth };
    (event.currentTarget as HTMLDivElement).setPointerCapture(event.pointerId);
  }
  function moveImageResize(event: React.PointerEvent<HTMLDivElement>) {
    const drag = imageResize.current; if (!drag) return; event.preventDefault();
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY, { element, direction } = drag;
    if (direction.includes('e') || direction.includes('w')) {
      const nextWidth = drag.startWidth + (direction.includes('w') ? -dx : dx);
      element.style.width = Math.max(10, Math.min(100, nextWidth / drag.editorWidth * 100)).toFixed(1) + '%';
    }
    if (direction.includes('n') || direction.includes('s')) {
      const nextHeight = drag.startHeight + (direction.includes('n') ? -dy : dy);
      element.style.height = Math.max(60, Math.min(1200, nextHeight)).toFixed(0) + 'px';
    }
    const raw = element.getAttribute('data-editor-block');
    if (raw) { try { const block = JSON.parse(raw) as PortableBlock; block.width = element.style.width || (element.getBoundingClientRect().width / drag.editorWidth * 100).toFixed(1) + '%'; if (element.style.height) block.height = element.style.height; element.setAttribute('data-editor-block', JSON.stringify(block)); } catch { /* keep the visual resize */ } }
  }
  function endImageResize() { if (!imageResize.current) return; imageResize.current = null; sync(); }
  function deleteSelected() { if (!selectedItem?.isConnected) return; const next = selectedItem.nextElementSibling; selectedItem.remove(); if (next?.tagName.toLowerCase() === 'p' && !next.textContent?.trim() && next.innerHTML === '<br>') next.remove(); selectItem(null); sync(); editor.current?.focus(); }
  function moveSelected(direction: -1 | 1) { if (!selectedItem?.isConnected) return; const sibling = direction < 0 ? selectedItem.previousElementSibling : selectedItem.nextElementSibling; if (!sibling) return; if (direction < 0) selectedItem.parentElement?.insertBefore(selectedItem, sibling); else selectedItem.parentElement?.insertBefore(sibling, selectedItem); sync(); }
  function updateSelectedBlockLayout(width?: '25%' | '33%' | '50%' | '66%' | '75%' | '100%', alignment?: 'left' | 'center' | 'right') {
    if (!selectedItem?.hasAttribute('data-editor-block') || selectedItem.classList.contains('editor-divider')) return;
    const raw = selectedItem.getAttribute('data-editor-block');
    if (!raw) return;
    try {
      const block = JSON.parse(raw) as PortableBlock;
      if (width) { block.width = width; selectedItem.style.width = width; }
      if (alignment) block.alignment = alignment;
      const nextAlignment = alignment ?? String(block.alignment ?? 'center');
      selectedItem.style.float = nextAlignment === 'left' ? 'left' : nextAlignment === 'right' ? 'right' : 'none';
      selectedItem.style.margin = nextAlignment === 'left' ? '1rem 1rem 1rem 0' : nextAlignment === 'right' ? '1rem 0 1rem 1rem' : '1.25rem auto';
      selectedItem.style.maxWidth = '100%';
      if (selectedItem.classList.contains('editor-image')) selectedItem.style.textAlign = nextAlignment;
      selectedItem.setAttribute('data-editor-block', JSON.stringify(block));
      sync();
    } catch { /* keep the visual selection unchanged if metadata is invalid */ }
  }
  function editTable(action: 'row' | 'column' | 'remove-row' | 'remove-column') { if (!tableSelected) return; const rows = Array.from(tableSelected.rows); if (action === 'row') { const row = tableSelected.insertRow(); for (let i=0;i<(rows[0]?.cells.length ?? 2);i++) { const cell=row.insertCell(); cell.contentEditable='true'; cell.textContent='New cell'; } } else if (action === 'column') rows.forEach(row => { const cell=row.insertCell(); cell.contentEditable='true'; cell.textContent='New cell'; }); else if (action === 'remove-row' && rows.length>1) rows[rows.length-1]?.remove(); else if (action === 'remove-column' && (rows[0]?.cells.length ?? 0)>1) rows.forEach(row=>row.deleteCell(row.cells.length-1)); sync(); }
  function applyInlineStyle(property: 'color' | 'backgroundColor' | 'fontFamily' | 'fontSize', value: string) {
    if (!restoreSelection()) return false;
    const root=editor.current;
    const selection=window.getSelection();
    if (!root || !selection || !selection.rangeCount) return false;
    const range=selection.getRangeAt(0).cloneRange();
    if (range.collapsed || !root.contains(range.commonAncestorContainer)) return false;
    const span=document.createElement('span');
    const cssProperty=property.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
    try {
      const contents=range.extractContents();
      // Replace or clear the selected style rather than nesting conflicting
      // spans whose inner values would override the newly selected value.
      const fragmentSpans = contents.querySelectorAll?.('span') ?? [];
      fragmentSpans.forEach((item) => item.style.removeProperty(cssProperty));
      span.style.setProperty(cssProperty, value || (property === 'color' ? 'initial' : property === 'backgroundColor' ? 'transparent' : ''));
      span.appendChild(contents);
      range.insertNode(span);
      const appliedRange=document.createRange();
      appliedRange.selectNodeContents(span);
      selection.removeAllRanges();
      selection.addRange(appliedRange);
      savedRange.current=appliedRange.cloneRange();
      sync();
      return true;
    } catch {
      return false;
    }
  }
  function command(name: string, val?: string) { restoreSelection(); document.execCommand(name, false, val); rememberSelection(); sync(); }
  function insert(html: string) {
    const root = editor.current;
    if (!root) return;
    const selection = window.getSelection();
    const activeRange = selection?.rangeCount && root.contains(selection.anchorNode)
      ? selection.getRangeAt(0).cloneRange()
      : savedRange.current && root.contains(savedRange.current.commonAncestorContainer)
        ? savedRange.current.cloneRange()
        : null;
    root.focus();
    const markup = html.replace(/<p><br><\/?p>$/i, '').replace(/<p><br><\/p>$/i, '');
    if (!activeRange) {
      root.insertAdjacentHTML('beforeend', markup);
      const paragraph = document.createElement('p');
      paragraph.innerHTML = '<br>';
      root.appendChild(paragraph);
      const caret = document.createRange();
      caret.selectNodeContents(paragraph);
      caret.collapse(true);
      selection?.removeAllRanges();
      selection?.addRange(caret);
      savedRange.current = caret.cloneRange();
      sync();
      return;
    }

    selection?.removeAllRanges();
    selection?.addRange(activeRange);
    activeRange.deleteContents();
    const startNode = activeRange.startContainer instanceof HTMLElement
      ? activeRange.startContainer
      : activeRange.startContainer.parentElement;
    const textBlock = startNode?.closest('p,h2,h3,h4,blockquote,div') as HTMLElement | null;

    if (textBlock && textBlock !== root && root.contains(textBlock) && !textBlock.hasAttribute('data-editor-block')) {
      // Split the current paragraph at the caret. Insert the media between the
      // two halves, leaving a fresh editable paragraph immediately afterwards.
      const tailRange = activeRange.cloneRange();
      tailRange.setEnd(textBlock, textBlock.childNodes.length);
      const trailing = tailRange.extractContents();
      const after = document.createElement('p');
      after.appendChild(trailing);
      if (!after.textContent?.trim() && !after.querySelector('img,table,[data-editor-block]')) after.innerHTML = '<br>';
      const fragment = activeRange.createContextualFragment(markup);
      const parent = textBlock.parentNode;
      if (parent) {
        const anchor = textBlock.nextSibling;
        parent.insertBefore(fragment, anchor);
        parent.insertBefore(after, anchor);
        const caret = document.createRange();
        caret.selectNodeContents(after);
        caret.collapse(true);
        selection?.removeAllRanges();
        selection?.addRange(caret);
        savedRange.current = caret.cloneRange();
      }
    } else {
      const fragment = activeRange.createContextualFragment(markup);
      const last = fragment.lastChild;
      activeRange.insertNode(fragment);
      const paragraph = document.createElement('p');
      paragraph.innerHTML = '<br>';
      if (last?.parentNode) last.parentNode.insertBefore(paragraph, last.nextSibling);
      else root.appendChild(paragraph);
      const caret = document.createRange();
      caret.selectNodeContents(paragraph);
      caret.collapse(true);
      selection?.removeAllRanges();
      selection?.addRange(caret);
      savedRange.current = caret.cloneRange();
    }
    rememberSelection();
    sync();
  }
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
      insert('<figure data-editor-block="' + esc(JSON.stringify(block)) + '" contenteditable="false" draggable="true" class="editor-image" style="width:100%;text-align:center;"><img src="' + esc(uploaded.url) + '" alt="' + esc(alt.trim()) + '"><figcaption>' + esc(caption.trim()) + '</figcaption>' + resizeHandlesHtml() + '</figure><p><br></p>');
    } catch { setUploadError('Image upload failed because the server could not be reached.'); }
    finally { setUploading(false); }
  }

  async function loadMediaLibrary(reset = false, searchOverride?: string) {
    setMediaLoading(true);
    setMediaError('');
    const offset = reset ? 0 : mediaOffset;
    try {
      const params = new URLSearchParams({ offset: String(offset) });
      const activeSearch = searchOverride ?? mediaSearch;
      if (activeSearch.trim()) params.set('search', activeSearch.trim());
      const response = await fetch('/api/admin/blog/media?' + params.toString(), { credentials: 'same-origin', cache: 'no-store' });
      const result = await response.json() as { items?: typeof mediaItems; total?: number; error?: string };
      if (!response.ok || !Array.isArray(result.items)) throw new Error(result.error || 'Could not load the media library.');
      setMediaItems((current) => reset ? result.items! : [...current, ...result.items!]);
      setMediaTotal(result.total ?? 0);
      setMediaOffset(offset + result.items.length);
    } catch (error) {
      setMediaError(error instanceof Error ? error.message : 'Could not load the media library.');
    } finally {
      setMediaLoading(false);
    }
  }

  function openMediaLibrary() {
    rememberSelection();
    setMediaLibraryOpen(true);
    setMediaSearch('');
    setMediaItems([]);
    setMediaOffset(0);
    void loadMediaLibrary(true, '');
  }

  function insertLibraryImage(item: (typeof mediaItems)[number]) {
    const alt = item.alt_text?.trim() || window.prompt('Describe this image for accessibility (required)');
    if (!alt?.trim()) { setMediaError('Alternative text is required before inserting an image.'); return; }
    const caption = window.prompt('Image caption (optional)', item.caption ?? '') ?? '';
    const block: PortableBlock = {
      _type: 'imageBlock', _key: key('image'), mediaId: item.id,
      url: item.url, alt: alt.trim(), caption: caption.trim(), size: 'full', alignment: 'center',
    };
    insert('<figure data-editor-block="' + esc(JSON.stringify(block)) + '" contenteditable="false" draggable="true" class="editor-image" style="width:100%;text-align:center;"><img src="' + esc(item.url) + '" alt="' + esc(alt.trim()) + '"><figcaption>' + esc(caption.trim()) + '</figcaption>' + resizeHandlesHtml() + '</figure><p><br></p>');
    setMediaLibraryOpen(false);
  }

  function embed(type: string) {
    let block: PortableBlock;
    if (type === 'youtubeEmbed') {
      const url = window.prompt('Paste a YouTube video URL');
      if (!url) return;
      if (!youtubeVideoId(url.trim())) { setUploadError('Please enter a valid YouTube video URL.'); return; }
      setUploadError('');
      block = { _type: type, _key: key('youtube'), url: url.trim(), caption: '' };
    }
    else if (type === 'calloutBox') { const body = window.prompt('Callout text'); if (!body) return; block = { _type: type, _key: key('callout'), type: 'info', title: '', body }; }
    else if (type === 'kdpBookEmbed') {
      const asin = window.prompt('Enter the 10-character book ASIN');
      if (!asin) return;
      if (!/^[A-Z0-9]{10}$/i.test(asin.trim())) { setUploadError('A book ASIN must contain exactly 10 letters or numbers.'); return; }
      setUploadError('');
      block = { _type: type, _key: key('book'), bookAsin: asin.trim().toUpperCase() };
    }
    else if (type === 'tableBlock') block = { _type: type, _key: key('table'), caption: '', rows: [{ cells: ['Heading 1', 'Heading 2'], isHeader: true }, { cells: ['Cell 1', 'Cell 2'], isHeader: false }] };
    else block = { _type: 'divider', _key: key('divider'), style: 'gold' };
    if (block._type === 'tableBlock') {
      const rows = block.rows as { cells: string[]; isHeader: boolean }[];
      const tableHtml = '<div data-editor-block="' + esc(JSON.stringify(block)) + '" class="editor-table-frame" style="' + blockLayoutStyle(block) + '" draggable="true"><table data-editor-table="true" class="editor-table"><tbody>' + rows.map((row) => '<tr>' + row.cells.map((cell) => row.isHeader ? '<th contenteditable="true">' + esc(cell) + '</th>' : '<td contenteditable="true">' + esc(cell) + '</td>').join('') + '</tr>').join('') + '</tbody></table>' + resizeHandlesHtml() + '</div><p><br></p>';
      insert(tableHtml);
      return;
    }
    if (block._type === 'divider') { insert('<hr data-editor-block="' + esc(JSON.stringify(block)) + '" contenteditable="false" draggable="true" class="editor-divider" aria-label="Article divider"><p><br></p>'); return; }
    insert(embeddedBlockHtml(block, esc(JSON.stringify(block))));
  }
  function link() {
    const value = window.prompt('Enter link URL');
    if (!value) return;
    let parsed: URL;
    try { parsed = new URL(value.trim()); } catch { setUploadError('Enter a complete http://, https:// or mailto: link.'); return; }
    if (!['http:', 'https:', 'mailto:'].includes(parsed.protocol)) { setUploadError('Only http://, https:// and mailto: links are supported.'); return; }
    setUploadError('');
    command('createLink', parsed.href);
  }
  function tool(label: string, icon: React.ReactNode, action: () => void) {
    return <button key={label} type="button" title={label} aria-label={label} onClick={action} className="inline-flex h-9 w-9 items-center justify-center rounded text-charcoal/70 hover:bg-white hover:text-brown">{icon}</button>;
  }
  function placeCaretAtPoint(event: React.MouseEvent<HTMLDivElement>, preferredBlock?: HTMLElement | null) {
    const root = editor.current;
    if (!root) return;
    const doc = document as Document & { caretRangeFromPoint?: (x:number,y:number)=>Range|null; caretPositionFromPoint?: (x:number,y:number)=>{offsetNode:Node;offset:number}|null };
    let range = doc.caretRangeFromPoint?.(event.clientX,event.clientY) ?? null;
    if (!range && doc.caretPositionFromPoint) { const pos=doc.caretPositionFromPoint(event.clientX,event.clientY); if(pos){range=document.createRange();range.setStart(pos.offsetNode,pos.offset);range.collapse(true);} }
    const rangeElement = range?.startContainer instanceof HTMLElement ? range.startContainer : range?.startContainer.parentElement;
    if (range && root.contains(range.startContainer) && !rangeElement?.closest('[contenteditable="false"]')) {
      const selection=window.getSelection(); selection?.removeAllRanges(); selection?.addRange(range); savedRange.current=range.cloneRange(); root.focus(); return;
    }
    // Blank editor padding and non-editable media need a real paragraph target.
    const target=preferredBlock ?? (event.target as HTMLElement).closest('[data-editor-block]') as HTMLElement|null;
    const paragraph=document.createElement('p'); paragraph.innerHTML='<br>';
    let reference:Element|null=null; let insertBefore=true;
    if(target && target!==root && root.contains(target) && target.tagName.toLowerCase()!=='table') {
      const rect=target.getBoundingClientRect(); reference=target; insertBefore=event.clientY<rect.top+rect.height/2;
    } else {
      const children=Array.from(root.children);
      reference=children.find(child=>event.clientY<child.getBoundingClientRect().top+child.getBoundingClientRect().height/2)??null;
    }
    if(reference?.parentNode) reference.parentNode.insertBefore(paragraph,insertBefore?reference:reference.nextSibling); else root.appendChild(paragraph);
    const caret=document.createRange(); caret.selectNodeContents(paragraph); caret.collapse(true);
    const selection=window.getSelection(); selection?.removeAllRanges(); selection?.addRange(caret);
    savedRange.current=caret.cloneRange(); root.focus(); sync();
  }
  return <div onMouseDownCapture={rememberSelection} className="overflow-hidden rounded-brand border border-gold/20 bg-white">
    <div role="toolbar" aria-label="Article formatting" className="flex flex-wrap items-center gap-1 border-b border-gold/15 bg-cream-dark/60 p-2">
      <select aria-label="Text style" defaultValue="P" onChange={(e) => command('formatBlock', e.target.value)} className="h-9 rounded border border-gold/20 bg-white px-2 text-sm"><option value="P">Paragraph</option><option value="H2">Heading 2</option><option value="H3">Heading 3</option><option value="H4">Heading 4</option><option value="BLOCKQUOTE">Quote</option></select>
      <select aria-label="Font family" defaultValue="" onChange={(e) => applyInlineStyle('fontFamily', e.target.value)} className="h-9 max-w-32 rounded border border-gold/20 bg-white px-2 text-sm"><option value="">Font</option><option>Georgia</option><option>Arial</option><option>Verdana</option><option>Tahoma</option><option>Times New Roman</option><option>Trebuchet MS</option><option>Palatino Linotype</option><option>Garamond</option><option>Courier New</option><option>Comic Sans MS</option><option>Impact</option><option>Noto Sans Ethiopic</option><option>Noto Serif Ethiopic</option><option>Abyssinica SIL</option><option>Roboto</option><option>Open Sans</option><option>Lato</option><option>Montserrat</option><option>Merriweather</option><option>Lora</option><option>Ubuntu</option><option>Source Sans 3</option><option>Playfair Display</option><option>Inter</option></select>
      <div className="inline-flex min-h-9 flex-wrap items-center gap-2 rounded px-1" title="Select text in the article first, then choose its font size">
        <select aria-label="Font size" value={fontSizeChoice} onMouseDown={rememberSelection} onChange={(e)=>{const value=e.target.value;setFontSizeChoice(value);if(value==='custom')return;if(value)applyInlineStyle('fontSize',value+'px');}} className="h-9 w-36 rounded border border-gold/20 bg-white px-3 text-sm">
          <option value="">Font size</option>
          {[8,9,10,11,12,13,14,15,16,18,20,22,24,26,28,30,32,36,40,44,48,56,64,72,80,96].map(size=><option key={size} value={String(size)}>{size} px</option>)}
          <option value="custom">Custom size…</option>
        </select>
        {fontSizeChoice==='custom' && <div className="inline-flex items-center gap-1">
          <input aria-label="Custom font size in pixels" type="number" min="8" max="96" step="1" value={customFontSize} onChange={e=>setCustomFontSize(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();const size=Number(customFontSize);if(Number.isInteger(size)&&size>=8&&size<=96)applyInlineStyle('fontSize',size+'px');}}} className="h-9 w-24 rounded border border-gold/20 bg-white px-3 text-sm"/>
          <span className="text-xs text-charcoal/60">px</span>
          <button type="button" onMouseDown={(e)=>e.preventDefault()} onClick={()=>{const size=Number(customFontSize);if(Number.isInteger(size)&&size>=8&&size<=96)applyInlineStyle('fontSize',size+'px');}} className="h-9 rounded border border-gold/20 bg-white px-3 text-xs">Apply</button>
        </div>}
      </div>
      <div className="inline-flex h-9 items-center gap-1 rounded px-1 text-xs" title="Text colour"><Palette size={15}/><input aria-label="Text colour" type="color" defaultValue="#111827" className="h-6 w-6" onMouseDown={rememberSelection} onChange={e=>applyInlineStyle('color',e.target.value)}/><button type="button" onClick={()=>applyInlineStyle('color','')} className="rounded border border-gold/20 bg-white px-1.5 py-1">Default</button></div>
      <div title="Highlight colour" className="inline-flex h-9 items-center gap-1 rounded px-1 text-xs">Highlight <input aria-label="Highlight colour" type="color" defaultValue="#fff1a8" className="h-6 w-6" onMouseDown={rememberSelection} onChange={e=>applyInlineStyle('backgroundColor',e.target.value)}/><button type="button" onClick={()=>applyInlineStyle('backgroundColor','')} className="rounded border border-gold/20 bg-white px-1.5 py-1">Default</button></div>
      {tool('Bold', <Bold size={16}/>, () => command('bold'))}{tool('Italic', <Italic size={16}/>, () => command('italic'))}{tool('Underline', <Underline size={16}/>, () => command('underline'))}{tool('Strikethrough', <Strikethrough size={16}/>, () => command('strikeThrough'))}
      {tool('Align left', <AlignLeft size={16}/>, () => command('justifyLeft'))}{tool('Center', <AlignCenter size={16}/>, () => command('justifyCenter'))}{tool('Align right', <AlignRight size={16}/>, () => command('justifyRight'))}
      {tool('Bulleted list', <List size={16}/>, () => command('insertUnorderedList'))}{tool('Numbered list', <ListOrdered size={16}/>, () => command('insertOrderedList'))}{tool('Add link', <Link2 size={16}/>, link)}{tool('Remove link', <Unlink size={16}/>, () => command('unlink'))}
      {tool('Undo', <Undo2 size={16}/>, undo)}{tool('Redo', <Redo2 size={16}/>, redo)}
    </div>
    <div className="flex flex-wrap gap-2 border-b border-gold/15 px-3 py-2">
      <label className={'btn-secondary inline-flex cursor-pointer items-center gap-1 text-xs ' + (uploading ? 'pointer-events-none opacity-50' : '')}><ImagePlus className="h-3.5 w-3.5"/>{uploading ? 'Uploading…' : 'Image'}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="sr-only" disabled={uploading} onChange={(e) => { void uploadImage(e.target.files?.[0]); e.currentTarget.value = ''; }}/></label>
      <button type="button" onClick={openMediaLibrary} className="btn-secondary inline-flex items-center gap-1 text-xs"><FolderOpen size={14}/> Media library</button>
      <button type="button" onClick={() => embed('youtubeEmbed')} className="btn-secondary inline-flex items-center gap-1 text-xs"><Video size={14}/> YouTube</button>
      <button type="button" onClick={() => embed('calloutBox')} className="btn-secondary inline-flex items-center gap-1 text-xs"><Info size={14}/> Callout</button>
      <button type="button" onClick={() => embed('divider')} className="btn-secondary inline-flex items-center gap-1 text-xs"><Minus size={14}/> Divider</button>
      <button type="button" onClick={() => embed('kdpBookEmbed')} className="btn-secondary inline-flex items-center gap-1 text-xs"><BookOpen size={14}/> Book</button>
      <button type="button" onClick={() => embed('tableBlock')} className="btn-secondary inline-flex items-center gap-1 text-xs"><Table2 size={14}/> Table</button>
      <button type="button" onClick={() => command('removeFormat')} className="btn-secondary inline-flex items-center gap-1 text-xs"><Type size={14}/> Clear formatting</button>
    </div>
    {(selectedItem || tableSelected) && <div className="flex flex-wrap items-center gap-2 border-b border-amber-200 bg-amber-50 px-3 py-2 text-xs"><GripVertical size={15}/><strong>{tableSelected ? 'Table selected' : selectedItem?.classList.contains('editor-image') ? 'Image selected' : 'Content item selected'}</strong>{selectedItem && !selectedItem.classList.contains('editor-divider') && <><span className="text-charcoal/60">Block width</span>{(['25%','33%','50%','66%','75%','100%'] as const).map(width=><button key={width} type="button" onClick={()=>updateSelectedBlockLayout(width)} className="rounded border bg-white px-2 py-1">{width}</button>)}<span className="text-charcoal/60">Text wrap</span>{(['left','center','right'] as const).map(align=><button key={align} type="button" onClick={()=>updateSelectedBlockLayout(undefined,align)} className="rounded border bg-white px-2 py-1 capitalize">{align}</button>)}</>}{tableSelected && <><button type="button" onClick={()=>editTable('row')} className="rounded border bg-white px-2 py-1"><Plus size={12} className="inline"/> Row</button><button type="button" onClick={()=>editTable('column')} className="rounded border bg-white px-2 py-1"><Plus size={12} className="inline"/> Column</button><button type="button" onClick={()=>editTable('remove-row')} className="rounded border bg-white px-2 py-1">Remove last row</button><button type="button" onClick={()=>editTable('remove-column')} className="rounded border bg-white px-2 py-1">Remove last column</button></>}<button type="button" onClick={()=>moveSelected(-1)} className="rounded border bg-white px-2 py-1"><ArrowUp size={12} className="inline"/> Move up</button><button type="button" onClick={()=>moveSelected(1)} className="rounded border bg-white px-2 py-1"><ArrowDown size={12} className="inline"/> Move down</button><button type="button" onClick={deleteSelected} className="rounded border border-red-200 bg-white px-2 py-1 text-red-700"><Trash2 size={12} className="inline"/> Delete selected</button><button type="button" onClick={()=>selectItem(null)} className="ml-auto rounded border bg-white px-2 py-1">Deselect</button></div>}
    {uploadError && <p role="alert" className="border-b border-red-100 bg-red-50 p-3 text-xs text-red-700">{uploadError}</p>}
    <div ref={editor} contentEditable suppressContentEditableWarning role="textbox" aria-label="Article body" aria-multiline="true" onInput={sync} onMouseUp={rememberSelection} onKeyUp={rememberSelection}
      onKeyDown={(event)=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();if(event.shiftKey)redo();else undo();return;}if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='y'){event.preventDefault();redo();return;}if(event.key!=='Backspace'&&event.key!=='Delete')return;const root=editor.current;const selection=window.getSelection();if(!root||!selection?.isCollapsed||!selection.rangeCount)return;const range=selection.getRangeAt(0);if(!root.contains(range.startContainer))return;const node=range.startContainer;const block=node instanceof HTMLElement?node:node.parentElement;const editable=block?.closest('p,h2,h3,h4,blockquote,li');if(!editable||!root.contains(editable))return;const edge=document.createRange();edge.selectNodeContents(editable);edge.collapse(event.key==='Backspace');const atEdge=range.compareBoundaryPoints(Range.START_TO_START,edge)===0;if(!atEdge)return;let adjacent=event.key==='Backspace'?editable.previousElementSibling:editable.nextElementSibling;while(adjacent&&['SCRIPT','STYLE'].includes(adjacent.tagName))adjacent=event.key==='Backspace'?adjacent.previousElementSibling:adjacent.nextElementSibling;if(adjacent?.hasAttribute('data-editor-block')||adjacent?.matches('table.editor-table')){event.preventDefault();rememberSelection();}}}
      onClick={(event)=>{const target=event.target as HTMLElement;const item=target.closest('[data-editor-block]') as HTMLElement|null;selectItem(item);if(item&&target.closest('[contenteditable="false"]')){event.preventDefault();return;}if(target===editor.current){placeCaretAtPoint(event);return;}rememberSelection();}}
      onPointerDown={beginImageResize} onPointerMove={moveImageResize} onPointerUp={endImageResize} onPointerCancel={endImageResize}
      onDragStart={(event)=>{const item=(event.target as HTMLElement).closest('[data-editor-block]') as HTMLElement | null;if(item){dragged.current=item;event.dataTransfer.setData('text/plain','hageez-item');event.dataTransfer.effectAllowed='move';}}}
      onDragOver={(event)=>{if(dragged.current){event.preventDefault();event.dataTransfer.dropEffect='move';}}}
      onDrop={(event)=>{if(!dragged.current)return;event.preventDefault();const moving=dragged.current;const doc=document as Document & { caretRangeFromPoint?: (x:number,y:number)=>Range|null; caretPositionFromPoint?: (x:number,y:number)=>{offsetNode:Node;offset:number}|null };let range=doc.caretRangeFromPoint?.(event.clientX,event.clientY) ?? null;if(!range&&doc.caretPositionFromPoint){const pos=doc.caretPositionFromPoint(event.clientX,event.clientY);if(pos){range=document.createRange();range.setStart(pos.offsetNode,pos.offset);range.collapse(true);}}if(range&&editor.current?.contains(range.startContainer)&&!moving.contains(range.startContainer)){let block=range.startContainer instanceof HTMLElement?range.startContainer:range.startContainer.parentElement;const textBlock=block?.closest('p,h2,h3,h4,blockquote');if(textBlock&&editor.current.contains(textBlock)){const tail=range.cloneRange();tail.setEnd(textBlock,textBlock.childNodes.length);const trailing=tail.extractContents();const after=textBlock.cloneNode(false) as HTMLElement;after.appendChild(trailing);textBlock.parentNode?.insertBefore(after,textBlock.nextSibling);textBlock.parentNode?.insertBefore(moving,after);if(!textBlock.textContent?.trim())textBlock.innerHTML='<br>';if(!after.textContent?.trim())after.innerHTML='<br>';}else{const hit=document.elementFromPoint(event.clientX,event.clientY) as HTMLElement|null;const target=hit?.closest('[data-editor-block]') as HTMLElement|null;if(target&&target!==moving){const rect=target.getBoundingClientRect();target.parentElement?.insertBefore(moving,event.clientY<rect.top+rect.height/2?target:target.nextElementSibling);}else editor.current.appendChild(moving);}}else{const hit=document.elementFromPoint(event.clientX,event.clientY) as HTMLElement|null;const target=hit?.closest('[data-editor-block]') as HTMLElement|null;if(target&&target!==moving){const rect=target.getBoundingClientRect();target.parentElement?.insertBefore(moving,event.clientY<rect.top+rect.height/2?target:target.nextElementSibling);}else editor.current?.appendChild(moving);}dragged.current=null;selectItem(null);sync();}} onBlur={sync} data-placeholder="Start writing your article…" className="blog-rich-editor prose max-w-none min-h-[520px] px-6 py-6 text-base leading-relaxed text-charcoal outline-none"/>
    <div className="flex justify-between border-t border-gold/10 bg-cream/40 px-4 py-2 text-xs text-charcoal/45"><span>Click to write · Select text to format · Ctrl/Cmd + Z to undo</span><span>{blocks.length} content items</span></div>
    {mediaLibraryOpen && createPortal(<div role="dialog" aria-modal="true" aria-label="Media library" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 sm:p-6">
      <section className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-brand-md bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-gold/15 px-5 py-4">
          <div><h2 className="font-serif text-xl text-brown">Media Library</h2><p className="text-xs text-charcoal/50">{mediaTotal} uploaded images · choose one to insert</p></div>
          <button type="button" aria-label="Close media library" onClick={()=>setMediaLibraryOpen(false)} className="rounded p-2 hover:bg-cream"><X size={20}/></button>
        </header>
        <form className="flex gap-2 border-b border-gold/10 p-4" onSubmit={(event)=>{event.preventDefault();setMediaItems([]);setMediaOffset(0);void loadMediaLibrary(true);}}>
          <input value={mediaSearch} onChange={event=>setMediaSearch(event.target.value)} placeholder="Search file names…" className="min-w-0 flex-1 rounded border border-gold/20 px-3 py-2 text-sm"/>
          <button type="submit" className="btn-secondary inline-flex items-center gap-2"><Search size={15}/> Search</button>
          <button type="button" onClick={()=>{setMediaSearch('');setMediaItems([]);setMediaOffset(0);void loadMediaLibrary(true, '');}} className="rounded border px-3 text-sm">Clear</button>
        </form>
        {mediaError && <p role="alert" className="mx-4 mt-3 rounded bg-red-50 p-3 text-sm text-red-700">{mediaError}</p>}
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {mediaLoading && mediaItems.length===0 ? <p className="py-12 text-center text-sm text-charcoal/50">Loading media…</p> : mediaItems.length===0 ? <p className="py-12 text-center text-sm text-charcoal/50">No uploaded images found.</p> : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {mediaItems.map(item=><button key={item.id} type="button" onClick={()=>insertLibraryImage(item)} className="overflow-hidden rounded border border-gold/15 text-left transition hover:border-gold hover:shadow-md focus:outline-none focus:ring-2 focus:ring-gold">
              <div className="aspect-square bg-cream"><Image src={item.url} alt={item.alt_text || item.file_name} width={240} height={240} unoptimized className="h-full w-full object-contain"/></div>
              <div className="p-2"><p className="truncate text-xs font-medium text-charcoal">{item.file_name}</p><p className="mt-1 text-[10px] text-charcoal/45">{Math.max(1,Math.round(item.size_bytes/1024))} KB</p></div>
            </button>)}
          </div>}
        </div>
        <footer className="flex items-center justify-between border-t border-gold/10 px-4 py-3">
          <span className="text-xs text-charcoal/50">Select an image to insert it at your saved cursor position.</span>
          {mediaOffset<mediaTotal && <button type="button" disabled={mediaLoading} onClick={()=>void loadMediaLibrary(false)} className="btn-secondary text-xs disabled:opacity-50">{mediaLoading?'Loading…':'Load more'}</button>}
        </footer>
      </section>
    </div>, document.body)}
    <style jsx>{`
      .blog-rich-editor:empty:before { content: attr(data-placeholder); color: #9ca3af; pointer-events: none; }
      .blog-rich-editor :global(h2) { font: 600 1.5rem/2rem Georgia,serif; margin: 2rem 0 1rem; color: #553b2b; }
      .blog-rich-editor :global(h3) { font: 600 1.25rem/1.75rem Georgia,serif; margin: 1.5rem 0 .75rem; color: #553b2b; }
      .blog-rich-editor :global(h4) { font: 600 1.125rem/1.75rem Georgia,serif; margin: 1rem 0 .5rem; color: #765a2b; }
      .blog-rich-editor :global(p) { margin: 0 0 1rem; min-height: 1.5rem; line-height: 1.625; }
      .blog-rich-editor :global(blockquote) { border-left: 4px solid #c49a43; padding-left: 1rem; font-style: italic; color: rgba(55, 45, 37, .7); }
      .blog-rich-editor :global(ul) { list-style: disc; padding-left: 1.5rem; }
      .blog-rich-editor :global(ol) { list-style: decimal; padding-left: 1.5rem; }
      .blog-rich-editor :global(.editor-image) { position:relative; display:block; margin: 1.25rem 0; max-width: 100%; min-width: 10%; border: 0; padding: 0; text-align: center; box-sizing: border-box; }
      .blog-rich-editor :global(.editor-image img) { display: block; width: 100%; height: 100%; max-height: none; max-width: 100%; margin: auto; border-radius:.5rem; object-fit: contain; }
      .blog-rich-editor :global(.editor-image figcaption), .blog-rich-editor :global(.editor-video-caption) { margin-top:.5rem; text-align:center; font-size:.875rem; font-style:italic; color:#c49a43; }
      .blog-rich-editor :global(.editor-table-frame) { position:relative; display:block; max-width:100%; box-sizing:border-box; }
      .blog-rich-editor :global(.editor-table-frame .editor-resize-handle) { background:#9b7130; }
      .blog-rich-editor :global(.editor-table-frame .editor-table) { width:100%; height:100%; }
      .blog-rich-editor :global(.editor-resize-handle) { position:absolute; width:12px; height:12px; border:2px solid white; border-radius:3px; background:#9b7130; box-shadow:0 0 0 1px #9b7130; opacity:0; z-index:5; touch-action:none; }
      .blog-rich-editor :global(.editor-image:hover .editor-resize-handle), .blog-rich-editor :global(.editor-image.editor-item-selected .editor-resize-handle), .blog-rich-editor :global(.editor-embed.editor-item-selected .editor-resize-handle), .blog-rich-editor :global(.editor-table-frame.editor-item-selected .editor-resize-handle) { opacity:1; }
      .blog-rich-editor :global(.editor-resize-n) { top:-6px; left:calc(50% - 6px); cursor:ns-resize; }
      .blog-rich-editor :global(.editor-resize-s) { bottom:-6px; left:calc(50% - 6px); cursor:ns-resize; }
      .blog-rich-editor :global(.editor-resize-e) { right:-6px; top:calc(50% - 6px); cursor:ew-resize; }
      .blog-rich-editor :global(.editor-resize-w) { left:-6px; top:calc(50% - 6px); cursor:ew-resize; }
      .blog-rich-editor :global(.editor-resize-ne) { right:-6px; top:-6px; cursor:nesw-resize; }
      .blog-rich-editor :global(.editor-resize-nw) { left:-6px; top:-6px; cursor:nwse-resize; }
      .blog-rich-editor :global(.editor-resize-se) { right:-6px; bottom:-6px; cursor:nwse-resize; }
      .blog-rich-editor :global(.editor-resize-sw) { left:-6px; bottom:-6px; cursor:nesw-resize; }
      .blog-rich-editor :global(.editor-image.editor-item-selected) { outline:2px solid #c49a43; outline-offset:2px; }
      .blog-rich-editor :global(.editor-image) { cursor:grab; }
      .blog-rich-editor :global(.editor-image:active) { cursor:grabbing; }
      .blog-rich-editor :global(.editor-embed) { position:relative; display:block; box-sizing:border-box; border: 1px dashed #c49a43; background: #faf6ed; padding: .9rem; color: #765a2b; border-radius: .4rem; cursor:grab; }
      .blog-rich-editor :global(.editor-embed p) { margin:.35rem 0; }
      .blog-rich-editor :global(.editor-youtube) { border:0; background:transparent; padding:0; color:inherit; border-radius:0; }
      .blog-rich-editor :global(.editor-callout) { border:0; border-left:4px solid #60a5fa; border-radius:0; padding:1rem; color:#374151; }
      .blog-rich-editor :global(.editor-callout-title) { margin:0 0 .25rem; font-family:Georgia,serif; font-weight:600; color:#553b2b; }
      .blog-rich-editor :global(.editor-callout-info) { background:#eff6ff; border-left-color:#60a5fa; }
      .blog-rich-editor :global(.editor-callout-warning) { background:#fffbeb; border-left-color:#fbbf24; }
      .blog-rich-editor :global(.editor-callout-quote) { background:#f8f1e3; border-left-color:#c49a43; }
      .blog-rich-editor :global(.editor-callout-tip) { background:#f0fdf4; border-left-color:#4ade80; }
      .blog-rich-editor :global(.editor-video-frame) { overflow:hidden; border-radius:.5rem; }
      .blog-rich-editor :global(.editor-video-credit) { margin-top:.25rem; font-size:.75rem; color:rgba(55,45,37,.4); }
      .blog-rich-editor :global(.editor-video-frame) { position:relative; width:100%; height:100%; min-height:120px; aspect-ratio:16/9; margin-bottom:.65rem; background:#1f2937; }
      .blog-rich-editor :global(.editor-embed[style*="height"] .editor-video-frame) { aspect-ratio:auto; }
      .blog-rich-editor :global(.editor-video-frame iframe) { position:absolute; inset:0; width:100%; height:100%; border:0; }
      .blog-rich-editor :global(.editor-audio audio) { display:block; width:100%; margin-top:.5rem; }
      .blog-rich-editor :global(.editor-divider) { display:block; width:100%; height:0; border:0; border-top:2px solid #c49a43; margin:2rem 0; padding:0; cursor:grab; }
      .blog-rich-editor :global(.editor-divider.editor-item-selected) { outline:2px solid #c49a43; outline-offset:5px; }
      .blog-rich-editor :global(.editor-image) { cursor:grab; }
      .blog-rich-editor :global(.editor-table) { box-sizing:border-box; border-collapse:collapse; table-layout:fixed; max-width:100%; }
      .blog-rich-editor :global(.editor-table td), .blog-rich-editor :global(.editor-table th) { border:1px solid #e5e7eb; min-width:80px; padding:.5rem .75rem; text-align:left; vertical-align:top; overflow-wrap:anywhere; }
      .blog-rich-editor :global(.editor-table th) { background:#553b2b; color:#fff8e8; font-weight:700; }
      .blog-rich-editor :global(.editor-table tr:nth-child(even):not(:first-child)) { background:#f9fafb; }
      .blog-rich-editor :global(.editor-table td:focus), .blog-rich-editor :global(.editor-table th:focus) { outline:2px solid #c49a43; outline-offset:-2px; }
    `}</style>
  </div>;
}
