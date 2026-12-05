-- Owner-managed categories, one list per section. Run once in Supabase -> SQL Editor.
CREATE TABLE IF NOT EXISTS categories (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind        text NOT NULL CHECK (kind IN ('merch', 'download')),
  name        text NOT NULL,
  slug        text NOT NULL,
  description text,
  sort_order  integer NOT NULL DEFAULT 0,
  is_visible  boolean NOT NULL DEFAULT true,
  created_at  timestamptz DEFAULT now(),
  UNIQUE (kind, slug)
);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read categories" ON categories;
CREATE POLICY "Public read categories"
  ON categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admin write categories" ON categories;
CREATE POLICY "Admin write categories"
  ON categories FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

ALTER TABLE merch     ADD COLUMN IF NOT EXISTS category_id uuid REFERENCES categories(id) ON DELETE SET NULL;
ALTER TABLE downloads ADD COLUMN IF NOT EXISTS category_id uuid REFERENCES categories(id) ON DELETE SET NULL;
ALTER TABLE downloads ADD COLUMN IF NOT EXISTS category text;

CREATE INDEX IF NOT EXISTS idx_merch_category_id     ON merch(category_id);
CREATE INDEX IF NOT EXISTS idx_downloads_category_id ON downloads(category_id);

-- Copy existing merch.category text into the new table, then link rows.
INSERT INTO categories (kind, name, slug, sort_order)
SELECT 'merch', c,
       trim(both '-' from lower(regexp_replace(c, '[^a-zA-Z0-9]+', '-', 'g'))),
       row_number() OVER (ORDER BY c) - 1
FROM (
  SELECT DISTINCT trim(category) AS c
  FROM merch
  WHERE category IS NOT NULL AND trim(category) <> ''
) t
WHERE trim(both '-' from lower(regexp_replace(c, '[^a-zA-Z0-9]+', '-', 'g'))) <> ''
ON CONFLICT (kind, slug) DO NOTHING;

UPDATE merch m
SET category_id = c.id
FROM categories c
WHERE c.kind = 'merch' AND lower(c.name) = lower(trim(m.category));

-- Keep the legacy text column in sync so storefront filters keep working.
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
CREATE TRIGGER trg_merch_category
  BEFORE INSERT OR UPDATE OF category_id ON merch
  FOR EACH ROW EXECUTE FUNCTION sync_category_name();

DROP TRIGGER IF EXISTS trg_downloads_category ON downloads;
CREATE TRIGGER trg_downloads_category
  BEFORE INSERT OR UPDATE OF category_id ON downloads
  FOR EACH ROW EXECUTE FUNCTION sync_category_name();

-- Renaming a category updates every product that uses it.
CREATE OR REPLACE FUNCTION propagate_category_rename() RETURNS trigger AS $$
BEGIN
  UPDATE merch     SET category = NEW.name WHERE category_id = NEW.id;
  UPDATE downloads SET category = NEW.name WHERE category_id = NEW.id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_category_rename ON categories;
CREATE TRIGGER trg_category_rename
  AFTER UPDATE OF name ON categories
  FOR EACH ROW EXECUTE FUNCTION propagate_category_rename();
