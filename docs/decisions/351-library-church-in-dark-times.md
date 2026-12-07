# 351 — Library Church in Dark Times

**Date:** 2026-12-07
**Module:** library
**Tracker session:** ad-hoc shelf add (`library-add-books`)

## Built

- Migration `20261207171345_library_church_in_dark_times.sql` (hosted push). One paperback, existing author reused.
  - *The Church in Dark Times* — Mike Cosper (reused). Subtitle *Understanding and Resisting the Evil That Seduced the Evangelical Movement*. Brazos Press, Grand Rapids, MI, 2024, paperback ISBN `9781587435737`. Christian Living.

## Decided

- Owner answers 2026-12-07: 1a paperback ISBN `9781587435737` · 2b genre Christian Living, to match Cosper's *Land of My Sojourn*.
- No series. No coverage rows. No set-member rows. `needs_review` false.
- No new `publishers` row. Brazos Press was already in the registry and linked.

## Schema changes

- `20261207171345_library_church_in_dark_times.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- None

## Surprises (read these before the next session)

- None

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
- [x] DML-only — skipped `gen-types`
- [x] Verified: 1 book, author link to existing Mike Cosper, publisher linked, 0 coverage, 0 set members
