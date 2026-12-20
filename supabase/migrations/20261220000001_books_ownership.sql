-- Add optional physical copy ownership tracking to book_entries
-- Separate from reading status ('want' | 'reading' | 'read') since most books are borrowed from the library.

ALTER TABLE public.book_entries
  ADD COLUMN IF NOT EXISTS ownership text
  CHECK (ownership IS NULL OR ownership IN ('owned', 'want_to_own'));

CREATE INDEX IF NOT EXISTS idx_book_entries_ownership
  ON public.book_entries (ownership)
  WHERE ownership IS NOT NULL;
