# Archival Design System Rules

All apps in the Archival Suite (`archival-suite`, `closet-app`, `beauty-app`, `field-guide`, `travel-app`, `books-app`, `cinema-app`, `recipe-app`) must follow this canonical design system:

## Color Tokens
- `--accent-blue: #0047ab` (Cobalt primary accent, catalog tags, active underlines, primary buttons)
- `--text-black: #1a1a1a`
- `--primary-black: #000000`
- `--white: #ffffff` (Primary canvas background)
- `--surface-gray: #fafafa` (Subtle card/panel surface)
- `--border-light: rgba(0, 0, 0, 0.08)`
- `--border-subtle: rgba(0, 0, 0, 0.06)`
- `--text-medium-gray: #666666`
- `--text-light-gray: #888888`
- `--success-green: #10b981`
- `--error-red: #ef4444`

## Typography
- **Sans (UI & Headings):** `"Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, sans-serif`
- **Editorial (Italic accents, designers, subtitles):** `"Instrument Serif", "heldane", Georgia, serif` (`font-style: italic`)
- **Mono (Catalog numbers, overlines, metadata):** `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace`
- **Overlines (`.archival-overline`):** `9px`, `JetBrains Mono`, uppercase, `letter-spacing: 0.25em`, `opacity: 0.45` (`opacity: 1` when `.text-accent`).

## Layout Contract
- Desktop magazine spine: `48px` fixed left column with vertical `ARCHIVAL` brand mark and cobalt status dot.
- Top navigation bar: `64px` height + `env(safe-area-inset-top, 0px)`, translucent white with `backdrop-filter: blur(12px)` and `1px solid var(--border-light)` bottom border.
- **Standalone vs. Embedded Mode:** Every sub-app's root `<App embedded?: boolean />` component renders its own `<Spine />` and `<AuthGate />` when standalone, and omits them when `embedded={true}` inside `archival-suite`.

## Curation & Media Artwork (`books-app` & `cinema-app`)
- **Curated Favorites Only:** Both **VOL. 05 — Books** and **VOL. 06 — Cinema** are curated personal archives containing only books, films, and shows the owner genuinely loved (not exhaustive reading/watch logs).
- **Cinema Poster Standard:** Prefer official **Criterion Collection** covers whenever a film is in the Criterion Collection; use `aspect-ratio: 4 / 5` with `object-fit: contain` on `--cin-surface` so `4:5` Criterion covers and `2:3` theatrical posters render without horizontal clipping.
