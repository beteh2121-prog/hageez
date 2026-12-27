'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Save, AlertCircle, Eye } from 'lucide-react';
import Breadcrumb from '@/components/admin/Breadcrumb';
import { createClient } from '@/lib/supabase/client';
import { inputClass } from '@/components/admin/forms/FormField';
import BlogContentEditor from '@/components/admin/BlogContentEditor';
import BlogPostPreview from '@/components/admin/BlogPostPreview';

type ExistingPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: unknown;
  status: string;
  author_id: string | null;
  category_id: string | null;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  canonical_url: string | null;
  featured_image_url: string | null;
  featured_image_alt: string | null;
  featured_image_caption: string | null;
  social_image_url: string | null;
};

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-');
}

export default function BlogPostEditor({ postId }: { postId?: string }) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [featuredImageUrl, setFeaturedImageUrl] = useState('');
  const [featuredImageAlt, setFeaturedImageAlt] = useState('');
  const [featuredImageCaption, setFeaturedImageCaption] = useState('');
  const [featuredUploading, setFeaturedUploading] = useState(false);
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [mediaSearch, setMediaSearch] = useState('');
  const [mediaResults, setMediaResults] = useState<{id:string;url:string;file_name:string;alt_text:string|null;caption:string|null}[]>([]);
  const [mediaLoading, setMediaLoading] = useState(false);
  const [mediaError, setMediaError] = useState('');
  const [content, setContent] = useState<unknown[]>([]);
  const contentRef = useRef<unknown[]>([]);
  const [contentDirty, setContentDirty] = useState(false);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [socialImageUrl, setSocialImageUrl] = useState('');
  const [status, setStatus] = useState('draft');
  const [authors, setAuthors] = useState<{ id: string; display_name: string; avatar_url: string | null; bio: string | null }[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string; slug: string }[]>([]);
  const [tags, setTags] = useState<{ id: string; name: string }[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [authorId, setAuthorId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(postId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [slugTouched, setSlugTouched] = useState(Boolean(postId));
  const [previewing, setPreviewing] = useState(false);

  const breadcrumb = [{ label: 'Blog & Editorial', href: '/admin/blog' }, { label: postId ? 'Edit Article' : 'New Article' }];

  useEffect(() => {
    if (!postId) {
      const supabase = createClient();
      void Promise.all([
        supabase.from('blog_authors').select('id,display_name,avatar_url,bio').order('display_name'),
        supabase.from('blog_categories').select('id,name,slug').order('name'),
        supabase.from('blog_tags').select('id,name').order('name'),
      ]).then(([a, c, t]) => { setAuthors(a.data ?? []); setCategories(c.data ?? []); setTags(t.data ?? []); });
      return;
    }
    let active = true;
    async function loadPost() {
      const supabase = createClient();
      const [authorResult, categoryResult, tagResult] = await Promise.all([
        supabase.from('blog_authors').select('id,display_name,avatar_url,bio').order('display_name'),
        supabase.from('blog_categories').select('id,name,slug').order('name'),
        supabase.from('blog_tags').select('id,name').order('name'),
      ]);
      if (active) { setAuthors(authorResult.data ?? []); setCategories(categoryResult.data ?? []); setTags(tagResult.data ?? []); }
      const { data, error: requestError } = await supabase.from('blog_posts').select('*').eq('id', postId).single();
      if (!active) return;
      if (requestError) {
        setError(requestError.message);
      } else if (data) {
        const post = data as ExistingPost;
        setTitle(post.title);
        setSlug(post.slug);
        setExcerpt(post.excerpt ?? '');
        setFeaturedImageUrl(post.featured_image_url ?? '');
        setSocialImageUrl(post.social_image_url && post.social_image_url !== post.featured_image_url ? post.social_image_url : '');
        setCanonicalUrl(post.canonical_url ?? '');
        setFeaturedImageAlt(post.featured_image_alt ?? post.title);
        setFeaturedImageCaption(post.featured_image_caption ?? '');
        const loadedContent = Array.isArray(post.content) ? post.content : [];
        contentRef.current = loadedContent;
        setContent(loadedContent);
        setContentDirty(false);
        setSeoTitle(post.seo_title ?? '');
        setSeoDescription(post.seo_description ?? '');
        setStatus(post.status);
        setAuthorId(post.author_id ?? '');
        setCategoryId(post.category_id ?? '');
        const { data: postTags, error: postTagsError } = await supabase.from('blog_post_tags').select('tag_id').eq('post_id', postId);
        if (postTagsError) setError(`Could not load article tags: ${postTagsError.message}`);
        else setSelectedTagIds((postTags ?? []).map((row) => row.tag_id));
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

  useEffect(() => {
    if (!contentDirty) return;
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warnBeforeLeaving);
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving);
  }, [contentDirty]);

  function openPreview() {
    // The editor reports changes on input/blur; copy the latest synchronous
    // content snapshot before switching away from contentEditable.
    setContent(contentRef.current);
    setPreviewing(true);
  }

  function handleContentChange(next: unknown[]) {
    // Keep a synchronous copy so Save always serializes the latest editor DOM,
    // even when the submit event follows an editor blur in the same interaction.
    contentRef.current = next;
    setContent(next);
    setContentDirty(true);
  }

  async function uploadFeaturedImage(file?: File) {
    if (!file) return;
    if (!['image/jpeg','image/png','image/webp','image/gif','image/avif'].includes(file.type) || file.size > 5 * 1024 * 1024) { setError('Choose a JPEG, PNG, WebP, GIF, or AVIF image up to 5 MB.'); return; }
    setFeaturedUploading(true); setError('');
    try {
      const form = new FormData(); form.append('file', file);
      const response = await fetch('/api/admin/blog/media', { method:'POST', body:form, credentials:'same-origin' });
      const result = await response.json() as {id?:string;url?:string;error?:string};
      if (!response.ok || !result.url) throw new Error(result.error || 'Featured image upload failed.');
      setFeaturedImageUrl(result.url); setFeaturedImageAlt((current) => current || title); setMediaPickerOpen(false);
    } catch (uploadError) { setError(uploadError instanceof Error ? uploadError.message : 'Featured image upload failed.'); }
    finally { setFeaturedUploading(false); }
  }

  async function searchFeaturedMedia(search = mediaSearch) {
    setMediaLoading(true); setMediaError('');
    try {
      const params = new URLSearchParams({offset:'0'}); if (search.trim()) params.set('search', search.trim());
      const response = await fetch('/api/admin/blog/media?' + params.toString(), {credentials:'same-origin',cache:'no-store'});
      const result = await response.json() as {items?:typeof mediaResults;error?:string};
      if (!response.ok || !Array.isArray(result.items)) throw new Error(result.error || 'Could not load media.');
      setMediaResults(result.items);
    } catch (mediaError) { setMediaError(mediaError instanceof Error ? mediaError.message : 'Could not load media.'); }
    finally { setMediaLoading(false); }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>, publish: boolean) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    const latestContent = contentRef.current;

    const supabase = createClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      setError('Your admin session could not be verified. Please sign in again.');
      setSaving(false);
      return;
    }

    if (featuredImageUrl.trim() && !featuredImageAlt.trim()) {
      setError('Please add alternative text for the featured image before saving.');
      setSaving(false);
      return;
    }

    const imageMissingAlt = latestContent.some((block) => {
      if (typeof block !== 'object' || block === null) return false;
      const item = block as Record<string, unknown>;
      return item._type === 'imageBlock' && typeof item.url === 'string' && !String(item.alt ?? '').trim();
    });
    if (imageMissingAlt) {
      setError('Please add alternative text to every uploaded image before saving the article.');
      setSaving(false);
      return;
    }

    for (const [label, value] of [['Canonical URL', canonicalUrl], ['Social image URL', socialImageUrl]] as const) {
      if (!value.trim()) continue;
      try {
        const parsed = new URL(value.trim());
        if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1' || parsed.username || parsed.password || (label === 'Canonical URL' && (parsed.search || parsed.hash))) {
          throw new Error('Use a public HTTP(S) URL.');
        }
      } catch {
        setError(`${label} must be a valid public HTTP(S) URL.`);
        setSaving(false);
        return;
      }
    }

    const now = new Date().toISOString();
    const payload = {
      title: title.trim(),
      slug: slugify(slug),
      excerpt: excerpt.trim() || null,
      featured_image_url: featuredImageUrl.trim() || null,
      featured_image_alt: featuredImageUrl.trim() ? featuredImageAlt.trim() : null,
      featured_image_caption: featuredImageUrl.trim() ? featuredImageCaption.trim() || null : null,
      social_image_url: socialImageUrl.trim() || featuredImageUrl.trim() || null,
      canonical_url: canonicalUrl.trim() || null,
      content: latestContent,
      status: publish ? 'published' : status === 'published' ? 'published' : 'draft',
      published_at: publish ? (status === 'published' && publishedAt ? publishedAt : now) : status === 'published' ? publishedAt : null,
      seo_title: seoTitle.trim() || null,
      seo_description: seoDescription.trim() || null,
      updated_by: userData.user.id,
      author_id: authorId || null,
      category_id: categoryId || null,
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

    if (savedId) {
      const { data: currentTagRows, error: currentTagsError } = await supabase.from('blog_post_tags').select('tag_id').eq('post_id', savedId);
      if (currentTagsError) {
        setError(`Article saved, but its tags could not be checked: ${currentTagsError.message}`);
        setSaving(false);
        return;
      }
      const currentTagIds = (currentTagRows ?? []).map((row) => row.tag_id as string);
      const removedTagIds = currentTagIds.filter((id) => !selectedTagIds.includes(id));
      const addedTagIds = selectedTagIds.filter((id) => !currentTagIds.includes(id));
      if (removedTagIds.length) {
        const { error: removeTagsError } = await supabase.from('blog_post_tags').delete().eq('post_id', savedId).in('tag_id', removedTagIds);
        if (removeTagsError) { setError(`Article saved, but tags could not be updated: ${removeTagsError.message}`); setSaving(false); return; }
      }
      if (addedTagIds.length) {
        const { error: addTagsError } = await supabase.from('blog_post_tags').insert(addedTagIds.map((tagId) => ({ post_id: savedId, tag_id: tagId })));
        if (addTagsError) { setError(`Article saved, but tags could not be updated: ${addTagsError.message}`); setSaving(false); return; }
      }
    }

    const uploadedImageBlocks = latestContent.filter((block): block is Record<string, unknown> =>
      typeof block === 'object' && block !== null &&
      (block as Record<string, unknown>)._type === 'imageBlock' &&
      typeof (block as Record<string, unknown>).mediaId === 'string'
    );
    for (const imageBlock of uploadedImageBlocks) {
      const { error: mediaUpdateError } = await supabase.from('blog_media').update({
        alt_text: String(imageBlock.alt ?? '').trim(),
        caption: String(imageBlock.caption ?? '').trim() || null,
      }).eq('id', String(imageBlock.mediaId));
      if (mediaUpdateError) {
        setError(`Article saved, but image metadata could not be updated: ${mediaUpdateError.message}`);
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    setContentDirty(false);
    const nextStatus = publish ? 'published' : status === 'published' ? 'published' : 'draft';
    setStatus(nextStatus);
    if (publish && (status !== 'published' || !publishedAt)) setPublishedAt(now);
    if (publish) setPreviewing(false);
    setNotice(publish ? 'Article published.' : nextStatus === 'published' ? 'Published article updated.' : 'Draft saved.');
    if (!postId && savedId) {
      window.location.assign(`/admin/blog/${savedId}`);
    }
  }

  if (loading) return <div className="py-12 text-center text-charcoal/50">Loading article…</div>;

  if (previewing) {
    return (
      <BlogPostPreview
        title={title}
        excerpt={excerpt}
        slug={slug}
        featuredImageUrl={featuredImageUrl}
        featuredImageAlt={featuredImageAlt}
        featuredImageCaption={featuredImageCaption}
        content={content}
        author={(() => { const selected = authors.find((author) => author.id === authorId); return selected ? { name: selected.display_name, image: selected.avatar_url, bio: selected.bio } : null; })()}
        publishedAt={publishedAt}
        isPublished={status === 'published'}
        category={(() => { const selected = categories.find((item) => item.id === categoryId); return selected ? { name: selected.name, slug: selected.slug } : null; })()}
        tags={tags.filter((tag) => selectedTagIds.includes(tag.id)).map((tag) => tag.name)}
        onBack={() => setPreviewing(false)}
        onPublish={() => void handleSubmit({ preventDefault: () => undefined } as FormEvent<HTMLFormElement>, true)}
        publishing={saving}
      />
    );
  }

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

      <form onSubmit={(event) => {
        if (status === 'published') {
          event.preventDefault();
          openPreview();
          return;
        }
        void handleSubmit(event, false);
      }} className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-5">
          <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
            <label className="text-sm font-medium text-charcoal/70" htmlFor="post-title">Article title</label>
            <input id="post-title" value={title} onChange={(event) => setTitle(event.target.value)} className={inputClass} required placeholder="Enter a clear article title" />

            <label className="mt-4 block text-sm font-medium text-charcoal/70" htmlFor="post-slug">URL slug</label>
            <input id="post-slug" value={slug} onChange={(event) => { setSlug(event.target.value); setSlugTouched(true); }} className={inputClass} required />
            <p className="mt-1 text-xs text-charcoal/40">Public address: /blog/{slugify(slug) || 'your-article'}</p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-charcoal/70" htmlFor="post-author">Author
                <select id="post-author" value={authorId} onChange={e => setAuthorId(e.target.value)} className={inputClass}>
                  <option value="">No author assigned</option>
                  {authors.map(author => <option key={author.id} value={author.id}>{author.display_name}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium text-charcoal/70" htmlFor="post-category">Blog category
                <select id="post-category" value={categoryId} onChange={e => setCategoryId(e.target.value)} className={inputClass}>
                  <option value="">Uncategorized</option>
                  {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </label>
            </div>
            <fieldset className="mt-4">
              <legend className="text-sm font-medium text-charcoal/70">Tags</legend>
              {tags.length ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <label key={tag.id} className="inline-flex items-center gap-2 rounded-full border border-gold/20 px-3 py-1.5 text-sm text-charcoal/70">
                      <input type="checkbox" checked={selectedTagIds.includes(tag.id)} onChange={(event) => setSelectedTagIds((current) => event.target.checked ? [...current, tag.id] : current.filter((id) => id !== tag.id))} />
                      {tag.name}
                    </label>
                  ))}
                </div>
              ) : (
                <p className="mt-1 text-xs text-charcoal/50">No tags yet. <Link href="/admin/blog/settings" className="text-gold underline">Create tags in editorial settings</Link>.</p>
              )}
            </fieldset>
            <label className="mt-4 block text-sm font-medium text-charcoal/70" htmlFor="post-excerpt">Excerpt</label>
            <textarea id="post-excerpt" value={excerpt} onChange={(event) => setExcerpt(event.target.value)} rows={3} className={inputClass} placeholder="A short summary for article cards and search results." />
          </section>

          <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-serif text-lg text-brown">Featured image</h2><p className="mt-1 text-xs text-charcoal/50">Shown at the top of the article and used for blog cards and social sharing.</p></div><div className="flex flex-wrap gap-2"><label className="btn-secondary cursor-pointer">{featuredUploading ? 'Uploading…' : 'Upload image'}<input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="sr-only" disabled={featuredUploading} onChange={(event)=>{void uploadFeaturedImage(event.target.files?.[0]);event.currentTarget.value='';}} /></label><button type="button" className="btn-secondary" onClick={()=>{setMediaPickerOpen((open)=>!open);if(!mediaPickerOpen)void searchFeaturedMedia('');}}>Choose from Media Library</button>{featuredImageUrl && <button type="button" className="btn-secondary" onClick={()=>{setFeaturedImageUrl('');setFeaturedImageAlt('');setFeaturedImageCaption('');}}>Remove</button>}</div></div>
            {featuredImageUrl && <div className="mt-4 overflow-hidden rounded-brand-md border border-gold/15"><Image src={featuredImageUrl} alt={featuredImageAlt || title} width={1200} height={675} className="max-h-72 w-full object-cover" /><p className="p-2 text-xs text-charcoal/50">Current featured image</p></div>}
            <label className="mt-4 block text-sm font-medium text-charcoal/70" htmlFor="featured-image-alt">Alternative text</label><input id="featured-image-alt" value={featuredImageAlt} onChange={(event)=>setFeaturedImageAlt(event.target.value)} className={inputClass} placeholder="Describe the featured image" />
            <label className="mt-3 block text-sm font-medium text-charcoal/70" htmlFor="featured-image-caption">Caption (optional)</label><input id="featured-image-caption" value={featuredImageCaption} onChange={(event)=>setFeaturedImageCaption(event.target.value)} className={inputClass} placeholder="Image caption" />
            {mediaPickerOpen && <div className="mt-4 rounded-brand border border-gold/20 p-3"><div className="flex gap-2"><input value={mediaSearch} onChange={(event)=>setMediaSearch(event.target.value)} className={inputClass} placeholder="Search images…" /><button type="button" className="btn-secondary" onClick={()=>void searchFeaturedMedia()}>Search</button></div>{mediaError && <p role="alert" className="mt-2 text-sm text-red-700">{mediaError}</p>}{mediaLoading ? <p className="py-4 text-sm text-charcoal/50">Loading media…</p> : <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{mediaResults.map((item)=><button type="button" key={item.id} onClick={()=>{setFeaturedImageUrl(item.url);setFeaturedImageAlt(item.alt_text || title);setFeaturedImageCaption(item.caption || '');setMediaPickerOpen(false);}} className="overflow-hidden rounded border border-gold/20 text-left hover:border-gold"><Image src={item.url} alt={item.alt_text || item.file_name} width={480} height={270} className="aspect-video w-full object-cover"/><span className="block truncate p-2 text-xs">{item.file_name}</span></button>)}</div>}</div>}
          </section>

          <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg text-brown">Article content</h2>
                <p className="mt-1 text-xs text-charcoal/45">Build the article from Portable Text blocks. Save your draft before refreshing or leaving this page.</p>
              </div>
              <button type="submit" disabled={saving} className="btn-secondary inline-flex items-center gap-2 disabled:opacity-50">
                <Save className="h-4 w-4" /> {saving ? 'Saving…' : status === 'published' ? 'Preview changes' : 'Save draft'}
              </button>
            </div>
            <BlogContentEditor value={content} onChange={handleContentChange} />
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
            <h2 className="font-serif text-lg text-brown">Publish</h2>
            <p className="mt-2 text-xs text-charcoal/50">Current status: <strong className="capitalize">{status}</strong></p>
            <p role="status" className="mt-1 text-xs text-charcoal/55">{contentDirty ? 'Unsaved editor changes' : 'All editor changes saved'}</p>
            <button type="submit" disabled={saving} className="btn-secondary mt-4 inline-flex w-full items-center justify-center gap-2 disabled:opacity-50">
              <Save className="h-4 w-4" /> {saving ? 'Saving…' : status === 'published' ? 'Preview changes' : 'Save draft'}
            </button>
            <button type="button" disabled={saving} onClick={(event) => {
              const form = event.currentTarget.form;
              if (form?.reportValidity()) openPreview();
            }} className="btn-primary mt-2 inline-flex w-full items-center justify-center gap-2 disabled:opacity-50">
              <Eye className="h-4 w-4" /> Review before publishing
            </button>
          </section>

          <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
            <h2 className="font-serif text-lg text-brown">Search appearance</h2>
            <label className="mt-3 block text-sm font-medium text-charcoal/70" htmlFor="seo-title">SEO title</label>
            <input id="seo-title" value={seoTitle} onChange={(event) => setSeoTitle(event.target.value)} className={inputClass} maxLength={60} />
            <p className="mt-1 text-xs text-charcoal/40">{seoTitle.length}/60 characters</p>
            <label className="mt-3 block text-sm font-medium text-charcoal/70" htmlFor="seo-description">Meta description</label>
            <textarea id="seo-description" value={seoDescription} onChange={(event) => setSeoDescription(event.target.value)} rows={4} className={inputClass} maxLength={160} />
            <p className="mt-2 text-xs text-charcoal/40">{seoDescription.length}/160 characters</p>
            <label className="mt-4 block text-sm font-medium text-charcoal/70" htmlFor="seo-canonical">Canonical URL (optional)</label>
            <input id="seo-canonical" type="url" value={canonicalUrl} onChange={(event) => setCanonicalUrl(event.target.value)} className={inputClass} placeholder="https://example.com/original-article" maxLength={2048} />
            <p className="mt-1 text-xs text-charcoal/45">Leave blank to use this article’s public URL. Use a canonical override only when this article is intentionally a copy of another canonical source.</p>
            <label className="mt-4 block text-sm font-medium text-charcoal/70" htmlFor="seo-social-image">Social sharing image URL (optional)</label>
            <input id="seo-social-image" type="url" value={socialImageUrl} onChange={(event) => setSocialImageUrl(event.target.value)} className={inputClass} placeholder="https://cdn.example.com/article-social-image.jpg" maxLength={2048} />
            <p className="mt-1 text-xs text-charcoal/45">Used for Open Graph and Twitter previews. If blank, the featured image is used.</p>
            <div className="mt-4 rounded-brand border border-gold/15 bg-cream-dark/40 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-charcoal/50">Search result preview</p>
              <p className="mt-2 line-clamp-2 text-sm font-medium text-blue-800">{seoTitle.trim() || title || 'Article title'}</p>
              <p className="mt-1 truncate text-xs text-green-800">{canonicalUrl.trim() || `/blog/${slugify(slug) || 'your-article'}`}</p>
              <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-charcoal/65">{seoDescription.trim() || excerpt || 'Your article summary will appear here.'}</p>
              <p className="mt-3 text-xs text-charcoal/45">Social image: {socialImageUrl.trim() ? 'Custom social image selected' : featuredImageUrl ? 'Featured image fallback' : 'No image selected'}</p>
            </div>
          </section>
        </aside>
      </form>
    </div>
  );
}
