# 416 — Library: Heppe, Die Dogmatik der evangelisch-reformierten Kirche

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc shelf add (`library-add-books`)

## Built

- Migration `20261231233913_library_heppe_dogmatik.sql` (applied via Supabase MCP `apply_migration`). One book, added from a photo of its title page.

| Title | Author(s) | Series / vol. | Publisher | Year | ISBN-13 |
|---|---|---|---|---|---|
| *Die Dogmatik der evangelisch-reformierten Kirche* | Heinrich Heppe; edited by Ernst Bizer | — | Buchhandlung des Erziehungsvereins, Neukirchen | 1935 (orig. 1861) | — |

## Decided

- Neal asked to add the book in hand; the title-page facts were clear, so it was added without a separate confirmation round.
- Heinrich Heppe is `author` (sort 0) and Ernst Bizer is `editor` (sort 1), as on other monographs with a later editor. Both people records are new.
- `original_year = 1861`, following other later editions of earlier works. `edition` is left null because the title page says the edition was newly revised but gives no edition number.
- Location is **Neukirchen**; the title page prints "Neukirchen, Kreis Moers". Other German books record the city only.
- The publisher is plain text with no `publisher_id`, because it is not in the publishers registry.
- German, Systematic Theology, monograph, unread, owned, `needs_review = false`. No Bible coverage.
- No manual study set. The Systematic Theology set has empty rules, so Neal can add it manually if he wants.

## Schema changes

- `20261231233913_library_heppe_dogmatik.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- None

## Surprises (read these before the next session)

- No duplicate existed, including among soft-deleted rows. Neither the German edition nor the English translation *Reformed Dogmatics* (G. T. Thomson) was in the library.
- ISBN is null because this is a 1935 print.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
- [x] DML-only — skipped `gen-types`
- [x] No commentary coverage needed
