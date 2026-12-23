import type { Category } from '@/types';

/**
 * Pure helpers for the category tree. Slugs are unique across the whole tree,
 * so a slug alone identifies a category at any depth.
 */

export interface CategoryNode extends Category {
  children: CategoryNode[];
  depth: number;
}

const bySortThenName = (a: Category, b: Category): number =>
  a.sort_order - b.sort_order || a.name.localeCompare(b.name);

export function childrenOf(categories: Category[], parentId: string | null): Category[] {
  return categories.filter((c) => c.parent_id === parentId).sort(bySortThenName);
}

/** Nested tree, siblings ordered by sort_order then name. Orphans are treated as top-level. */
export function buildTree(categories: Category[]): CategoryNode[] {
  const ids = new Set(categories.map((c) => c.id));
  const build = (parentId: string | null, depth: number): CategoryNode[] =>
    categories
      .filter((c) => (parentId === null ? c.parent_id === null || !ids.has(c.parent_id) : c.parent_id === parentId))
      .sort(bySortThenName)
      .map((c) => ({ ...c, depth, children: build(c.id, depth + 1) }));
  return build(null, 0);
}

export interface CategoryOption {
  id: string;
  /** "Merch › Apparel › T-shirts" */
  label: string;
  depth: number;
}

/** Depth-first list for <select> menus, with the full path as the label. */
export function flattenForSelect(categories: Category[]): CategoryOption[] {
  const out: CategoryOption[] = [];
  const walk = (nodes: CategoryNode[], trail: string[]) => {
    for (const node of nodes) {
      const path = [...trail, node.name];
      out.push({ id: node.id, label: path.join(' › '), depth: node.depth });
      walk(node.children, path);
    }
  };
  walk(buildTree(categories), []);
  return out;
}

/** id -> "Merch › Apparel" for showing a product's category in tables. */
export function pathLabels(categories: Category[]): Map<string, string> {
  return new Map(flattenForSelect(categories).map((o) => [o.id, o.label]));
}

/** The category itself plus every category below it. */
export function descendantIds(categories: Category[], rootId: string): Set<string> {
  const result = new Set<string>([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of categories) {
      if (c.parent_id && result.has(c.parent_id) && !result.has(c.id)) {
        result.add(c.id);
        grew = true;
      }
    }
  }
  return result;
}

/** Ancestors from the top-level section down to the category itself. */
export function pathTo(categories: Category[], id: string): Category[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const path: Category[] = [];
  const seen = new Set<string>();
  let cur = byId.get(id);
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    path.unshift(cur);
    cur = cur.parent_id ? byId.get(cur.parent_id) : undefined;
  }
  return path;
}

export function findBySlug(categories: Category[], slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug);
}

/** Categories that are visible AND whose whole ancestor chain is visible. */
export function publicCategories(categories: Category[]): Category[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const ok = (c: Category): boolean => {
    const seen = new Set<string>();
    let cur: Category | undefined = c;
    while (cur) {
      if (!cur.is_visible || seen.has(cur.id)) return false;
      seen.add(cur.id);
      cur = cur.parent_id ? byId.get(cur.parent_id) : undefined;
    }
    return true;
  };
  return categories.filter(ok);
}

/** Categories that can legally become the parent of `id` (not itself or anything below it). */
export function validParents(categories: Category[], id: string): CategoryOption[] {
  const blocked = descendantIds(categories, id);
  return flattenForSelect(categories.filter((c) => !blocked.has(c.id)));
}

export interface NavRow {
  /** The category whose children this row shows ("All" selects it). */
  parent: Category;
  pills: { category: Category; count: number }[];
  activeChildId: string | null;
}

/**
 * Navigation rows for a section: one row of sub-category pills per level of
 * the currently selected path. Hidden-by-count (empty) sub-categories are dropped.
 * `counts` maps category id -> number of items in that category's whole subtree.
 */
export function buildNavRows(
  visible: Category[],
  rootId: string,
  activeId: string,
  counts: Map<string, number>
): NavRow[] {
  const path = pathTo(visible, activeId);
  const fromRoot = path.findIndex((c) => c.id === rootId);
  const trail = fromRoot >= 0 ? path.slice(fromRoot) : [];
  const rows: NavRow[] = [];

  trail.forEach((node, index) => {
    const pills = childrenOf(visible, node.id)
      .map((category) => ({ category, count: counts.get(category.id) ?? 0 }))
      .filter((pill) => pill.count > 0);
    if (pills.length > 0) {
      rows.push({ parent: node, pills, activeChildId: trail[index + 1]?.id ?? null });
    }
  });
  return rows;
}

/** Item count per category, counting every item in the category's subtree. */
export function subtreeCounts(categories: Category[], itemCategoryIds: (string | null)[]): Map<string, number> {
  const direct = new Map<string, number>();
  for (const id of itemCategoryIds) if (id) direct.set(id, (direct.get(id) ?? 0) + 1);

  const counts = new Map<string, number>();
  for (const c of categories) {
    let total = 0;
    for (const id of descendantIds(categories, c.id)) total += direct.get(id) ?? 0;
    counts.set(c.id, total);
  }
  return counts;
}

export function slugifyCategory(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-') || 'category'
  );
}

/** A slug nobody else is using (adds -2, -3, ... when taken). */
export function uniqueSlug(categories: Category[], name: string, ignoreId?: string): string {
  const taken = new Set(categories.filter((c) => c.id !== ignoreId).map((c) => c.slug));
  const base = slugifyCategory(name);
  let candidate = base;
  for (let n = 2; taken.has(candidate); n += 1) candidate = `${base}-${n}`;
  return candidate;
}
