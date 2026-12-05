-- Archival Suite: VOL. 05 Beauty, VOL. 06 Cinema, VOL. 07 Books
-- Owner UUID: dcd2012e-9bf4-4ca0-a423-276b1ed656b6
-- Guardrails: Zero Realtime, zero base64 in Postgres, owner-only RLS.

-- 1. VOL. 05 BEAUTY: Inventory & Routines
CREATE TABLE IF NOT EXISTS public.beauty_items (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  catalog_code TEXT NOT NULL,
  brand TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  shade TEXT DEFAULT '',
  size TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Makeup',
  status TEXT NOT NULL DEFAULT 'in_use',
  image_url TEXT DEFAULT '',
  repurchase TEXT DEFAULT '',
  date_opened TEXT DEFAULT '',
  pao_months INTEGER,
  favorite BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_beauty_items_user_status ON public.beauty_items (user_id, status);
CREATE INDEX IF NOT EXISTS idx_beauty_items_category ON public.beauty_items (category);
CREATE INDEX IF NOT EXISTS idx_beauty_items_updated_at ON public.beauty_items (updated_at DESC);

CREATE TABLE IF NOT EXISTS public.beauty_routines (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  name TEXT NOT NULL,
  time_of_day TEXT NOT NULL DEFAULT 'Morning',
  description TEXT DEFAULT '',
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_beauty_routines_user_order ON public.beauty_routines (user_id, sort_order);

-- 2. VOL. 06 CINEMA: Movies & TV
CREATE TABLE IF NOT EXISTS public.media_entries (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  external_id TEXT DEFAULT '',
  media_type TEXT NOT NULL DEFAULT 'movie',
  title TEXT NOT NULL,
  creator TEXT DEFAULT '',
  release_year INTEGER,
  poster_url TEXT DEFAULT '',
  genres TEXT[] NOT NULL DEFAULT '{}'::text[],
  runtime_or_seasons TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'want',
  rating NUMERIC(2,1),
  date_watched TEXT DEFAULT '',
  progress TEXT DEFAULT '',
  recommended_by TEXT DEFAULT '',
  favorite BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_entries_user_status ON public.media_entries (user_id, status);
CREATE INDEX IF NOT EXISTS idx_media_entries_type ON public.media_entries (media_type);
CREATE INDEX IF NOT EXISTS idx_media_entries_updated_at ON public.media_entries (updated_at DESC);

-- 3. VOL. 07 BOOKS: Reading Archive
CREATE TABLE IF NOT EXISTS public.book_entries (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  external_id TEXT DEFAULT '',
  title TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT '',
  publish_year INTEGER,
  page_count INTEGER,
  cover_url TEXT DEFAULT '',
  format TEXT NOT NULL DEFAULT 'print',
  status TEXT NOT NULL DEFAULT 'want',
  rating NUMERIC(2,1),
  date_started TEXT DEFAULT '',
  date_finished TEXT DEFAULT '',
  favorite BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT DEFAULT '',
  quotes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_book_entries_user_status ON public.book_entries (user_id, status);
CREATE INDEX IF NOT EXISTS idx_book_entries_updated_at ON public.book_entries (updated_at DESC);

-- 4. ROW LEVEL SECURITY (Owner-only)
ALTER TABLE public.beauty_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beauty_routines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner full access beauty_items" ON public.beauty_items;
CREATE POLICY "Owner full access beauty_items" ON public.beauty_items
  FOR ALL USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
  WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

DROP POLICY IF EXISTS "Owner full access beauty_routines" ON public.beauty_routines;
CREATE POLICY "Owner full access beauty_routines" ON public.beauty_routines
  FOR ALL USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
  WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

DROP POLICY IF EXISTS "Owner full access media_entries" ON public.media_entries;
CREATE POLICY "Owner full access media_entries" ON public.media_entries
  FOR ALL USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
  WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

DROP POLICY IF EXISTS "Owner full access book_entries" ON public.book_entries;
CREATE POLICY "Owner full access book_entries" ON public.book_entries
  FOR ALL USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
  WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

-- 5. STORAGE BUCKETS & POLICIES
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('beauty-images', 'beauty-images', TRUE),
  ('media-covers', 'media-covers', TRUE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read beauty-images" ON storage.objects;
CREATE POLICY "Public read beauty-images" ON storage.objects
  FOR SELECT USING (bucket_id = 'beauty-images');

DROP POLICY IF EXISTS "Owner write beauty-images" ON storage.objects;
CREATE POLICY "Owner write beauty-images" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'beauty-images' AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

DROP POLICY IF EXISTS "Owner update beauty-images" ON storage.objects;
CREATE POLICY "Owner update beauty-images" ON storage.objects
  FOR UPDATE USING (bucket_id = 'beauty-images' AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

DROP POLICY IF EXISTS "Owner delete beauty-images" ON storage.objects;
CREATE POLICY "Owner delete beauty-images" ON storage.objects
  FOR DELETE USING (bucket_id = 'beauty-images' AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

DROP POLICY IF EXISTS "Public read media-covers" ON storage.objects;
CREATE POLICY "Public read media-covers" ON storage.objects
  FOR SELECT USING (bucket_id = 'media-covers');

DROP POLICY IF EXISTS "Owner write media-covers" ON storage.objects;
CREATE POLICY "Owner write media-covers" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'media-covers' AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

DROP POLICY IF EXISTS "Owner update media-covers" ON storage.objects;
CREATE POLICY "Owner update media-covers" ON storage.objects
  FOR UPDATE USING (bucket_id = 'media-covers' AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

DROP POLICY IF EXISTS "Owner delete media-covers" ON storage.objects;
CREATE POLICY "Owner delete media-covers" ON storage.objects
  FOR DELETE USING (bucket_id = 'media-covers' AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);
