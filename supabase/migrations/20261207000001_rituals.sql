-- Archival Suite: VOL. 08 Rituals (Protocols, Movement, Joy Menu & Weekly Strip)
-- Owner UUID: dcd2012e-9bf4-4ca0-a423-276b1ed656b6
-- Guardrails: Zero Realtime, zero base64 in Postgres, strict owner-only RLS.

CREATE TABLE IF NOT EXISTS public.ritual_protocols (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  title TEXT NOT NULL,
  mantra TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Recovery',
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  essentials TEXT[] NOT NULL DEFAULT '{}'::text[],
  link_to_joy BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ritual_protocols_user_order
  ON public.ritual_protocols (user_id, sort_order);

CREATE TABLE IF NOT EXISTS public.ritual_movements (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  title TEXT NOT NULL,
  instructor TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Stretch',
  energy TEXT NOT NULL DEFAULT 'gentle',
  duration_mins INTEGER,
  video_url TEXT DEFAULT '',
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT DEFAULT '',
  favorite BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ritual_movements_user_order
  ON public.ritual_movements (user_id, sort_order);

CREATE TABLE IF NOT EXISTS public.ritual_joys (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  title TEXT NOT NULL,
  slot TEXT NOT NULL DEFAULT 'after_work',
  energy TEXT NOT NULL DEFAULT 'gentle',
  duration TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  favorite BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ritual_joys_user_slot
  ON public.ritual_joys (user_id, slot);

CREATE TABLE IF NOT EXISTS public.ritual_week_plan (
  day_key TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  before_work TEXT NOT NULL DEFAULT '',
  after_work TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Strict owner-only RLS for all 4 tables
DO $$
DECLARE
  tbl TEXT;
  ritual_tables TEXT[] := ARRAY[
    'ritual_protocols',
    'ritual_movements',
    'ritual_joys',
    'ritual_week_plan'
  ];
BEGIN
  FOREACH tbl IN ARRAY ritual_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Owner only ' || tbl, tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (auth.uid() = ''dcd2012e-9bf4-4ca0-a423-276b1ed656b6''::uuid) WITH CHECK (auth.uid() = ''dcd2012e-9bf4-4ca0-a423-276b1ed656b6''::uuid);',
      'Owner only ' || tbl,
      tbl
    );
  END LOOP;
END $$;
