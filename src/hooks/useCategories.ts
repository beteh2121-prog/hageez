'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { slugify } from '@/lib/utils/slugify';
import type { Category, CategoryKind } from '@/types';

export function useCategories(kind: CategoryKind) {
  const supabase = createClient();

  return useQuery({
    queryKey: ['admin', 'categories', kind],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('kind', kind)
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true });
      if (error) throw error;
      return data as Category[];
    },
    staleTime: 30_000,
  });
}

export function useMutateCategory() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'downloads'] });
  }

  const createCategory = useMutation({
    mutationFn: async (input: { kind: CategoryKind; name: string; sort_order: number }) => {
      // Amharic names have no Latin letters, so fall back to a generated slug.
      const slug = slugify(input.name) || `cat-${Date.now().toString(36)}`;
      const { error } = await supabase.from('categories').insert({ ...input, slug });
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  // The slug is never changed on rename, so category URLs stay stable for SEO.
  const updateCategory = useMutation({
    mutationFn: async ({
      id,
      ...patch
    }: {
      id: string;
      name?: string;
      is_visible?: boolean;
      description?: string | null;
    }) => {
      const { error } = await supabase.from('categories').update(patch).eq('id', id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const reorderCategories = useMutation({
    mutationFn: async (items: { id: string; sort_order: number }[]) => {
      const results = await Promise.all(
        items.map((item) => supabase.from('categories').update({ sort_order: item.sort_order }).eq('id', item.id))
      );
      const failed = results.find((r) => r.error);
      if (failed?.error) throw failed.error;
    },
    onSuccess: refresh,
  });

  return { createCategory, updateCategory, deleteCategory, reorderCategories };
}
