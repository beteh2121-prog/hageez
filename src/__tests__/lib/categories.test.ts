import { describe, expect, it } from 'vitest';
import {
  buildNavRows,
  buildTree,
  descendantIds,
  flattenForSelect,
  publicCategories,
  subtreeCounts,
  uniqueSlug,
  validParents,
} from '@/lib/categories';
import type { Category } from '@/types';

function cat(id: string, name: string, parent_id: string | null, extra: Partial<Category> = {}): Category {
  return {
    id, name, slug: name.toLowerCase().replace(/\s+/g, '-'), parent_id,
    description: null, sort_order: 0, is_visible: true,
    created_at: '', updated_at: '', ...extra,
  } as Category;
}

const tree: Category[] = [
  cat('m', 'Merch', null),
  cat('a', 'Apparel', 'm', { sort_order: 1 }),
  cat('t', 'T-shirts', 'a'),
  cat('d', 'Downloads', null, { sort_order: 1 }),
  cat('p', 'Prayers', 'd'),
];

describe('category tree', () => {
  it('nests children under parents', () => {
    const built = buildTree(tree);
    expect(built.map((n) => n.name)).toEqual(['Merch', 'Downloads']);
    expect(built[0]?.children[0]?.children[0]?.depth).toBe(2);
  });

  it('labels select options with the full path', () => {
    expect(flattenForSelect(tree).map((o) => o.label)).toContain('Merch › Apparel › T-shirts');
  });

  it('finds descendants and blocks loops when choosing a parent', () => {
    expect([...descendantIds(tree, 'm')].sort()).toEqual(['a', 'm', 't']);
    const ids = validParents(tree, 'a').map((o) => o.id);
    expect(ids).not.toContain('a');
    expect(ids).not.toContain('t');
    expect(ids).toContain('d');
  });

  it('hides a category whose ancestor is hidden', () => {
    const hidden = tree.map((c) => (c.id === 'a' ? { ...c, is_visible: false } : c));
    expect(publicCategories(hidden).map((c) => c.id).sort()).toEqual(['d', 'm', 'p']);
  });

  it('counts whole subtrees and drops empty pills from nav rows', () => {
    const counts = subtreeCounts(tree, ['t', 't', 'p', null]);
    expect(counts.get('m')).toBe(2);
    expect(counts.get('a')).toBe(2);
    const rows = buildNavRows(tree, 'm', 'a', counts);
    expect(rows[0]?.pills.map((p) => p.category.id)).toEqual(['a']);
    expect(rows[1]?.pills.map((p) => p.category.id)).toEqual(['t']);
  });

  it('makes slugs unique across the whole tree', () => {
    expect(uniqueSlug(tree, 'Apparel')).toBe('apparel-2');
    expect(uniqueSlug(tree, 'Apparel', 'a')).toBe('apparel');
    expect(uniqueSlug(tree, 'Hats & Caps')).toBe('hats-caps');
  });
});
