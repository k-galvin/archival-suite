-- Archival Suite: Home Weekly Desk Pad (Mon-Sun stationery sheet)
-- Owner UUID: dcd2012e-9bf4-4ca0-a423-276b1ed656b6
-- Guardrails: Zero Realtime, zero base64 in Postgres, strict owner-only RLS.

CREATE TABLE IF NOT EXISTS public.weekly_sheets (
  week_start DATE PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  days JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_weekly_sheets_user_week
  ON public.weekly_sheets (user_id, week_start DESC);

ALTER TABLE public.weekly_sheets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner only weekly_sheets" ON public.weekly_sheets;
CREATE POLICY "Owner only weekly_sheets"
  ON public.weekly_sheets
  FOR ALL
  TO authenticated
  USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
  WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);
