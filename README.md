# Archival Suite

Unified master application and canonical Supabase infrastructure for the Archival personal ecosystem:

- **VOL. 01 — Wardrobe** (`k-galvin/closet-app`): Garment vault, outfit studio, and packing capsules
- **VOL. 02 — Beauty** (`k-galvin/beauty-app`): Personal beauty shelf, routines, and shade/product archive
- **VOL. 03 — Field Guide** (`k-galvin/field-guide`): Personal city index, Leaflet map, and shareable `?guide=` links
- **VOL. 04 — Travel** (`k-galvin/travel-app`): Trip itineraries, logistics, packing lists, and neighborhood maps
- **VOL. 05 — Books** (`k-galvin/books-app`): Curated personal library of standout books you genuinely loved (not an exhaustive reading log)
- **VOL. 06 — Cinema** (`k-galvin/cinema-app`): Curated personal archive of standout films & series you genuinely loved (not an exhaustive watch log; prefers Criterion Collection covers when available with full `4:5` framing)
- **VOL. 07 — Records** (`apps/records`): Curated favorite albums, On Rotation & To Listen shelves, vinyl wishlist, and Spotify handoff
- **VOL. 08 — Recipes** (`k-galvin/recipe-app`): Personal recipe archive, cook mode, and culinary notes
- **VOL. 09 — Rituals** (`apps/rituals`): State-based care protocols, Camilla Manor stretch & mobility library, Leisure ideas, and Mon–Sun weekly desk pad

## Architecture

Each app (`closet-app`, `beauty-app`, `field-guide`, `travel-app`, `books-app`, `cinema-app`, `recipe-app`) is a standalone **React 19 + Vite 6 + TypeScript + Sass** repository that can be developed and deployed independently **or** mounted natively inside `archival-suite` with a single Supabase Auth session and unified PWA shell.

- `packages/ui` (`@archival/ui`): Canonical Archival CSS tokens, typography, `<SuiteSpine />`, and `<SuiteSwitcher />`.
- `packages/supabase` (`@archival/supabase`): Singleton Supabase client (`oaqzbymmhusbhvscfcrp`) and client-side image compression + Storage upload helper.
- `supabase/`: Canonical database migrations, RLS policies, secondary indexes, and Edge Functions.
- `archival-suite.code-workspace`: Multi-root Antigravity / VS Code workspace opening all Archival repos together.

## Local Development

```bash
npm install
npm run dev
```

`vite.config.ts` resolves sub-apps from `apps/<name>/src` (Git submodules for Vercel/CI) and falls back to sibling directories (`../travel-app/src`, `../closet-app/src`, `../field-guide/src`, `../recipe-app/src`) for seamless local multi-repo development with HMR.
