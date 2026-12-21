# 379 — Library: Muller *Post-Reformation Reformed Dogmatics* Vols. 1, 2, 4

**Date:** 2026-12-18
**Module:** library
**Tracker session:** ad-hoc shelf add (`library-add-books`)

## Built

- Migration `20261218233345_library_muller_prrd_vols_1_2_4.sql` (applied via Supabase MCP `apply_migration`). One new series and three books, all Richard A. Muller (existing person `98e6f5ef-…`), Baker Academic (`publisher_id` 6cf4d7ef-…), Grand Rapids, MI, 2003, `2nd ed.`, Historical Theology, monograph, english, unread, owned.
  - New series *Post-Reformation Reformed Dogmatics (Muller)*, abbreviation `PRRD`, `include_in_citation = false`.
  - Vol. 1 *Prolegomena to Theology* — `original_year` 1987, `9780801026171`, 464 pp.
  - Vol. 2 *Holy Scripture: The Cognitive Foundation of Theology* — `original_year` 1993, `9780801026164`, 544 pp.
  - Vol. 4 *The Triunity of God* — `original_year` null, `9780801022951`, 560 pp.

## Decided

- Owner took every recommended pick: create the `PRRD` series (1A); `include_in_citation = false` like the sibling multi-volume dogmatics series `RD`, `TPT`, `IET` (2A); record `2nd ed.` (3A); Historical Theology (4A); no study set (5A); only Vols. 1, 2, 4 (6A).
- Title is the work title, subtitle is the volume subtitle, `volume_number` `'1'`/`'2'`/`'4'`, `total_volumes = 4` — same shape as Bavinck *Reformed Dogmatics* (`RD`).
- The first edition (1987 / 1993) was only two volumes; Vols. 3–4 first appeared in the 2003 second edition, so Vol. 4 has no `original_year`.
- `PRRD` chosen because `RD` is Bavinck's *Reformed Dogmatics*.
- No set member rows (Systematic Theology set not used).
- The books insert guards on title + series + `volume_number` (all volumes share one title) and also skips any live row with the same ISBN.

## Schema changes

- `20261218233345_library_muller_prrd_vols_1_2_4.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- Vol. 3 *The Divine Essence and Attributes* (`9780801022944`) is not in the library; add later only if the owner has it.

## Surprises (read these before the next session)

- No PRRD volume was in PPP before this batch, including Vol. 3 (the owner asked for 1, 2 and 4, which suggested Vol. 3 might be shelved). No soft-deleted matches.
- Separately, *Resilient Ministry* (IVP 2013) was attached to the Philosophy of Pastoral Counseling paper bibliography (`study_sources`, cited).

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] No new helpers (AGENTS.md / components.mdc unchanged)
- [x] DML-only — skipped `gen-types`
- [x] No commentaries in batch (no coverage needed)
