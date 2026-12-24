'use client';

import { useCallback, useEffect, useState } from 'react';

/** Keeps the selected category slug in ?category=… without a navigation. */
export function useCategoryParam(): [string | null, (slug: string | null) => void] {
  const [slug, setSlug] = useState<string | null>(null);

  useEffect(() => {
    setSlug(new URLSearchParams(window.location.search).get('category'));
  }, []);

  const update = useCallback((next: string | null) => {
    setSlug(next);
    const params = new URLSearchParams(window.location.search);
    if (next) params.set('category', next);
    else params.delete('category');
    const search = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${search ? `?${search}` : ''}`);
  }, []);

  return [slug, update];
}
