'use client';

import type { NavRow } from '@/lib/categories';

interface CategoryPillsProps {
  rows: NavRow[];
  /** Called with the category id to show ("All" selects the row's parent). */
  onSelect: (id: string) => void;
}

/** One row of pills per level: sections first, then sub-categories of the chosen one. */
export default function CategoryPills({ rows, onSelect }: CategoryPillsProps) {
  if (rows.length === 0) return null;

  return (
    <div className="mb-8 flex flex-col gap-3">
      {rows.map((row) => (
        <div key={row.parent.id} className="flex flex-wrap gap-2" role="group" aria-label={row.parent.name}>
          <button
            type="button"
            onClick={() => onSelect(row.parent.id)}
            className={row.activeChildId === null ? 'filter-pill active' : 'filter-pill'}
          >
            All
          </button>
          {row.pills.map(({ category, count }) => (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelect(category.id)}
              className={row.activeChildId === category.id ? 'filter-pill active' : 'filter-pill'}
            >
              {category.name} <span className="opacity-60">({count})</span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
