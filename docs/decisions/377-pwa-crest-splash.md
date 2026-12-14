# 377 — PWA: crest splash while the app loads

**Date:** 2026-12-14
**Module:** app shell / PWA
**Tracker session:** ad-hoc (owner request)

## Built

- **Cause of the black screen:** iOS paints its own launch screen (black) from the moment the home-screen icon is tapped until the first byte of HTML arrives. The app had no `apple-touch-startup-image`, and the manifest `background_color` is ignored by iOS. The in-page boot shell from [072](072-pwa-cold-start-resilience.md) only exists once the HTML has loaded, and it showed text, not the crest. The app itself is light-only (no dark-mode toggle), so it is not a dark theme issue; `apple-mobile-web-app-status-bar-style` (`default`) and `theme-color` (`#ffffff`) were already fine.
- **iOS launch images:** `static/splash/launch-<w>x<h>.png` for 11 portrait iPhone sizes (750x1334 up to 1320x2868), white background with the crest centered at 65% of the screen width, height capped at 55% of the screen height (enlarged same day at the owner's request; first version was 36% / max 180 px), palette PNGs (about 70–145 KB each, one is fetched per device). Linked from `src/app.html` with `apple-touch-startup-image` and matching device-width / height / pixel-ratio media queries.
- **In-page splash:** the existing `#ppp-boot-shell` now shows the crest (`/favicon.svg`, same size and position as the launch image, so the hand-off from iOS launch image to page is seamless) instead of "Loading ppp…". `html` also has a white background so nothing flashes dark.
- **Hide:** root `+layout.svelte` `onMount` adds `ppp-boot-done` (0.2 s fade) and removes the node after 250 ms. It only exists in the initial document, so in-app navigation never shows it.
- **Fallback:** a CSS-only animation fades the shell out at 20 s if the inline watchdog (15 s, "Tap to retry") never ran. The retry card also shows the crest.
- Manifest `background_color` / `theme_color` stay `#ffffff` (already matches; Android builds its splash from the 512 icon on that color).

## Update (same day)

- Owner asked for a much larger crest. Launch images and the HTML shell (including the retry card) now use `width: min(65vw, calc(55vh * 0.8493))` (0.8493 = crest width/height), so the hand-off stays seamless.

## Schema changes

- None.

## Surprises

- iOS reads `apple-touch-startup-image` when the app is added to the home screen. The home-screen app must be removed and re-added once to pick up the launch images. Unmatched devices (iPads, new sizes) still get the black iOS default.
- Phones in Display Zoom mode report different sizes and also miss the launch image.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
