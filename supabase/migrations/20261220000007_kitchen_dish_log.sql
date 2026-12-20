-- Archival Suite: VOL. 08 Kitchen Phase 3A (Field Guide Restaurant Dish Log)
-- Owner UUID: dcd2012e-9bf4-4ca0-a423-276b1ed656b6
-- Guardrails: Zero Realtime, zero base64 in Postgres, strict owner-only RLS.

CREATE TABLE IF NOT EXISTS public.kitchen_restaurant_dishes (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL DEFAULT 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid,
  spot_id TEXT,                                  -- optional soft ref to Field Guide spots.id
  spot_name TEXT NOT NULL,
  city TEXT DEFAULT '',
  neighborhood TEXT DEFAULT '',
  dish_name TEXT NOT NULL,
  course TEXT NOT NULL DEFAULT 'main',           -- 'main' | 'pastry' | 'coffee_tea' | 'starter' | 'dessert' | 'drink'
  must_reorder BOOLEAN NOT NULL DEFAULT TRUE,
  rating INTEGER NOT NULL DEFAULT 5,
  image_url TEXT,
  notes TEXT DEFAULT '',
  recipe_id TEXT,                                -- optional soft ref to mise_recipes.id
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kitchen_dishes_user_spot
  ON public.kitchen_restaurant_dishes (user_id, spot_name, created_at DESC);

ALTER TABLE public.kitchen_restaurant_dishes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Owner only kitchen_restaurant_dishes" ON public.kitchen_restaurant_dishes;
CREATE POLICY "Owner only kitchen_restaurant_dishes"
  ON public.kitchen_restaurant_dishes
  FOR ALL
  TO authenticated
  USING (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid)
  WITH CHECK (auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid);
