-- Archival Suite: VOL. 08 Kitchen Phase 2 (Palate Lab & Latte Art Studio)
-- Owner UUID: dcd2012e-9bf4-4ca0-a423-276b1ed656b6
-- Guardrails: Zero Realtime, zero base64 in Postgres, strict owner-only RLS.

CREATE TABLE IF NOT EXISTS public.kitchen_palate_items (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'favorite',         -- 'favorite' | 'obsession' | 'learning'
  status TEXT NOT NULL DEFAULT 'active',         -- obsession: active/past; learning: avoiding/curious/tried/growing/converted; favorite: staple/seasonal
  gateway_ideas TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  tasting_log JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kitchen_palate_user_kind
  ON public.kitchen_palate_items (user_id, kind);

CREATE TABLE IF NOT EXISTS public.kitchen_latte_pours (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  pattern TEXT NOT NULL DEFAULT 'heart',         -- 'microfoam' | 'monks_head' | 'heart' | 'tulip' | 'rosetta' | 'swan'
  milk_type TEXT DEFAULT 'Whole Milk',
  rating INTEGER NOT NULL DEFAULT 3,
  image_url TEXT,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kitchen_latte_user_created
  ON public.kitchen_latte_pours (user_id, created_at DESC);

-- Strict owner-only RLS
DO $$
DECLARE
  tbl TEXT;
  phase2_tables TEXT[] := ARRAY[
    'kitchen_palate_items',
    'kitchen_latte_pours'
  ];
BEGIN
  FOREACH tbl IN ARRAY phase2_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Owner only ' || tbl, tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (auth.uid() = ''dcd2012e-9bf4-4ca0-a423-276b1ed656b6''::uuid) WITH CHECK (auth.uid() = ''dcd2012e-9bf4-4ca0-a423-276b1ed656b6''::uuid);',
      'Owner only ' || tbl,
      tbl
    );
  END LOOP;
END $$;
