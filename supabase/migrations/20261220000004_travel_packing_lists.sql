-- Archival Suite: VOL. 04 Travel — Standalone Reusable Packing Lists
-- Owner UUID: dcd2012e-9bf4-4ca0-a423-276b1ed656b6
-- Guardrails: Zero Realtime, zero base64 in Postgres, strict owner-only RLS.

CREATE TABLE IF NOT EXISTS public.travel_packing_lists (
  id TEXT PRIMARY KEY,
  catalog_number TEXT NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  trip_type TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_travel_packing_lists_updated_at
  ON public.travel_packing_lists (updated_at DESC);

ALTER TABLE public.travel_packing_lists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner only travel_packing_lists" ON public.travel_packing_lists;

CREATE POLICY "Owner only travel_packing_lists"
  ON public.travel_packing_lists
  FOR ALL
  TO authenticated
  USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
  WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);
