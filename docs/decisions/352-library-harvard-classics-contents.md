# 352 — Library Harvard Classics contents

**Date:** 2026-12-10
**Module:** library
**Tracker session:** ad-hoc (owner request: show what is in each Harvard Classics volume, searchable)

## Built

- Migration `20261211020331_library_harvard_classics_contents.sql` (applied to hosted by the PPP bot, then committed). Data only.
  - **Volume numbers 1–51** set on the 51 numbered Harvard Classics rows (matched by title). *Fifteen Minutes a Day* (the reading-guide booklet) stays unnumbered.
  - **1,380 contents rows** added to the existing `essays` table, one per work, in volume order, each with its author(s) in `essay_authors`. Examples: Milton's *Areopagitica* (vol 3), Emerson's *Self-Reliance* (vol 5), each of the 41 short poems plus the three long poems in Milton's volume (4), every story in vol 16, every fable and tale in vol 17, and each poem in English Poetry vols 40–42.
  - **230 new people** (authors who were not in the library yet). 58 existing people were reused (Eliot, Milton, Shakespeare, Goethe, Dante, Darwin, Lord Byron, Friedrich Schiller, and so on).
  - The 6 pre-existing Harvard Classics essay rows got their authors, and were moved into volume order.

## Decided

- **No new tables or code.** The book page already lists a book's `essays` and `/library` keyword search already matches essay title and essay-author last name, so contents are shown and searchable as soon as the rows exist.
- **No page numbers.** Rows have `page_start` null; display order comes from `created_at` (set in volume order). Page numbers can be added later per volume without changing anything else.
- **Granularity:** one row per distinct work. Poetry volumes list every poem; Plutarch is one row per Life; the *Nights* is one row per story; Sacred Writings lists each Koran chapter, hymn and Buddhist selection.
- **Authors:** none recorded for anonymous or collective works (ballads, hymns, sacred texts, American documents, Epic and Saga, the Nights). Translators are not recorded because `essay_authors.role` only allows `author`.
- Titles use the Harvard Classics wording, spelling fixed where the source had typos (*Areopagitica*, *Abbey*).

## Schema changes

- `20261211020331_library_harvard_classics_contents.sql` — DML only (plus a temp staging table inside the migration).

## Sources

- Wikisource, *The Harvard Classics* contents table (work and author per volume), cross-checked against Wikipedia's per-volume list.
- Free Harvard Classics reader contents for volumes where Wikisource lists only the whole work (4, 12, 16, 17, 35, 45, 49).
- Bartleby, the usual source, shut down on 2026-11-09 and was not reachable.

## Open questions surfaced

- Candide is filed (by an earlier session) under vol 34 *French and English Philosophers*, but the Harvard Classics vol 34 does not contain it (Voltaire's piece there is *Letters on the English*). Left as is.
- Wikisource lists the same poem or "Letters" under two authors in a couple of places; each is its own row.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
