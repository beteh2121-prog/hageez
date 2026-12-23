'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase/client';
import { uniqueSlug } from '@/lib/categories';
import type { Category, ProductKind } from '@/types';

const KEY = ['categories'] as const;
const BATCH = 100;

/** The whole category tree as a flat list (use lib/categories helpers to shape it). */
export function useCategories() {
  const supabase = createClient();
  return useQuery({
    queryKey: KEY,
    queryFn: async (): Promise<Category[]> => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Category[];
    },
    staleTime: 30_000,
  });
}

/** Products directly inside each category (merch + downloads). */
export function useCategoryCounts() {
  const supabase = createClient();
  return useQuery({
    queryKey: [...KEY, 'counts'],
    queryFn: async (): Promise<Map<string, number>> => {
      const [merch, downloads] = await Promise.all([
        supabase.from('merch').select('category_id').not('category_id', 'is', null),
        supabase.from('downloads').select('category_id').not('category_id', 'is', null),
      ]);
      if (merch.error) throw merch.error;
      if (downloads.error) throw downloads.error;
      const counts = new Map<string, number>();
      for (const row of [...(merch.data ?? []), ...(downloads.data ?? [])] as { category_id: string }[]) {
        counts.set(row.category_id, (counts.get(row.category_id) ?? 0) + 1);
      }
      return counts;
    },
    staleTime: 15_000,
  });
}

interface CreateInput {
  name: string;
  parent_id: string | null;
  description?: string | null;
  existing: Category[];
}

interface UpdateInput {
  id: string;
  name?: string;
  description?: string | null;
  is_visible?: boolean;
  parent_id?: string | null;
  sort_order?: number;
}

interface AssignInput {
  kind: ProductKind;
  ids: string[];
  /** null = make uncategorized */
  category_id: string | null;
}

export function useMutateCategory() {
  const supabase = createClient();
  const queryClient = useQueryClient();

  function refresh() {
    queryClient.invalidateQueries({ queryKey: KEY });
    queryClient.invalidateQueries({ queryKey: ['products'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    queryClient.invalidateQueries({ queryKey: ['downloads'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'downloads'] });
  }

  const createCategory = useMutation({
    mutationFn: async ({ name, parent_id, description, existing }: CreateInput) => {
      const siblings = existing.filter((c) => c.parent_id === parent_id);
      const sort_order = siblings.reduce((max, c) => Math.max(max, c.sort_order), -1) + 1;
      const { error } = await supabase.from('categories').insert({
        name: name.trim(),
        slug: uniqueSlug(existing, name),
        parent_id,
        description: description ?? null,
        sort_order,
      });
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  const updateCategory = useMutation({
    mutationFn: async ({ id, ...changes }: UpdateInput) => {
      const { error } = await supabase.from('categories').update(changes).eq('id', id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  /** Writes a whole sibling order at once (used by the up/down arrows). */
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

  /** Sub-categories and products move up one level; nothing is deleted with it. */
  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });

  /** Moves products (from either table) into a category — or out of one. */
  const assignCategory = useMutation({
    mutationFn: async ({ kind, ids, category_id }: AssignInput) => {
      const table = kind === 'merch' ? 'merch' : 'downloads';
      for (let i = 0; i < ids.length; i += BATCH) {
        const { error } = await supabase
          .from(table)
          .update({ category_id })
          .in('id', ids.slice(i, i + BATCH));
        if (error) throw error;
      }
    },
    onSuccess: refresh,
  });

  return { createCategory, updateCategory, reorderCategories, deleteCategory, assignCategory };
}
