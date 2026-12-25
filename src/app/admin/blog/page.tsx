'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, FileText, AlertCircle, Settings2 } from 'lucide-react';
import Breadcrumb from '@/components/admin/Breadcrumb';
import { createClient } from '@/lib/supabase/client';

type BlogPost = {
  id: string;
  title: string;
  slug: string;
  status: 'draft' | 'scheduled' | 'published' | 'archived';
  updated_at: string;
  published_at: string | null;
};

export default function AdminBlogPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError('');
    const supabase = createClient();
    const { data, error: requestError } = await supabase
      .from('blog_posts')
      .select('id,title,slug,status,updated_at,published_at')
      .order('updated_at', { ascending: false });

    if (requestError) {
      setError(requestError.message);
      setPosts([]);
    } else {
      setPosts((data ?? []) as BlogPost[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  const filteredPosts = posts.filter((post) =>
    `${post.title} ${post.slug}`.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div>
      <Breadcrumb items={[{ label: 'Blog & Editorial' }]} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-brown">Blog & Editorial</h1>
          <p className="mt-1 text-sm text-charcoal/50">Manage articles, drafts, and published stories.</p>
        </div>
        <div className="flex items-center gap-2">
        <Link href="/admin/blog/settings" className="btn-secondary inline-flex items-center gap-2"><Settings2 className="h-4 w-4" /> Editorial settings</Link>
        <Link href="/admin/blog/new" className="btn-primary inline-flex items-center gap-2">
          <Plus className="h-4 w-4" /> New Article
        </Link>
        </div>
      </div>

      {error ? (
        <div className="rounded-brand-md border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4" /> Native CMS setup is not active yet
          </div>
          <p className="mt-2">
            The native editorial database is not available in the connected project, or the database is temporarily unavailable. The public blog now uses this same native CMS, so publishing will resume once the database is ready.
          </p>
          <p className="mt-2 text-xs opacity-75">Database response: {error}</p>
        </div>
      ) : (
        <>
          <div className="mb-4 flex max-w-md items-center gap-2 rounded-brand border border-gold/20 bg-white px-3">
            <Search className="h-4 w-4 text-charcoal/40" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search articles…"
              className="w-full border-0 bg-transparent py-2 text-sm outline-none"
              aria-label="Search articles"
            />
          </div>

          <div className="overflow-x-auto rounded-brand-md border border-gold/10 bg-white shadow-gold-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream-dark text-charcoal/60">
                <tr>
                  <th className="px-4 py-3 font-medium">Article</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Last updated</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-charcoal/50">Loading articles…</td></tr>
                ) : filteredPosts.length ? filteredPosts.map((post) => (
                  <tr key={post.id} className="border-t border-gold/5">
                    <td className="px-4 py-3">
                      <p className="font-medium text-brown">{post.title}</p>
                      <p className="mt-1 text-xs text-charcoal/40">/blog/{post.slug}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-1 text-xs ${post.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                        {post.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-charcoal/60">{new Date(post.updated_at).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <Link href={`/admin/blog/${post.id}`} className="font-medium text-gold hover:underline">Edit</Link>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={4} className="px-4 py-12 text-center text-charcoal/50">
                      <FileText className="mx-auto mb-2 h-7 w-7 opacity-40" />
                      {query ? 'No articles match your search.' : 'No articles yet. Create your first article.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
