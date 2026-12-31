# 386 — Library: Dec 30 Knight NIGTC Pastoral Epistles

**Date:** 2026-12-30
**Module:** library
**Tracker session:** ad-hoc shelf add (`library-add-books`)

## Built

- Migration `20261231041443_library_dec30_knight_nigtc_pastorals.sql` (applied via Supabase MCP `apply_migration`).

| Title | Author | Series / vol. | Publisher | Year | ISBN-13 |
|---|---|---|---|---|---|
| *The Pastoral Epistles: A Commentary on the Greek Text* | George W. Knight III | NIGTC (no vol.) | Eerdmans, Grand Rapids, MI | 1992 | `9780802823953` |

## Decided

- Parker asked on 2026-12-30: the Knight III NIGTC on the Pastorals "is missing (hardback) if you can add it to the library".
- One US Eerdmans hardcover exists for this ISBN (Eerdmans lists it as Hardcover, July 22, 1992; later printings keep the ISBN). The 2013 ebook has a different ISBN. No edition question was needed.
- Title *The Pastoral Epistles* with subtitle *A Commentary on the Greek Text*, following the NIGTC Beale *The Book of Revelation* row and the Library of Congress record. Publisher and location follow the other NIGTC rows (Eerdmans, Grand Rapids, MI; `publisher_id` linked). The catalog also lists Paternoster, Carlisle, which the sibling rows do not record.
- Owned print, English, Commentary, `reference`, monograph, `needs_review = false`, `volume_number` null.
- Coverage: 1 Timothy, 2 Timothy, Titus.
- New person George / W. / Knight, suffix `III`, following the `people.suffix` convention used for Tremper Longman III.

## Schema changes

- `20261231041443_library_dec30_knight_nigtc_pastorals.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- The NIGTC Ellingworth *Commentary on Hebrews* row carries ISBN `9780802823953`, which is Knight's ISBN. Ellingworth's US Eerdmans hardcover is `9780802824202` (Eerdmans product page; Open Library also lists the UK Paternoster `9780853645344`). Left unchanged pending Parker.

## Surprises (read these before the next session)

- Because the Ellingworth row already holds Knight's ISBN, the book insert is guarded on title + series only, not on ISBN. An ISBN guard would have silently skipped the insert.
- No duplicate or soft-deleted Knight row existed. The ICC *The Pastoral Epistles* (Marshall & Towner) is a different series and was not touched.
- `author_display` shows `George W. Knight` because the display trigger omits `people.suffix`, the same as Tremper Longman III. Citations use the suffix.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
- [x] DML-only — skipped `gen-types`
- [x] Commentary coverage verified
