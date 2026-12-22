-- Archival Suite: 2027 Intentions Features
-- 1. weekly_rhythm_stamps (Weekly Planner quick-stamp anchors)
-- 2. kitchen_core_staples (Kitchen Larder Feel-Good Staples blueprint)
-- 3. beauty_logs (Beauty Skin & Hair Log + Derm Prep Card)
-- 4. ritual_practices (Wellness Practices & Skills progression)
-- Owner UUID: dcd2012e-9bf4-4ca0-a423-276b1ed656b6
-- Guardrails: Zero Realtime, zero base64 in Postgres, strict owner-only RLS.

-- 1. Weekly Planner Rhythm Stamps
CREATE TABLE IF NOT EXISTS public.weekly_rhythm_stamps (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  label TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'movement',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.weekly_rhythm_stamps ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Owner only weekly_rhythm_stamps" ON public.weekly_rhythm_stamps;
CREATE POLICY "Owner only weekly_rhythm_stamps"
  ON public.weekly_rhythm_stamps
  FOR ALL
  TO authenticated
  USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
  WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

-- 2. Kitchen Feel-Good Core Staples
CREATE TABLE IF NOT EXISTS public.kitchen_core_staples (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  name TEXT NOT NULL,
  default_quantity TEXT NOT NULL DEFAULT '',
  match_keywords TEXT[] NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.kitchen_core_staples ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Owner only kitchen_core_staples" ON public.kitchen_core_staples;
CREATE POLICY "Owner only kitchen_core_staples"
  ON public.kitchen_core_staples
  FOR ALL
  TO authenticated
  USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
  WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

-- 3. Beauty Skin & Hair Log + Derm Prep
CREATE TABLE IF NOT EXISTS public.beauty_logs (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  kind TEXT NOT NULL DEFAULT 'skin', -- 'skin' | 'hair' | 'derm_note'
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  title TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  tags TEXT[] NOT NULL DEFAULT '{}',
  sleep_hours NUMERIC(3, 1),
  photo_url TEXT NOT NULL DEFAULT '',
  pinned BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_beauty_logs_user_date
  ON public.beauty_logs (user_id, entry_date DESC);

ALTER TABLE public.beauty_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Owner only beauty_logs" ON public.beauty_logs;
CREATE POLICY "Owner only beauty_logs"
  ON public.beauty_logs
  FOR ALL
  TO authenticated
  USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
  WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);

-- 4. Wellness Practices & Skills
CREATE TABLE IF NOT EXISTS public.ritual_practices (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  title TEXT NOT NULL,
  domain TEXT NOT NULL DEFAULT 'movement', -- 'movement' | 'skill'
  current_stage TEXT NOT NULL DEFAULT '',
  next_step TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ritual_practices_user_order
  ON public.ritual_practices (user_id, sort_order ASC);

ALTER TABLE public.ritual_practices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Owner only ritual_practices" ON public.ritual_practices;
CREATE POLICY "Owner only ritual_practices"
  ON public.ritual_practices
  FOR ALL
  TO authenticated
  USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
  WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);
