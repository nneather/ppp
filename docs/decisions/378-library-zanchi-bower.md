# 378 — Library: Zanchi *Confession* + Bower *Larger Catechism*

**Date:** 2026-12-14
**Module:** library
**Tracker session:** ad-hoc shelf add (`library-add-books`)

## Built

- Migration `20261214213827_library_zanchi_bower_larger_catechism.sql` (applied via Supabase MCP `apply_migration`). Two standalone books, both Reformation Heritage Books (`publisher_id` 97a8412b…), Grand Rapids, MI, Historical Theology, monograph, english, unread.
  - *Confession of the Christian Religion* — Girolamo Zanchi (new person; aliases Jerome Zanchi, Hieronymus Zanchius) author; Patrick J. O'Banion (new person) translator. 2025, `original_year` 1585, `9798886861402`.
  - *The Larger Catechism* — John R. Bower (existing person) author. 2010, `9781601780850`.

## Decided

- Owner took every recommended pick: Zanchi genre **Historical Theology** (like the other confession editions), no study set; Bower **standalone** (no new *Principal Documents of the Westminster Assembly* series), matching his existing *The Confession of Faith* row, which was left untouched; Bower `original_year` **null** (his critical edition, same as the sibling).
- Zanchi is not in a series (RHB lists none; not Classic Reformed Theology). O'Banion also wrote the introduction and notes; recorded as translator only (schema roles: author/editor/translator), same shape as Junius/Noe ([356](356-library-junius-true-theology.md)).
- Bower title without the subtitle *A Critical Text and Introduction*, matching the sibling. Straight apostrophe in O'Banion.
- No set member rows (no rule matches; Systematic Theology set not used).

## Schema changes

- `20261214213827_library_zanchi_bower_larger_catechism.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- Optional later: create the *Principal Documents of the Westminster Assembly* series for both Bower volumes (Larger Catechism is vol. 1).

## Surprises (read these before the next session)

- Bower's companion *The Confession of Faith* (RHB 2020) was already shelved; no duplicates otherwise, no soft-deleted matches, no prior Zanchi/Zanchius rows.
- `people` last names mix straight (11) and curly (8) apostrophes.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
- [x] DML-only — skipped `gen-types`
- [x] No commentaries in batch (no coverage needed)
