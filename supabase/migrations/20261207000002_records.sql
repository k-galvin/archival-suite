-- Archival Suite: VOL. 09 Records (Curated Favorite Albums & Listening Archive)
-- Owner UUID: dcd2012e-9bf4-4ca0-a423-276b1ed656b6
-- Guardrails: Zero Realtime, zero base64 in Postgres, strict owner-only RLS.

CREATE TABLE IF NOT EXISTS public.record_entries (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  release_year INTEGER,
  genre TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'archive',
  cover_url TEXT DEFAULT '',
  spotify_url TEXT DEFAULT '',
  moods TEXT[] NOT NULL DEFAULT '{}'::text[],
  favorite_tracks TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  vinyl BOOLEAN NOT NULL DEFAULT FALSE,
  vinyl_wishlist BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_record_entries_user_year
  ON public.record_entries (user_id, release_year DESC NULLS LAST);

ALTER TABLE public.record_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner only record_entries" ON public.record_entries;
CREATE POLICY "Owner only record_entries"
  ON public.record_entries
  FOR ALL
  TO authenticated
  USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
  WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);
