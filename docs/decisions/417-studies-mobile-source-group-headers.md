# 417 — Studies: long source group titles wrap on mobile

**Date:** 2026-12-31
**Module:** studies
**Tracker session:** ad-hoc fix from Parker's iPhone report

## Built

- Long research group titles in the Sources card ran underneath the ⋯ menu button and hid the source count. `SectionHeader` (shared by `PaperGroupHeader`) rendered non-card titles with `shrink-0`.
- All `SectionHeader` titles now shrink with the available space and wrap to at most two lines, with an ellipsis beyond that. Long unbroken words also break. The count and the right-hand controls remain `shrink-0`. Short titles and toggling behave as before.
- Commentary shelf headers and grouped quote headers already constrained their titles and kept counts visible.

## Schema changes

- None

## New components / patterns added

- None

## Verification

- Browser rendering of the header markup with the app's Tailwind styles at 320, 375, 430, and 1280 px: titles, counts, and menu buttons did not overlap.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
