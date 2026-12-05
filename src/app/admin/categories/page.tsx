'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Breadcrumb from '@/components/admin/Breadcrumb';
import { inputClass } from '@/components/admin/forms/FormField';
import { useCategories, useMutateCategory } from '@/hooks/useCategories';
import { cn } from '@/lib/utils/cn';
import type { CategoryKind } from '@/types';

const TABS: { kind: CategoryKind; label: string }[] = [
  { kind: 'merch', label: 'Merch' },
  { kind: 'download', label: 'Downloads & eBooks' },
];

function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong';
}

export default function AdminCategoriesPage() {
  const [kind, setKind] = useState<CategoryKind>('merch');
  const [newName, setNewName] = useState('');
  const { data: categories = [], isLoading } = useCategories(kind);
  const { createCategory, updateCategory, deleteCategory, reorderCategories } = useMutateCategory();

  async function handleAdd() {
    const name = newName.trim();
    if (!name) return;
    try {
      await createCategory.mutateAsync({ kind, name, sort_order: categories.length });
      setNewName('');
      toast.success('Category added');
    } catch (err) {
      toast.error(messageOf(err));
    }
  }

  async function handleRename(id: string, current: string, value: string) {
    const name = value.trim();
    if (!name || name === current) return;
    try {
      await updateCategory.mutateAsync({ id, name });
      toast.success('Category renamed everywhere');
    } catch (err) {
      toast.error(messageOf(err));
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!window.confirm(`Delete "${name}"? Its products will become uncategorized.`)) return;
    try {
      await deleteCategory.mutateAsync(id);
      toast.success('Category deleted');
    } catch (err) {
      toast.error(messageOf(err));
    }
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    const a = categories[index];
    const b = categories[target];
    if (!a || !b) return;
    const next = [...categories];
    next[index] = b;
    next[target] = a;
    reorderCategories.mutate(
      next.map((category, i) => ({ id: category.id, sort_order: i })),
      { onError: (err) => toast.error(messageOf(err)) }
    );
  }

  return (
    <div>
      <Breadcrumb items={[{ label: 'Categories' }]} />
      <h1 className="mb-6 font-serif text-2xl text-brown">Categories</h1>

      <div className="mb-6 flex gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.kind}
            type="button"
            onClick={() => setKind(tab.kind)}
            className={kind === tab.kind ? 'filter-pill active' : 'filter-pill'}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="max-w-2xl rounded-brand-md border border-gold/10 bg-white p-5 shadow-gold-sm">
        <div className="mb-5 flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            placeholder="New category name…"
            className={cn(inputClass, 'mt-0 flex-1')}
          />
          <button
            type="button"
            onClick={handleAdd}
            disabled={!newName.trim() || createCategory.isPending}
            className="btn-primary inline-flex items-center gap-2 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
        </div>

        {isLoading ? (
          <p className="text-sm text-charcoal/50">Loading…</p>
        ) : categories.length === 0 ? (
          <p className="text-sm text-charcoal/50">No categories yet. Add your first one above.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-gold/10">
            {categories.map((category, index) => (
              <li key={category.id} className="flex items-center gap-3 py-2.5">
                <div className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label="Move up"
                    className="text-charcoal/50 hover:text-gold disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === categories.length - 1}
                    aria-label="Move down"
                    className="text-charcoal/50 hover:text-gold disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                <input
                  key={`${category.id}-${category.name}`}
                  defaultValue={category.name}
                  onBlur={(e) => handleRename(category.id, category.name, e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                  className={cn(inputClass, 'mt-0 flex-1')}
                />

                <button
                  type="button"
                  onClick={() => updateCategory.mutate({ id: category.id, is_visible: !category.is_visible })}
                  aria-label={category.is_visible ? 'Hide category' : 'Show category'}
                  title={category.is_visible ? 'Visible on the site' : 'Hidden from the site'}
                  className={category.is_visible ? 'text-gold' : 'text-charcoal/30'}
                >
                  {category.is_visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(category.id, category.name)}
                  aria-label="Delete category"
                  className="text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
