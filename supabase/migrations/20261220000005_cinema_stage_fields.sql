-- Add stage / theater support fields to VOL. 06 Cinema (media_entries)
-- media_type now supports 'movie' | 'tv' | 'stage'
ALTER TABLE public.media_entries
  ADD COLUMN IF NOT EXISTS venue TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS cast_members TEXT[] NOT NULL DEFAULT '{}'::text[];
