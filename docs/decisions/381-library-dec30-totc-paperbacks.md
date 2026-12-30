# 381 — Library: Dec 30 TOTC paperbacks (five original US commentaries)

**Date:** 2026-12-30
**Module:** library
**Tracker session:** ad-hoc shelf add (`library-add-books`)

## Built

- Migration `20261230195939_library_dec30_totc_paperbacks.sql` (applied via Supabase MCP `apply_migration`). Two new people, five books in existing series `TOTC`, and three essays.
  - *Esther* — Joyce G. Baldwin (new person). TOTC 12. 1984, `9780877842620`. Coverage: Esther.
  - *Ezekiel* — John B. Taylor (new person). TOTC 20. 1981, `original_year` 1969, `9780877842729`. Coverage: Ezekiel.
  - *Haggai, Zechariah, Malachi* — Joyce G. Baldwin. TOTC 24. 1981, `original_year` 1972, `9780877842767`. Coverage: Haggai, Zechariah, Malachi.
  - *Nahum, Habakkuk, Zephaniah* — David W. Baker (existing person). TOTC 23b. 1988, `9780877842491`. Coverage: Nahum, Habakkuk, Zephaniah.
  - *Obadiah, Jonah, Micah* — T. Desmond Alexander, David W. Baker and Bruce K. Waltke (all existing people), in cover order. TOTC 23a. 1988, `9780877842750`. Coverage: Obadiah, Jonah, Micah.

## Decided

- Parker confirmed all five are the original US paperbacks: IVP (`publisher_id` bf68550c-…), Downers Grove, IL, matching the TOTC IVP siblings. He supplied volumes 20 (Ezekiel) and 24 (Haggai, Zechariah, Malachi).
- Volumes `23a` and `23b` keep the lowercase letters printed on the spines and in the Library of Congress records. `books.volume_number` is unconstrained text.
- All five: Commentary, monograph, english, reference, owned print, `needs_review = false`. No subtitles, like most TOTC siblings.
- *Obadiah, Jonah, Micah* essays follow WBC *Song of Songs and Lamentations*, each with its own author and Bible coverage: Obadiah by David W. Baker, Jonah by T. Desmond Alexander, Micah by Bruce K. Waltke. Attribution taken from the copyright page. Essay pages are null because no source verified them.
- New people use middle initials with a period (`G.`, `B.`).
- No set member rows: each commentary joins **Commentaries: {book}** by its coverage.

## Schema changes

- `20261230195939_library_dec30_totc_paperbacks.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- None

## Surprises (read these before the next session)

- None of the five books was in PPP before this batch. No soft-deleted matches.
- Other series in PPP mostly use uppercase letters for split volumes (e.g. WBC `23B`); these two TOTC volumes follow their printed lowercase `23a` and `23b`.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
- [x] DML-only — skipped `gen-types`
- [x] Commentary coverage verified
