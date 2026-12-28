# 380 — Library: Dec 28 shelf batch (Swanson NTGM 7, EDNT 1–3, Chadwick, Ince, Card Games)

**Date:** 2026-12-28
**Module:** library
**Tracker session:** ad-hoc shelf add (`library-add-books`)

## Built

- Migration `20261228202630_library_dec28_shelf_batch.sql` (applied via Supabase MCP `apply_migration`). Two new series, six new people, seven books.
  - *1 Corinthians* — Reuben J. Swanson (editor, new person). New series *New Testament Greek Manuscripts* (`NTGM`), vol. 7. William Carey International University Press, Pasadena, CA, 2003, `9780865850729`. Greek Language Tools, monograph, reference. On **NT language tools** by the genre rule (no member row).
  - *Exegetical Dictionary of the New Testament* Vols. 1–3 — Horst Balz and Gerhard Schneider (editors, both new people). New series `EDNT`, `include_in_citation = false`, `total_volumes = 3`. Eerdmans (`publisher_id` 3dcc4901-…), Grand Rapids, MI; 1990 / 1991 / 1993; hardcover `9780802824097`, `9780802824103`, `9780802824110`. Biblical Reference, reference work, reference.
  - *Augustine of Hippo* / subtitle *A Life* — Henry Chadwick (new person). Oxford University Press (`publisher_id` 2d99214c-…), Oxford, 2010 paperback, `original_year` 2009, `9780199588060`. Biography, unread.
  - *Hope Ain't a Hustle* / subtitle *Persevering by Faith in a Wearying World—Wisdom from the Book of Hebrews* — Irwyn L. Ince Jr. (existing person `f0126718-…`). IVP (`publisher_id` bf68550c-…), Downers Grove, IL, 2024, `9781514005743`. Applied Theology, unread.
  - *Best of Classic Card Games* / subtitle *A Rule and Play Reference for Your Favorite Games* — Ash Ryan and C. S. Kaiser (both new people). Callisto, Emeryville, CA, 2022, `9781638786528`. Hobbies, unread.

## Decided

- Owner choices `1a, 2b, 3a, 4a, 5b, 6b, 7a, 8a`: Swanson is the William Carey International University Press 2003 edition (1A); Swanson goes in a new `NTGM` series, vol. 7 (2B); new `EDNT` series (3A); EDNT hardcovers (4A); Chadwick paperback 2010 (5B); Ince genre Applied Theology, like his *The Beautiful Community* (6B); Chadwick genre Biography (7A); card games genre Hobbies (8A).
- `NTGM` follows commentary-series practice: the row title is the volume title *1 Corinthians*, `include_in_citation = true`, `total_volumes` null, so a citation reads "1 Corinthians … NTGM 7" and the series name is not repeated. Putting the series name in the title would either duplicate it or, with the series hidden, drop the volume number.
- `EDNT` matches TDNT and NIDNTTE: title is the work title, `volume_number` `'1'`/`'2'`/`'3'`, `total_volumes = 3`, series not cited.
- Chadwick `original_year` 2009, the hardcover year, matching other paperback rows that record the first publication (e.g. Pennington 2018 pb, orig. 2017).
- Middle initial stored with a period (`J.`), the convention on 963 of 963 single-initial middle names. `C. S.` stored as `first_name`, like `C. S.` Mann.
- Contributor `sort_order` starts at 0, as in recent shelf batches.
- William Carey International University Press and Callisto have no `publishers` registry row, so `publisher_id` is null for those two books. No registry rows were created.
- No set member rows. No commentaries, so no coverage.
- The EDNT insert guards on title + series + `volume_number` (all volumes share one title) and also skips any live row with the same ISBN, so Vols. 2 and 3 are not skipped.

## Schema changes

- `20261228202630_library_dec28_shelf_batch.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- None

## Surprises (read these before the next session)

- None of the 7 books, and neither new series, was in PPP before this batch. No soft-deleted matches.
- Irwyn L. Ince Jr. is stored with `last_name = 'Ince Jr.'` (suffix column empty); reused as is.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
- [x] DML-only — skipped `gen-types`
- [x] No commentaries in batch (no coverage needed)
