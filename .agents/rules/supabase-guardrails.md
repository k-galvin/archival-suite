# Supabase Guardrails (Archival Project: oaqzbymmhusbhvscfcrp)

1. **NEVER store Base64 / `data:` URLs in Postgres.** Always resize/compress images client-side (max 1400px, JPEG/WebP quality ~0.82) and upload to the app's Supabase Storage bucket (`closet-images`, `field-guide-photos`, `mise-images`, `item-photos`), storing only the public CDN URL in Postgres.
2. **NO always-on Realtime subscriptions (`postgres_changes`).** Personal single-user apps should sync on load, window focus, or explicit user action using incremental `updated_at` queries rather than polling WAL via Realtime.
3. **Always filter & select minimally.** Avoid unbounded `select('*')` with large columns or blind timeout retry loops. Filter by active city/trip where applicable.
4. **Canonical migrations live ONLY in `archival-suite/supabase/migrations/`.** Do not scatter ad-hoc SQL setup strings or `supabase/.temp` folders in individual app repos.
5. **Owner-UUID RLS:** Lock all write policies (`INSERT`, `UPDATE`, `DELETE`) on tables and storage buckets to `auth.uid() = 'dcd2012e-9bf4-4ca0-a423-276b1ed656b6'::uuid`. Public `SELECT` is permitted only on `spots`, `field_guide_cities`, and `mise_recipes` where sharing is explicitly intended.
