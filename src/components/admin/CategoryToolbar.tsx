'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useCategories, useMutateCategory } from '@/hooks/useCategories';
import { flattenForSelect } from '@/lib/categories';
import type { ProductKind } from '@/types';

/** Filter values: 'all', 'none' (needs a category) or a category id. */
export const FILTER_ALL = 'all';
export const FILTER_NONE = 'none';

interface CategoryToolbarProps {
  kind: ProductKind;
  filter: string;
  onFilterChange: (value: string) => void;
  needsCategoryCount: number;
  selectedIds: string[];
  onClearSelection: () => void;
}

const selectClass =
  'rounded-brand border border-gold/30 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold';

export default function CategoryToolbar({
  kind,
  filter,
  onFilterChange,
  needsCategoryCount,
  selectedIds,
  onClearSelection,
}: CategoryToolbarProps) {
  const { data: allCategories } = useCategories();
  const categories = useMemo(() => flattenForSelect(allCategories ?? []), [allCategories]);
  const { assignCategory } = useMutateCategory();
  const [target, setTarget] = useState('');

  async function apply() {
    if (!target || selectedIds.length === 0) return;
    const categoryId = target === FILTER_NONE ? null : target;
    try {
      await assignCategory.mutateAsync({ kind, ids: selectedIds, category_id: categoryId });
      toast.success(`Updated ${selectedIds.length} item${selectedIds.length === 1 ? '' : 's'}`);
      setTarget('');
      onClearSelection();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update categories');
    }
  }

  return (
    <div className="mb-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm text-charcoal/60" htmlFor={`${kind}-category-filter`}>
          Category
        </label>
        <select
          id={`${kind}-category-filter`}
          value={filter}
          onChange={(e) => onFilterChange(e.target.value)}
          className={selectClass}
        >
          <option value={FILTER_ALL}>All</option>
          <option value={FILTER_NONE}>Needs category ({needsCategoryCount})</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.label}
            </option>
          ))}
        </select>
        {needsCategoryCount > 0 && filter !== FILTER_NONE && (
          <button
            type="button"
            onClick={() => onFilterChange(FILTER_NONE)}
            className="text-sm text-gold hover:underline"
          >
            Show {needsCategoryCount} that need a category
          </button>
        )}
      </div>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-brand-md border border-gold/30 bg-gold/10 px-4 py-3">
          <span className="text-sm font-medium text-brown">{selectedIds.length} selected</span>
          <select
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            aria-label="Category to assign"
            className={selectClass}
          >
            <option value="">Assign to…</option>
            <option value={FILTER_NONE}>Uncategorized (clear)</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={apply}
            disabled={!target || assignCategory.isPending}
            className="btn-primary disabled:opacity-50"
          >
            {assignCategory.isPending ? 'Applying…' : 'Apply'}
          </button>
          <button type="button" onClick={onClearSelection} className="text-sm text-charcoal/60 hover:underline">
            Clear selection
          </button>
        </div>
      )}
    </div>
  );
}
