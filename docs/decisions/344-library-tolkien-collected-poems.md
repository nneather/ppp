# 344 — Library Tolkien Collected Poems

**Date:** 2026-12-03
**Module:** library
**Tracker session:** ad-hoc shelf add (`library-add-books`)

## Built

- Migration `20261203212849_library_tolkien_collected_poems.sql` (hosted push). Three volume rows, two new people.
  - *The Collected Poems of J. R. R. Tolkien* — J. R. R. Tolkien (reused); eds. Christina Scull and Wayne G. Hammond (new). US William Morrow boxed hardback, New York, NY, 2024.
    - Vol 1, subtitle *1910–1919*, boxed-set ISBN `9780063422711`
    - Vol 2, subtitle *1919–1931*, no ISBN
    - Vol 3, subtitle *1931–1967*, no ISBN
  - Genre Poetry. `total_volumes` 3. No series.

## Decided

- Owner answers 2026-12-03: 1a US William Morrow edition · 2a three volume rows like Bavinck, boxed-set ISBN on volume 1 only.
- No self-named citation series (same shape as Alter's three-volume *Hebrew Bible*). Volume numbers are arabic 1–3, not Roman.
- Tolkien is reused exactly (`J. R. R.` as `first_name`, no middle name). Scull and Hammond are editors (sort 1 and 2), matching *Narrative Poems* (Lewis / Hooper).
- No new `publishers` row. William Morrow is free text; it is not in the registry.
- No coverage rows. No set-member rows. `needs_review` false. Publication year 2024 (a 2025 second printing exists; not used unless the owner asks).

## Schema changes

- `20261203212849_library_tolkien_collected_poems.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- None

## Surprises (read these before the next session)

- `author_display` is "J. R. R. Tolkien" only. Editors are stored but not shown in the byline, the same as *Narrative Poems* and Turretin.
- William Morrow is not in the publishers registry, so the three rows are unlinked free text.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
- [x] DML-only — skipped `gen-types`
- [x] Verified: 3 volumes, 9 author/editor links, ISBN only on vol 1, 0 coverage, 0 set members, `pub_linked` false
