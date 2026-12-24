'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import Breadcrumb from '@/components/admin/Breadcrumb';
import { inputClass } from '@/components/admin/forms/FormField';
import { createClient } from '@/lib/supabase/client';

type Author = { id: string; display_name: string; slug: string; bio: string | null };
type Category = { id: string; name: string; slug: string; description: string | null };
type Tag = { id: string; name: string; slug: string };

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-');
}

export default function BlogSettingsPage() {
  const [authors, setAuthors] = useState<Author[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [authorName, setAuthorName] = useState('');
  const [authorBio, setAuthorBio] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [categoryDescription, setCategoryDescription] = useState('');
  const [tagName, setTagName] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    const supabase = createClient();
    const [a, c, t] = await Promise.all([
      supabase.from('blog_authors').select('id,display_name,slug,bio').order('display_name'),
      supabase.from('blog_categories').select('id,name,slug,description').order('name'),
      supabase.from('blog_tags').select('id,name,slug').order('name'),
    ]);
    if (a.error || c.error || t.error) setError(a.error?.message ?? c.error?.message ?? t.error?.message ?? 'Could not load editorial settings.');
    else {
      setAuthors((a.data ?? []) as Author[]);
      setCategories((c.data ?? []) as Category[]);
      setTags((t.data ?? []) as Tag[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function addAuthor(event: FormEvent) {
    event.preventDefault();
    setSaving(true); setError(''); setNotice('');
    const name = authorName.trim();
    if (!name) { setSaving(false); return; }
    const supabase = createClient();
    const { error: insertError } = await supabase.from('blog_authors').insert({
      display_name: name, slug: slugify(name), bio: authorBio.trim() || null,
    });
    if (insertError) setError(insertError.message);
    else { setAuthorName(''); setAuthorBio(''); setNotice('Author added.'); await load(); }
    setSaving(false);
  }

  async function addCategory(event: FormEvent) {
    event.preventDefault();
    setSaving(true); setError(''); setNotice('');
    const name = categoryName.trim();
    if (!name) { setSaving(false); return; }
    const supabase = createClient();
    const { error: insertError } = await supabase.from('blog_categories').insert({
      name, slug: slugify(name), description: categoryDescription.trim() || null,
    });
    if (insertError) setError(insertError.message);
    else { setCategoryName(''); setCategoryDescription(''); setNotice('Blog category added.'); await load(); }
    setSaving(false);
  }

  async function addTag(event: FormEvent) {
    event.preventDefault();
    setSaving(true); setError(''); setNotice('');
    const name = tagName.trim();
    const slug = slugify(name);
    if (!name || !slug) { setError('Enter a tag name containing letters or numbers.'); setSaving(false); return; }
    const supabase = createClient();
    const { error: insertError } = await supabase.from('blog_tags').insert({ name, slug });
    if (insertError) setError(insertError.message);
    else { setTagName(''); setNotice('Blog tag added.'); await load(); }
    setSaving(false);
  }

  return (
    <div>
      <Breadcrumb items={[{ label: 'Blog & Editorial', href: '/admin/blog' }, { label: 'Editorial settings' }]} />
      <h1 className="font-serif text-2xl text-brown">Editorial settings</h1>
      <p className="mb-6 mt-1 text-sm text-charcoal/55">Manage blog authors, blog-only categories, and tags. These are separate from store categories and product taxonomy.</p>
      {error && <p role="alert" className="mb-4 rounded-brand border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded-brand border border-green-200 bg-green-50 p-3 text-sm text-green-800">{notice}</p>}
      {loading ? <p className="text-sm text-charcoal/50">Loading editorial settings…</p> : (
        <div className="grid gap-5 xl:grid-cols-3">
          <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
            <h2 className="font-serif text-lg text-brown">Authors</h2>
            <form onSubmit={(e) => void addAuthor(e)} className="mt-4 space-y-3">
              <label className="block text-sm font-medium text-charcoal/70">Display name
                <input value={authorName} onChange={e => setAuthorName(e.target.value)} className={inputClass} required maxLength={120} />
              </label>
              <label className="block text-sm font-medium text-charcoal/70">Short biography
                <textarea value={authorBio} onChange={e => setAuthorBio(e.target.value)} className={inputClass} rows={3} maxLength={1000} />
              </label>
              <button disabled={saving || !authorName.trim()} className="btn-primary disabled:opacity-50">Add author</button>
            </form>
            <ul className="mt-5 divide-y divide-gold/10">
              {authors.map(author => <li key={author.id} className="py-3">
                <p className="text-sm font-medium text-brown">{author.display_name}</p>
                {author.bio && <p className="mt-1 text-xs text-charcoal/55">{author.bio}</p>}
                <p className="mt-1 text-xs text-charcoal/35">/{author.slug}</p>
              </li>)}
              {!authors.length && <li className="py-4 text-sm text-charcoal/45">No authors yet.</li>}
            </ul>
          </section>
          <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
            <h2 className="font-serif text-lg text-brown">Blog categories</h2>
            <form onSubmit={(e) => void addCategory(e)} className="mt-4 space-y-3">
              <label className="block text-sm font-medium text-charcoal/70">Category name
                <input value={categoryName} onChange={e => setCategoryName(e.target.value)} className={inputClass} required maxLength={120} />
              </label>
              <label className="block text-sm font-medium text-charcoal/70">Description
                <textarea value={categoryDescription} onChange={e => setCategoryDescription(e.target.value)} className={inputClass} rows={3} maxLength={500} />
              </label>
              <button disabled={saving || !categoryName.trim()} className="btn-primary disabled:opacity-50">Add blog category</button>
            </form>
            <ul className="mt-5 divide-y divide-gold/10">
              {categories.map(category => <li key={category.id} className="py-3">
                <p className="text-sm font-medium text-brown">{category.name}</p>
                {category.description && <p className="mt-1 text-xs text-charcoal/55">{category.description}</p>}
                <p className="mt-1 text-xs text-charcoal/35">/{category.slug}</p>
              </li>)}
              {!categories.length && <li className="py-4 text-sm text-charcoal/45">No blog categories yet.</li>}
            </ul>
          </section>
          <section className="rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
            <h2 className="font-serif text-lg text-brown">Blog tags</h2>
            <form onSubmit={(e) => void addTag(e)} className="mt-4 space-y-3">
              <label className="block text-sm font-medium text-charcoal/70">Tag name
                <input value={tagName} onChange={e => setTagName(e.target.value)} className={inputClass} required maxLength={80} />
              </label>
              <button disabled={saving || !tagName.trim()} className="btn-primary disabled:opacity-50">Add tag</button>
            </form>
            <ul className="mt-5 divide-y divide-gold/10">
              {tags.map(tag => <li key={tag.id} className="py-3">
                <p className="text-sm font-medium text-brown">{tag.name}</p>
                <p className="mt-1 text-xs text-charcoal/35">/{tag.slug}</p>
              </li>)}
              {!tags.length && <li className="py-4 text-sm text-charcoal/45">No tags yet.</li>}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
