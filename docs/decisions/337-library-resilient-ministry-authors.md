# 337 — Resilient Ministry authors split

**Date:** 2026-12-02
**Module:** library
**Tracker session:** ad-hoc data fix (follow-up to 336)

## Built

- Migration `20261202203336_library_fix_resilient_ministry_authors.sql` (hosted push). DML only.
  - Garbled person `Bob | Tasha Chapmam | Burns` keeps its id and is now **Bob Burns** (alias "Robert W. Burns").
  - New person **Tasha D. Chapman**.
  - **Donald Guthrie** is now **Donald C. Guthrie**.
  - **Robert W. Burns** (created in 336 for his *All for Jesus* essay) was merged into Bob Burns: the essay link was moved, then `merged_into_id` + `deleted_at` were set, the same way `library_merge_people` does it.
  - *Resilient Ministry* and *The Politics of Ministry* (IVP 2019) both now list Bob Burns (0), Tasha D. Chapman (1), Donald C. Guthrie (2), all authors.

## Decided

- Owner approved splitting the row and fixing every author on *Resilient Ministry*. The same garbled row was on *The Politics of Ministry*, which has the same three authors, so it was fixed too.
- Bylines checked against Open Library: both books read "Bob Burns, Tasha D. Chapman, Donald C. Guthrie".
- Bob, not Robert, because that is the name on both title pages. Robert W. Burns is kept as an alias.
- The merge was done in SQL because `library_merge_people()` requires an owner session (`auth.uid()`), which a migration doesn't have. No hard deletes.
- `author_display` refreshed through the people and book_authors list-denorm triggers.

## Schema changes

- `20261202203336_library_fix_resilient_ministry_authors.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- *Resilient Ministry* stores year 2012 and ISBN `9780830864614` (the ebook). The paperback is 2013, `9780830841035`. Left as is.

## Surprises (read these before the next session)

- The garbled row had been on two books, not one.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
- [x] Verified: both books show "Bob Burns, Tasha D. Chapman, Donald C. Guthrie"; Robert W. Burns merged; essay now credits Bob Burns
