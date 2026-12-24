'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Save, Send, AlertCircle } from 'lucide-react';
import Breadcrumb from '@/components/admin/Breadcrumb';
import { createClient } from '@/lib/supabase/client';
import { inputClass } from '@/components/admin/forms/FormField';

type ExistingPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: unknown;
  status: string;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
};

type PortableTextBlock = {
  _type: 'block';
  _key: string;
  style: 'normal';
  markDefs: unknown[];
  children: { _type: 'span'; _key: string; text: string; marks: string[] }[];
};

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-');
}

function toPortableText(value: string): PortableTextBlock[] {
  return value.split(/\n\s*\n/).map((paragraph, index): PortableTextBlock => ({
    _type: 'block',
    _key: 'paragraph-' + index + '-' + Date.now(),
    style: 'normal',
    markDefs: [],
    children: [{ _type: 'span', _key: 'span-' + index, text: paragraph.trim(), marks: [] }],
  })).filter((block) => block.children.some((child) => child.text.length > 0));
}

function fromPortableText(value: unknown): string {
  if (!Array.isArray(value)) return '';
  return value.map((item: unknown) => {
    if (!item || typeof item !== 'object' || !('children' in item) || !Array.isArray(item.children)) return '';
    return (item.children as unknown[]).map((child: unknown) => {
      if (!child || typeof child !== 'object' || !('text' in child)) return '';
      return String(child.text ?? '');
    }).join('');
  }).filter((paragraph: string) => paragraph.length > 0).join('\n\n');
}
export default function BlogPostEditor({ postId }: { postId?: string }) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [body, setBody] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [status, setStatus] = useState('draft');
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(postId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [slugTouched, setSlugTouched] = useState(Boolean(postId));

  const breadcrumb = [{ label: 'Blog & Editorial', href: '/admin/blog' }, { label: postId ? 'Edit Article' : 'New Article' }];

  useEffect(() => {
    if (!postId) return;
    let active = true;
    async function loadPost() {
      const supabase = createClient();
      const { data, error: requestError } = await supabase.from('blog_posts').select('*').eq('id', postId).single();
      if (!active) return;
      if (requestError) {
        setError(requestError.message);
      } else if (data) {
        const post = data as ExistingPost;
        setTitle(post.title);
        setSlug(post.slug);
        setExcerpt(post.excerpt ?? '');
        setBody(fromPortableText(post.content));
        setSeoTitle(post.seo_title ?? '');
        setSeoDescription(post.seo_description ?? '');
        setStatus(post.status);
        setPublishedAt(post.published_at);
      }
      setLoading(false);
    }
    void loadPost();
    return () => { active = false; };
  }, [postId]);

  useEffect(() => {
    if (!slugTouched) setSlug(slugify(title));
  }, [title, slugTouched]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>, publish: boolean) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    const supabase = createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      setError('Your admin session could not be verified. Please sign in again.');
      setSaving(false);
      return;
    }

    const now = new Date().toISOString();
    const payload = {
      title: title.trim(),
      slug: slugify(slug),
      excerpt: excerpt.trim() || null,
      content: toPortableText(body),
      status: publish ? 'published' : status === 'published' ? 'published' : 'draft',
      published_at: publish ? now : status === 'published' ? publishedAt : null,
      seo_title: seoTitle.trim() || null,
      seo_description: seoDescription.trim() || null,
      updated_by: userData.user.id,
    };

    if (!payload.title || !payload.slug) {
      setError('Title and URL slug are required.');
      setSaving(false);
      return;
    }

    let savedId = postId;
    if (postId) {
      const { data: previous, error: readError } = await supabase.from('blog_posts').select('*').eq('id', postId).single();
      if (readError || !previous) {
        setError(readError?.message ?? 'The article could not be loaded.');
        setSaving(false);
        return;
      }
      const { data: revisions } = await supabase.from('blog_revisions').select('revision_number').eq('post_id', postId).order('revision_number', { ascending: false }).limit(1);
      const nextRevision = (revisions?.[0]?.revision_number ?? 0) + 1;
      const { error: revisionError } = await supabase.from('blog_revisions').insert({
        post_id: postId,
        revision_number: nextRevision,
        snapshot: previous,
        changed_by: userData.user.id,
        change_note: 'Saved from the editorial editor',
      });
      if (revisionError) {
        setError(`Could not preserve the previous revision: ${revisionError.message}`);
        setSaving(false);
        return;
      }
      const { error: updateError } = await supabase.from('blog_posts').update(payload).eq('id', postId);
      if (updateError) {
        setError(updateError.message);
        setSaving(false);
        return;
      }
    } else {
      const { data: created, error: insertError } = await supabase.from('blog_posts').insert({
        ...payload,
        created_by: userData.user.id,
      }).select('id').single();
      if (insertError || !created) {
        setError(insertError?.message ?? 'The article could not be created.');
        setSaving(false);
        return;
      }
      savedId = created.id;
      const { error: revisionError } = await supabase.from('blog_revisions').insert({
        post_id: created.id,
        revision_number: 1,
        snapshot: payload,
        changed_by: userData.user.id,
        change_note: 'Initial article draft',
      });
      if (revisionError) {
        setError(`Article saved, but its initial revision could not be created: ${revisionError.message}`);
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    const nextStatus = publish ? 'published' : status === 'published' ? 'published' : 'draft';
    setStatus(nextStatus);
    if (publish) setPublishedAt(now);
    setNotice(publish ? 'Article published.' : nextStatus === 'published' ? 'Published article updated.' : 'Draft saved.');
    if (!postId && savedId) {
      window.location.assign(`/admin/blog/${savedId}`);
    }
  }

  if (loading) return <div className="py-12 text-center text-charcoal/50">Loading article…</div>;

  return (
    <div>
      <Breadcrumb items={breadcrumb} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-brown">{postId ? 'Edit Article' : 'New Article'}</h1>
          <p className="mt-1 text-sm text-charcoal/50">Write and publish directly from your HaGeez admin dashboard.</p>
        </div>
        <Link href="/admin/blog" className="inline-flex items-center gap-2 text-sm text-charcoal/60 hover:text-gold">
          <ArrowLeft className="h-4 w-4" /> All articles
        </Link>
      </div>

      {error && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-brand border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{error}</span>
        </div>
      )}
      {notice && <p role="status" className="mb-4 rounded-brand border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}

      <form onSubmit={(event) => void handleSubmit(event, false)} className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-5">
          <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
            <label className="text-sm font-medium text-charcoal/70" htmlFor="post-title">Article title</label>
            <input id="post-title" value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} required placeholder="Enter a clear article title" />

            <label className="mt-4 block text-sm font-medium text-charcoal/70" htmlFor="post-slug">URL slug</label>
            <input id="post-slug" value={slug} onChange={(event) => { setSlug(event.target.value); setSlugTouched(true); }} className={inputClass} required />
            <p className="mt-1 text-xs text-charcoal/40">Public address: /blog/{slugify(slug) || 'your-article'}</p>

            <label className="mt-4 block text-sm font-medium text-charcoal/70" htmlFor="post-excerpt">Excerpt</label>
            <textarea id="post-excerpt" value={excerpt} onChange={(event) => setExcerpt(event.target.value)} rows={3} className={inputClass} placeholder="A short summary for article cards and search results." />
          </section>

          <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-serif text-lg text-brown">Article content</h2>
              <span className="text-xs text-charcoal/40">Paragraphs are separated by a blank line</span>
            </div>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={18}
              className={`${inputClass} mt-0 min-h-[420px] resize-y font-serif text-base leading-7`}
              placeholder="Start writing your article here…"
              aria-label="Article body"
            />
            <p className="mt-2 text-xs text-charcoal/40">This first editor saves paragraph blocks in the format used by the current blog renderer. Rich formatting, media blocks, and revision restore are planned next.</p>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
            <h2 className="font-serif text-lg text-brown">Publish</h2>
            <p className="mt-2 text-xs text-charcoal/50">Current status: <strong className="capitalize">{status}</strong></p>
            <button type="submit" disabled={saving} className="btn-secondary mt-4 inline-flex w-full items-center justify-center gap-2 disabled:opacity-50">
              <Save className="h-4 w-4" /> {saving ? 'Saving…' : status === 'published' ? 'Save changes' : 'Save draft'}
            </button>
            <button type="button" disabled={saving} onClick={(event) => {
              const form = event.currentTarget.form;
              if (form?.reportValidity()) {
                void handleSubmit({ preventDefault: () => undefined } as FormEvent<HTMLFormElement>, true);
              }
            }} className="btn-primary mt-2 inline-flex w-full items-center justify-center gap-2 disabled:opacity-50">
              <Send className="h-4 w-4" /> Publish now
            </button>
          </section>

          <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
            <h2 className="font-serif text-lg text-brown">Search appearance</h2>
            <label className="mt-3 block text-sm font-medium text-charcoal/70" htmlFor="seo-title">SEO title</label>
            <input id="seo-title" value={seoTitle} onChange={(event) => setSeoTitle(event.target.value)} className={inputClass} maxLength={70} />
            <label className="mt-3 block text-sm font-medium text-charcoal/70" htmlFor="seo-description">Meta description</label>
            <textarea id="seo-description" value={seoDescription} onChange={(event) => setSeoDescription(event.target.value)} rows={4} className={inputClass} maxLength={170} />
            <p className="mt-2 text-xs text-charcoal/40">{seoDescription.length}/170 characters</p>
          </section>
        </aside>
      </form>
    </div>
  );
}
