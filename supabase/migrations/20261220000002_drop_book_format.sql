-- Drop unused format column from book_entries (owner only reads physical books)

ALTER TABLE public.book_entries
  DROP COLUMN IF EXISTS format;
