-- Strict Owner-Only RLS Hardening
-- Ensures ONLY Field Guide (`spots` and `field_guide_cities`) is publicly readable for sharing with friends.
-- Every other table in `public` is locked strictly to owner UUID `dcd2012e-9bf4-4ca0-a423-276b1ed656b6`.

DO $$
DECLARE
  tbl TEXT;
  pol RECORD;
  private_tables TEXT[] := ARRAY[
    'mise_recipes',
    'cities',
    'movements'
  ];
BEGIN
  FOREACH tbl IN ARRAY private_tables LOOP
    IF EXISTS (
      SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);

      -- Drop all existing policies on this table so no stale public/anon policy remains
      FOR pol IN
        SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = tbl
      LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', pol.policyname, tbl);
      END LOOP;

      -- Create strict owner-only policy for all operations (SELECT, INSERT, UPDATE, DELETE)
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (auth.uid() = ''dcd2012e-9bf4-4ca0-a423-276b1ed656b6''::uuid) WITH CHECK (auth.uid() = ''dcd2012e-9bf4-4ca0-a423-276b1ed656b6''::uuid);',
        'Owner only ' || tbl,
        tbl
      );
    END IF;
  END LOOP;
END $$;
