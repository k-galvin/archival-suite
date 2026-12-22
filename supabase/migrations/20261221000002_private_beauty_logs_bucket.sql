-- Strictly private storage bucket for personal Skin & Hair Log progress photos
-- Owner UUID: dcd2012e-9bf4-4ca0-a423-276b1ed656b6
-- Bucket is public = false; every SELECT/INSERT/UPDATE/DELETE requires owner authentication.

INSERT INTO storage.buckets (id, name, public)
VALUES ('beauty-private-logs', 'beauty-private-logs', false)
ON CONFLICT (id) DO UPDATE SET public = false;

DROP POLICY IF EXISTS "Owner only beauty-private-logs" ON storage.objects;
CREATE POLICY "Owner only beauty-private-logs"
  ON storage.objects
  FOR ALL
  TO authenticated
  USING (
    bucket_id = 'beauty-private-logs'
    AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid
  )
  WITH CHECK (
    bucket_id = 'beauty-private-logs'
    AND auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid
  );
