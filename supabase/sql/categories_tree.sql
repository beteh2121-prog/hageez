-- Category TREE: one shared list with sub-categories. Run once in Supabase -> SQL Editor.
-- Safe to run whether or not the older per-section categories.sql was run, and safe to re-run.
--
-- Result:
--   * top-level categories (Merch, Downloads, eBooks + any you add) are "sections"
--   * any category can have sub-categories (parent_id)
--   * any product, from any source, can be placed in any category
--   * existing merch categories move under "Merch", existing download categories under "Downloads"

CREATE TABLE IF NOT EXISTS categories (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id   uuid REFERENCES categories(id) ON DELETE SET NULL,
  name        text NOT NULL,
  slug        text NOT NULL,
  description text,
  sort_order  integer NOT NULL DEFAULT 0,
  is_visible  boolean NOT NULL DEFAULT true,
  created_at  timestamptz DEFAULT now()
);

ALTER TABLE categories ADD COLUMN IF NOT EXISTS parent_id uuid REFERENCES categories(id) ON DELETE SET NULL;

DO $$
DECLARE
  has_kind boolean;
  merch_root uuid;
  downloads_root uuid;
  ebooks_root uuid;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'categories' AND column_name = 'kind'
  ) INTO has_kind;

  IF has_kind THEN
    -- Old per-section table: move its rows under new top-level sections.
    -- Free the reserved slugs in case an old category already used one.
    UPDATE categories SET slug = slug || '-' || left(id::text, 4)
    WHERE slug IN ('merch', 'downloads', 'ebooks');

    EXECUTE $q$INSERT INTO categories (kind, name, slug, sort_order) VALUES ('merch', 'Merch', 'merch', 0)$q$;
    EXECUTE $q$INSERT INTO categories (kind, name, slug, sort_order) VALUES ('download', 'Downloads', 'downloads', 1)$q$;
    EXECUTE $q$INSERT INTO categories (kind, name, slug, sort_order) VALUES ('download', 'eBooks', 'ebooks', 2)$q$;

    SELECT id INTO merch_root     FROM categories WHERE slug = 'merch'     AND parent_id IS NULL;
    SELECT id INTO downloads_root FROM categories WHERE slug = 'downloads' AND parent_id IS NULL;

    EXECUTE format(
      $q$UPDATE categories SET parent_id = %L
         WHERE kind = 'merch' AND parent_id IS NULL AND slug NOT IN ('merch','downloads','ebooks')$q$, merch_root);
    EXECUTE format(
      $q$UPDATE categories SET parent_id = %L
         WHERE kind = 'download' AND parent_id IS NULL AND slug NOT IN ('merch','downloads','ebooks')$q$, downloads_root);

    -- Slugs must now be unique across the whole tree (they are the public URL).
    UPDATE categories c SET slug = c.slug || '-' || left(c.id::text, 4)
    FROM (
      SELECT id, row_number() OVER (PARTITION BY slug ORDER BY created_at, id) AS rn FROM categories
    ) d
    WHERE c.id = d.id AND d.rn > 1;

    ALTER TABLE categories DROP COLUMN kind;
  ELSE
    -- Fresh install (or already migrated): make sure the three default sections exist.
    INSERT INTO categories (name, slug, sort_order)
    SELECT v.name, v.slug, v.ord
    FROM (VALUES ('Merch', 'merch', 0), ('Downloads', 'downloads', 1), ('eBooks', 'ebooks', 2)) AS v(name, slug, ord)
    WHERE NOT EXISTS (SELECT 1 FROM categories c WHERE c.slug = v.slug);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS categories_slug_key ON categories(slug);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read categories" ON categories;
CREATE POLICY "Public read categories" ON categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin write categories" ON categories;
CREATE POLICY "Admin write categories" ON categories FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
);

-- Products link to a category; the legacy text column stays in sync.
ALTER TABLE merch     ADD COLUMN IF NOT EXISTS category_id uuid REFERENCES categories(id) ON DELETE SET NULL;
ALTER TABLE downloads ADD COLUMN IF NOT EXISTS category_id uuid REFERENCES categories(id) ON DELETE SET NULL;
ALTER TABLE downloads ADD COLUMN IF NOT EXISTS category text;
CREATE INDEX IF NOT EXISTS idx_merch_category_id     ON merch(category_id);
CREATE INDEX IF NOT EXISTS idx_downloads_category_id ON downloads(category_id);

