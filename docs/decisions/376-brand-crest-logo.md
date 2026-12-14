# 376 — Brand: new crest as app logo and icons

**Date:** 2026-12-14
**Module:** app shell / PWA
**Tracker session:** ad-hoc (owner request)

## Built

- Replaced every icon and logo with Parker's new crest (`Final_Crest_121426`).
- **Master = vector.** The PDF is real vector paths (no embedded images, Illustrator export), so the SVG was made from it with `pdftocairo -svg` + svgo (186 KB → 57 KB). Page was already cropped tight to the shield with transparent corners.
- `static/favicon.svg` + `static/favicon.ico` (16/32/48), linked in `src/app.html`. The old Svelte-logo `src/lib/assets/favicon.svg` is now `src/lib/assets/crest.svg` (same crest, imported by the app).
- PNGs rendered from the PDF at high resolution: `icon-192.png` and `icon-512.png` (transparent, shield about 92% of height), `icon-maskable-512.png` (white, shield 60% of height to stay inside the maskable safe circle), `apple-touch-icon.png` (180 px, opaque white).
- Manifest "maskable" entry now points at `icon-maskable-512.png` (it used to reuse `icon-512.png`).
- In-app mark: sidebar header (full crest + "ppp"; collapsed sidebar shows crest instead of "p") and the login page.
- Deleted `scripts/gen-pwa-placeholder-icons.mjs` (placeholder zinc squares; would overwrite the real icons if rerun).

## Surprises

- iOS caches home-screen icons at install time: an already-installed home-screen app keeps the old icon until it is removed and re-added. Browsers may also cache the favicon for a while.
- At 16 px the crest reads as a blue/red/white shield; the lamb and church detail are lost, which is expected.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
