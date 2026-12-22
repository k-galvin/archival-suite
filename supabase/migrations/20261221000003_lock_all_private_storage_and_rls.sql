-- Archival Suite Security Hardening:
-- Lock ALL personal storage buckets to private (public = false) with strict owner-only RLS.
-- ONLY `field-guide-photos` remains public-read so shared Field Guide links work for friends.
-- Owner UUID: dcd2012e-9bf4-4ca0-a423-276b1ed656b6

-- 1. Set all personal storage buckets to private
UPDATE storage.buckets
SET public = false
WHERE id IN (
  'closet-images',
  'item-photos',
  'mise-images',
  'beauty-images',
  'media-covers',
  'beauty-private-logs'
);

-- Keep field-guide-photos public for shared Field Guide links
UPDATE storage.buckets
SET public = true
WHERE id = 'field-guide-photos';

-- 2. Drop any legacy permissive / public read policies on private buckets
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', pol.policyname);
  END LOOP;
END $$;

-- 3. Strict owner-only ALL policy for all personal/private buckets
CREATE POLICY "Owner only private storage buckets"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    bucket_id IN (
      'closet-images',
      'item-photos',
      'mise-images',
      'beauty-images',
      'media-covers',
      'beauty-private-logs'
    )
    AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid
  )
  WITH CHECK (
    bucket_id IN (
      'closet-images',
      'item-photos',
      'mise-images',
      'beauty-images',
      'media-covers',
      'beauty-private-logs'
    )
    AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid
  );

-- 4. Field Guide photos: public SELECT (for shared guides), strict owner-only writes
CREATE POLICY "Public read field-guide-photos"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'field-guide-photos');

CREATE POLICY "Owner write field-guide-photos"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'field-guide-photos'
    AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid
  );

CREATE POLICY "Owner update field-guide-photos"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'field-guide-photos'
    AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid
  )
  WITH CHECK (
    bucket_id = 'field-guide-photos'
    AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid
  );

CREATE POLICY "Owner delete field-guide-photos"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'field-guide-photos'
    AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid
  );
