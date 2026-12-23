'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, FolderPlus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Breadcrumb from '@/components/admin/Breadcrumb';
import { inputClass } from '@/components/admin/forms/FormField';
import { useCategories, useCategoryCounts, useMutateCategory } from '@/hooks/useCategories';
import { buildTree, childrenOf, flattenForSelect, validParents, type CategoryNode } from '@/lib/categories';
import type { Category } from '@/types';

function flatten(nodes: CategoryNode[]): CategoryNode[] {
  return nodes.flatMap((n) => [n, ...flatten(n.children)]);
}

export default function AdminCategoriesPage() {
  const { data, isLoading } = useCategories();
  const { data: counts } = useCategoryCounts();
  const { createCategory, updateCategory, deleteCategory, reorderCategories } = useMutateCategory();
  const categories = useMemo<Category[]>(() => data ?? [], [data]);
  const rows = useMemo(() => flatten(buildTree(categories)), [categories]);

  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  async function run(action: () => Promise<unknown>, success?: string) {
    try {
      await action();
      if (success) toast.success(success);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong');
    }
  }

  function add() {
    if (!name.trim()) return;
    run(async () => {
      await createCategory.mutateAsync({ name, parent_id: parentId || null, existing: categories });
      setName('');
    }, 'Category added');
  }

  function move(node: Category, direction: -1 | 1) {
    const siblings = childrenOf(categories, node.parent_id);
    const index = siblings.findIndex((s) => s.id === node.id);
    const target = siblings[index + direction];
    if (!target) return;
    // Rewrite the whole sibling order so equal sort_order values can't stall a swap.
    const order = siblings.map((s) => s.id);
    order.splice(index, 1);
    order.splice(index + direction, 0, node.id);
    run(() => reorderCategories.mutateAsync(order.map((id, i) => ({ id, sort_order: i }))));
  }

  function remove(node: Category) {
    const note = 'Its products and sub-categories move up one level.';
    if (!window.confirm(`Delete "${node.name}"? ${note}`)) return;
    run(() => deleteCategory.mutateAsync(node.id), 'Category deleted');
  }

  function saveName(node: Category) {
    const next = editName.trim();
    setEditing(null);
    if (!next || next === node.name) return;
    run(() => updateCategory.mutateAsync({ id: node.id, name: next }), 'Renamed');
  }

  const parentOptions = flattenForSelect(categories);

  return (
    <div>
      <Breadcrumb items={[{ label: 'Categories' }]} />
      <h1 className="mb-2 font-serif text-2xl text-brown">Categories</h1>
      <p className="mb-6 max-w-2xl text-sm text-charcoal/60">
        One tree for everything you sell. Put any Fourthwall or Gumroad product in any category, and nest
        sub-categories up to four levels deep. Move products from Admin → Products or Downloads.
      </p>

      <div className="mb-6 flex max-w-3xl flex-wrap items-end gap-3 rounded-brand-md border border-gold/10 bg-white p-4 shadow-gold-sm">
        <div className="min-w-[180px] flex-1">
          <label className="text-sm font-medium text-charcoal/70">New category</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
            placeholder="e.g. Prayer books"
            className={inputClass}
          />
        </div>
        <div className="min-w-[200px] flex-1">
          <label className="text-sm font-medium text-charcoal/70">Inside</label>
          <select value={parentId} onChange={(e) => setParentId(e.target.value)} className={inputClass}>
            <option value="">Top level (new section)</option>
            {parentOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={add}
          disabled={!name.trim() || createCategory.isPending}
          className="btn-primary gap-2 disabled:opacity-60"
        >
          <FolderPlus className="h-4 w-4" /> Add
        </button>
      </div>

      {isLoading ? (
        <p className="text-charcoal/50">Loading…</p>
      ) : (
        <ul className="max-w-3xl divide-y divide-gold/10 rounded-brand-md border border-gold/10 bg-white shadow-gold-sm">
          {rows.map((node) => {
            const siblings = childrenOf(categories, node.parent_id);
            const index = siblings.findIndex((s) => s.id === node.id);
            return (
              <li
                key={node.id}
                className="flex flex-wrap items-center gap-2 px-4 py-2.5"
                style={{ paddingLeft: `${1 + node.depth * 1.5}rem` }}
              >
                {editing === node.id ? (
                  <input
                    autoFocus
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={() => saveName(node)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveName(node);
                      if (e.key === 'Escape') setEditing(null);
                    }}
                    className={`${inputClass} mt-0 max-w-[220px]`}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(node.id);
                      setEditName(node.name);
                    }}
                    className={`text-left text-sm ${node.is_visible ? 'text-brown' : 'text-charcoal/40 line-through'}`}
                    title="Click to rename"
                  >
                    {node.name}
                  </button>
                )}
                <span className="text-xs text-charcoal/40">{counts?.get(node.id) ?? 0} items</span>

                <div className="ml-auto flex items-center gap-1">
                  <select
                    aria-label={`Move ${node.name} inside`}
                    value={node.parent_id ?? ''}
                    onChange={(e) =>
                      run(
                        () => updateCategory.mutateAsync({ id: node.id, parent_id: e.target.value || null }),
                        'Moved'
                      )
                    }
                    className="filter-select max-w-[170px] py-1 text-xs"
                  >
                    <option value="">Top level</option>
                    {validParents(categories, node.id).map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <button type="button" aria-label="Move up" disabled={index <= 0} onClick={() => move(node, -1)} className="p-1 text-charcoal/50 hover:text-gold disabled:opacity-30">
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" aria-label="Move down" disabled={index === siblings.length - 1} onClick={() => move(node, 1)} className="p-1 text-charcoal/50 hover:text-gold disabled:opacity-30">
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={node.is_visible ? 'Hide on storefront' : 'Show on storefront'}
                    onClick={() => run(() => updateCategory.mutateAsync({ id: node.id, is_visible: !node.is_visible }))}
                    className="p-1 text-charcoal/50 hover:text-gold"
                  >
                    {node.is_visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <button type="button" aria-label="Delete" onClick={() => remove(node)} className="p-1 text-red-600 hover:text-red-800">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
          {rows.length === 0 && <li className="px-4 py-8 text-center text-sm text-charcoal/50">No categories yet.</li>}
        </ul>
      )}
    </div>
  );
}
