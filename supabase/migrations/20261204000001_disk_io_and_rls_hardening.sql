-- Archival Suite: Disk IO Remediation, Secondary Indexes & Owner-UUID RLS Hardening
-- Owner UUID: dcd2012e-9bf4-4ca0-a423-276b1ed656b6

-- 1. Disable always-on Realtime publication polling on personal archive tables
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'field_guide_cities'
  ) THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE public.field_guide_cities;
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'spots'
  ) THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE public.spots;
  END IF;
END $$;

-- 2. Secondary indexes to eliminate full sequential scans
CREATE INDEX IF NOT EXISTS idx_spots_city_name ON public.spots (city, name);
CREATE INDEX IF NOT EXISTS idx_spots_updated_at ON public.spots (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_travel_trips_start_date ON public.travel_trips (start_date DESC);
CREATE INDEX IF NOT EXISTS idx_travel_trips_updated_at ON public.travel_trips (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_closet_items_category_catalog ON public.closet_items (category, catalog_number);
CREATE INDEX IF NOT EXISTS idx_closet_items_updated_at ON public.closet_items (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_closet_collections_updated_at ON public.closet_collections (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_closet_outfits_updated_at ON public.closet_outfits (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_mise_recipes_updated_at ON public.mise_recipes (updated_at DESC);

-- 3. Tighten RLS on field_guide_cities (drop dangling public ALL policy; keep public SELECT + owner writes)
DROP POLICY IF EXISTS "Allow public access to field_guide_cities" ON public.field_guide_cities;
DROP POLICY IF EXISTS "Authenticated write cities" ON public.field_guide_cities;
DROP POLICY IF EXISTS "Public read cities" ON public.field_guide_cities;

CREATE POLICY "Public read cities"
  ON public.field_guide_cities FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Owner write cities"
  ON public.field_guide_cities FOR ALL
  TO authenticated
  USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
  WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

-- 4. Tighten RLS on spots (keep public SELECT for friends' ?guide= links + owner writes)
DROP POLICY IF EXISTS "Authenticated write spots" ON public.spots;
DROP POLICY IF EXISTS "Public read spots" ON public.spots;

CREATE POLICY "Public read spots"
  ON public.spots FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Owner write spots"
  ON public.spots FOR ALL
  TO authenticated
  USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
  WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

-- 5. Storage RLS policies for field-guide-photos bucket
DROP POLICY IF EXISTS "Public read field-guide-photos" ON storage.objects;
DROP POLICY IF EXISTS "Owner write field-guide-photos" ON storage.objects;

CREATE POLICY "Public read field-guide-photos"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'field-guide-photos');

CREATE POLICY "Owner write field-guide-photos"
  ON storage.objects FOR ALL
  TO authenticated
  USING (
    bucket_id = 'field-guide-photos'
    AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid
  )
  WITH CHECK (
    bucket_id = 'field-guide-photos'
    AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid
  );
