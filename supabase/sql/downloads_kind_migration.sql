-- PART A: split digital items into ebooks vs downloads.
-- Run once in Supabase -> SQL Editor.

ALTER TABLE downloads
  ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'download'
    CHECK (kind IN ('ebook', 'download'));

CREATE INDEX IF NOT EXISTS idx_downloads_kind ON downloads(kind);

-- One-time backfill of existing rows (the sync in Part B keeps it right afterwards).
-- Spreadsheets / templates / trackers stay 'download'.
UPDATE downloads
SET kind = 'download'
WHERE title ~* '(tracker|template|excel|xlsx|spreadsheet|worksheet|budget|checklist|planner)';

-- Everything else from Gumroad, and EPUB manual uploads, becomes an ebook.
UPDATE downloads
SET kind = 'ebook'
WHERE kind = 'download'
  AND title !~* '(tracker|template|excel|xlsx|spreadsheet|worksheet|budget|checklist|planner)'
  AND (source = 'gumroad' OR file_type = 'epub');

-- Manual overrides (edit the titles, then run). Examples:
-- UPDATE downloads SET kind = 'ebook'    WHERE title ILIKE '%metshafe%';
-- UPDATE downloads SET kind = 'download' WHERE title ILIKE '%construction works%';
