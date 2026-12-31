# 388 — Library: correct Ellingworth NIGTC Hebrews ISBN

**Date:** 2026-12-30
**Module:** library
**Tracker session:** ad-hoc library correction

## Built

- Migration `20261231045331_library_dec30_ellingworth_isbn_fix.sql` (applied via Supabase MCP `apply_migration`).
- Paul Ellingworth, *Commentary on Hebrews* (NIGTC, Eerdmans 1993), `books.id = 'd1b907fb-1c27-41f9-80be-f2ed98345ee5'`: ISBN changed from `9780802823953` to `9780802824202`.

## Decided

- Corrects the data error surfaced in [386](386-library-dec30-knight-nigtc-pastorals.md). `9780802823953` belongs to George W. Knight III, *The Pastoral Epistles* (NIGTC), which keeps that ISBN unchanged.
- Open Library lists `9780802824202` (ISBN-10 080282420X) as Ellingworth's Eerdmans 1993 edition, agreeing with the Eerdmans product page cited in 386. The ISBN-13 checksum passes.
- The update is guarded by the row id and the old ISBN, so a rerun changes nothing.

## Schema changes

- `20261231045331_library_dec30_ellingworth_isbn_fix.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- None

## Surprises (read these before the next session)

- None. Both rows were verified after applying; no other fields changed apart from the automatic `updated_at`.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
