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

## Update 2 (same day): launch screen still black on a real iPhone

Owner re-added the app after the first two versions and still saw ~0.67 s of black, then the crest for ~0.1 s, then the app. So iOS was **not** using the startup images (the black is iOS's own launch surface).

- **What we verified:** the 11 links were in the server-rendered head of every page, exact media queries (device-width/height in CSS px, `-webkit-device-pixel-ratio`, `orientation: portrait`), exact pixel sizes, `image/png`, HTTP 200, no redirect or auth, `apple-mobile-web-app-capable` present (iOS ignores startup images without it). Server time is not the issue (login page TTFB ~0.2 s, `iad1` function next to Supabase `us-east-2`).
- **Cause (best evidence, not provable from the box):** iOS never builds a splash from the manifest (`background_color` is ignored), so the only way to avoid black is a startup image that matches the phone exactly. No match, or an image iOS rejects, gives black. Two real gaps: (1) the list lacked iPhone Air (420x912), 320x693 Display Zoom, SE 1 (320x568) and the iPhone Duo; (2) the images were 8-bit palette PNGs, and iOS 17 has a known ImageIO bug with indexed-colour PNG decoding (Apple FB13322459), so a palette image may decode wrong or be dropped. Phone model and Display Zoom setting were not known when this was written.
- **Changes:** all launch images are now plain 24-bit RGB PNGs (370-420 KB for current iPhones; each phone fetches one, only when the app is added). Added 420x912, 960x2079 (320x693 Display Zoom at 3x), 640x1136 and the two iPhone Duo sizes, 16 images in total. `apple-mobile-web-app-capable` and the other Apple meta tags now come **before** the startup-image links. The 375x812 Display Zoom case (Plus / Pro Max / Air) is covered by the existing 1125x2436 image.
- **Faster crest in the page:** the crest is now an inline SVG (precision-0 svgo copy, 30 KB / 13 KB gzipped) in `app.html`, so it paints with the first HTML instead of waiting for a `/favicon.svg` request. The retry card now keeps the crest in place and puts its message at the bottom.
- **Known remaining delay:** the first paint still waits for the two render-blocking stylesheets (about 20 KB gzipped) that SvelteKit puts in the head. Inlining them (`inlineStyleThreshold`) or loading them non-blocking is a possible follow-up; not done here.
- **Re-add needed:** yes, once more (iOS reads the startup image only when the app is added to the Home Screen).

## Schema changes

- None.

## Surprises

- iOS reads `apple-touch-startup-image` when the app is added to the home screen. The home-screen app must be removed and re-added once to pick up the launch images. Unmatched devices (iPads, new sizes) still get the black iOS default.
- Phones in Display Zoom mode report different sizes and also miss the launch image.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
