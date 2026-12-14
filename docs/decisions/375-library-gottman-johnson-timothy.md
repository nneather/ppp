# 375 — Library: Gottman *Seven Principles* + Johnson AB 1–2 Timothy

**Date:** 2026-12-14
**Module:** library
**Tracker session:** ad-hoc shelf add (`library-add-books`)

## Built

- Migration `20261214193012_library_gottman_johnson_timothy.sql` (applied via Supabase MCP `apply_migration`). Two books.
  - *The Seven Principles for Making Marriage Work* — John M. Gottman and Nan Silver (both new people). Standalone. Harmony Books, New York, 2015 revised edition (`original_year` 1999), `9780553447712`. Self-Help, unread.
  - *The First and Second Letters to Timothy* — Luke Timothy Johnson (existing person). Existing **AB** vol `35A`. Doubleday, New York, 2001, `9780385484220`. Commentary, reference. Coverage: 1 Timothy, 2 Timothy.

## Decided

- Owner picked the recommended option on every fork: Gottman **2015 revised** Harmony edition; genre **Self-Help** (secular practical guide, alongside *7 Habits* / *How to Know a Person*) rather than Christian Living or Pastoral Ministry; Johnson **Doubleday original**, not the Yale reprint (`9780300139884`).
- Johnson attaches to **AB** (commentaries), not ABD (dictionary). Title follows sibling vol 35 *The Letter to Titus*. Location `New York` per the 2001 imprint (matches AB 12A, 2004); older siblings say Garden City, NY.
- Gottman stored as `John` / `M.` / `Gottman` (older title pages; 2015 cover says "John Gottman, PhD").
- Sets: Johnson is on **Commentaries: 1 Timothy** and **Commentaries: 2 Timothy** by coverage — no member rows. Gottman matches no set rule — no member row.
- `needs_review` false. `publisher_id` null on both (Doubleday-era AB convention; no Harmony row in `publishers`).

## Schema changes

- `20261214193012_library_gottman_johnson_timothy.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- None

## Surprises (read these before the next session)

- No duplicates in prod, including soft-deleted rows. Only Silver in prod was Nate Silver, so Nan Silver is new.
- Johnson's `author_display` renders as "Luke T. Johnson" (trigger abbreviates the middle name), same as his Sacra Pagina *Luke*.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
- [x] DML-only — skipped `gen-types`
- [x] Commentary coverage verified (1 Timothy, 2 Timothy on AB 35A)
