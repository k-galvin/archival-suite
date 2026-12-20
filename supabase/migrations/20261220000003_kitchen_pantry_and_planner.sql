-- Archival Suite: VOL. 08 Kitchen (Fridge & Pantry, Meal Planner & Grocery List)
-- Owner UUID: dcd2012e-9bf4-4ca0-a423-276b1ed656b6
-- Guardrails: Zero Realtime, zero base64 in Postgres, strict owner-only RLS.

CREATE TABLE IF NOT EXISTS public.kitchen_pantry_items (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  name TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT 'fridge',       -- 'fridge' | 'cupboard' | 'freezer'
  shelf TEXT NOT NULL DEFAULT 'produce',         -- 'produce' | 'dairy' | 'condiments' | 'drinks' | 'grains' | 'baking' | 'jars' | 'snacks'
  sprite TEXT NOT NULL DEFAULT 'veggies',        -- key matching /kitchen/items/<sprite>.png
  quantity TEXT DEFAULT '',
  freshness TEXT NOT NULL DEFAULT 'fresh',       -- 'fresh' | 'use_soon' | 'low'
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kitchen_pantry_user_loc
  ON public.kitchen_pantry_items (user_id, location, shelf);

CREATE TABLE IF NOT EXISTS public.kitchen_meal_plan (
  id TEXT PRIMARY KEY,                           -- e.g. '<week_start>_<day_key>_<slot>' or uuid
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  week_start TEXT NOT NULL,                      -- ISO Monday date 'YYYY-MM-DD'
  day_key TEXT NOT NULL,                         -- 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'
  slot TEXT NOT NULL,                            -- 'breakfast' | 'lunch' | 'dinner' | 'snack'
  title TEXT NOT NULL DEFAULT '',
  recipe_id TEXT,                                -- optional soft ref to mise_recipes.id
  tag TEXT DEFAULT '',                           -- '' | 'leftovers' | 'cleanout' | 'dining_out' | 'prep'
  notes TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kitchen_meal_plan_user_week
  ON public.kitchen_meal_plan (user_id, week_start);

CREATE TABLE IF NOT EXISTS public.kitchen_grocery_items (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  name TEXT NOT NULL,
  quantity TEXT DEFAULT '',
  aisle TEXT NOT NULL DEFAULT 'produce',         -- 'produce' | 'dairy' | 'bakery' | 'pantry' | 'drinks' | 'other'
  checked BOOLEAN NOT NULL DEFAULT FALSE,
  source TEXT DEFAULT 'manual',                  -- 'manual' | 'meal_plan' | 'pantry_low'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kitchen_grocery_user_checked
  ON public.kitchen_grocery_items (user_id, checked);

-- Strict owner-only RLS for all 3 Kitchen tables
DO $$
DECLARE
  tbl TEXT;
  kitchen_tables TEXT[] := ARRAY[
    'kitchen_pantry_items',
    'kitchen_meal_plan',
    'kitchen_grocery_items'
  ];
BEGIN
  FOREACH tbl IN ARRAY kitchen_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', 'Owner only ' || tbl, tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (auth.uid() = ''dcd2012e-9bf4-4ca0-a423-276b1ed656b6''::uuid) WITH CHECK (auth.uid() = ''dcd2012e-9bf4-4ca0-a423-276b1ed656b6''::uuid);',
      'Owner only ' || tbl,
      tbl
    );
  END LOOP;
END $$;