CREATE OR REPLACE FUNCTION sync_category_name() RETURNS trigger AS $$
BEGIN
  IF NEW.category_id IS NULL THEN
    NEW.category := NULL;
  ELSE
    SELECT name INTO NEW.category FROM categories WHERE id = NEW.category_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_merch_category ON merch;
CREATE TRIGGER trg_merch_category BEFORE INSERT OR UPDATE OF category_id ON merch
  FOR EACH ROW EXECUTE FUNCTION sync_category_name();

DROP TRIGGER IF EXISTS trg_downloads_category ON downloads;
CREATE TRIGGER trg_downloads_category BEFORE INSERT OR UPDATE OF category_id ON downloads
  FOR EACH ROW EXECUTE FUNCTION sync_category_name();

CREATE OR REPLACE FUNCTION propagate_category_rename() RETURNS trigger AS $$
BEGIN
  UPDATE merch     SET category = NEW.name WHERE category_id = NEW.id;
  UPDATE downloads SET category = NEW.name WHERE category_id = NEW.id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_category_rename ON categories;
CREATE TRIGGER trg_category_rename AFTER UPDATE OF name ON categories
  FOR EACH ROW EXECUTE FUNCTION propagate_category_rename();

-- Tree safety: no self-parent, no loops, at most 4 levels deep.
CREATE OR REPLACE FUNCTION check_category_tree() RETURNS trigger AS $$
DECLARE
  cur uuid := NEW.parent_id;
  depth integer := 1;
BEGIN
  WHILE cur IS NOT NULL LOOP
    IF cur = NEW.id THEN
      RAISE EXCEPTION 'A category cannot be placed inside itself or one of its own sub-categories.';
    END IF;
    depth := depth + 1;
    IF depth > 4 THEN
      RAISE EXCEPTION 'Categories can be nested at most 4 levels deep.';
    END IF;
    SELECT parent_id INTO cur FROM categories WHERE id = cur;
  END LOOP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_category_tree ON categories;
CREATE TRIGGER trg_category_tree BEFORE INSERT OR UPDATE OF parent_id ON categories
  FOR EACH ROW EXECUTE FUNCTION check_category_tree();

-- Deleting a category moves its sub-categories AND its products up one level
-- (to the parent, or to "uncategorized" if it was top-level). Nothing is lost.
CREATE OR REPLACE FUNCTION category_before_delete() RETURNS trigger AS $$
BEGIN
  UPDATE merch      SET category_id = OLD.parent_id WHERE category_id = OLD.id;
  UPDATE downloads  SET category_id = OLD.parent_id WHERE category_id = OLD.id;
  UPDATE categories SET parent_id   = OLD.parent_id WHERE parent_id   = OLD.id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_category_delete ON categories;
CREATE TRIGGER trg_category_delete BEFORE DELETE ON categories
  FOR EACH ROW EXECUTE FUNCTION category_before_delete();

-- ── First category for newly synced products ────────────────────────────
-- The catalog sync never writes category_id (so your choices survive
-- re-syncs). New rows would therefore start uncategorized; this gives each
-- NEW row a starting section. INSERT only: existing rows are never touched,
-- and you can move any product afterwards.
CREATE OR REPLACE FUNCTION public.default_product_category()
RETURNS TRIGGER AS $$
DECLARE
  target text;
BEGIN
  IF NEW.category_id IS NOT NULL THEN
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'merch' THEN
    target := 'merch';
  ELSIF COALESCE(to_jsonb(NEW) ->> 'kind', 'download') = 'ebook' THEN
    target := 'ebooks';
  ELSE
    target := 'downloads';
  END IF;

  SELECT id INTO NEW.category_id FROM public.categories WHERE slug = target LIMIT 1;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_merch_default_category ON public.merch;
CREATE TRIGGER trg_merch_default_category
  BEFORE INSERT ON public.merch
  FOR EACH ROW EXECUTE FUNCTION public.default_product_category();

DROP TRIGGER IF EXISTS trg_downloads_default_category ON public.downloads;
CREATE TRIGGER trg_downloads_default_category
  BEFORE INSERT ON public.downloads
  FOR EACH ROW EXECUTE FUNCTION public.default_product_category();
