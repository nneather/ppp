# 350 — Paperback ISBNs, George Herbert, and Herodotus

**Date:** 2026-12-03
**Module:** library
**Tracker session:** ad-hoc data cleanup (authorized ISBN picks)

## Built

- Migration `20261204021030_library_isbn_picks_herbert_herodotus.sql` (hosted push). DML only.
  - *Fahrenheit 451* paperback ISBN set; review flag cleared.
  - Washington Square Press *The Idiot* converted to the Barnes & Noble Classics paperback (Garnett). The AST 1969 row was left alone.
  - Twelve B&N Classics paperbacks received their star-pick ISBNs and years.
  - Four Penguin Classics volumes received the authorized ISBNs and years.
  - New book: *The Complete Poetry* (George Herbert; Penguin Classics, 2015). New people: George Herbert, John Drury, Victoria Moul. The Norton anthology was left alone.
  - Person *Heredotus* renamed to Herodotus in place (no correctly spelled duplicate to merge).
  - *Lysistrata and Other Plays* unchanged.

## Decided

- *Fahrenheit 451* — 2013 Simon & Schuster paperback `9781451673319` (checksum valid). Year and `original_year` 1953 already set in [346](346-library-treasury-david-and-fahrenheit.md).
- *The Idiot* — the Washington Square Press 1916 row was the more plausible leftover reprint, so it was the one converted: Barnes & Noble Classics, New York, 2004, `9781593080587`, `original_year` 1869, Constance Garnett translator. The AST 1969 row (`9789750527388`) was not changed. That AST row already had the Barnes and Noble Classics `series_id` attached from an earlier state; it was left as-is.
- B&N Classics paperbacks (years and ISBNs; translators already present except Republic and The Histories, which stay unset):
  - *The Inferno* — 2003, `9781593080518`
  - *The Purgatorio* — 2005, `9781593082192`
  - *The Art of War* — 2003, `9781593080167`
  - *The Brothers Karamazov* — 2004, `9781593080457`, `original_year` 1880
  - *The Prince and Other Writings* — 2003, `9781593080600`, `original_year` 1532
  - *Utopia* — 2005, `9781593082444`, `original_year` 1516
  - *The Picture of Dorian Gray* — 2003, `9781593080259`, `original_year` 1890
  - *Uncle Tom's Cabin* — 2003, `9781593080389` (`original_year` 1852 already present; review flag cleared)
  - *Narrative of the Life of Frederick Douglass, an American Slave* — 2005, `9781593080419`, `original_year` 1845
  - *Paradise Lost* — 2004, `9781593080952`, `original_year` 1667
  - *Republic* — 2005, `9781593080976`
  - *The Histories* — 2005, `9781593081027`
- Penguin Classics (authorized picks):
  - *Pride and Prejudice* — 2003 black-spine, `9780141439518` (checksum valid; a previously noted `9780141439517` is not a valid ISBN-13). `original_year` 1813. Some US listings date the same ISBN 2002-12-31.
  - *A Tale of Two Cities* — 2003, `9780141439600`. Review flag cleared.
  - *The Crucible* — 2000 Penguin Modern Classics, `9780141182551`. `original_year` 1953.
  - *Death of a Salesman* — 2000 Penguin Modern Classics, `9780141182742`. Review flag cleared.
- *The Complete Poetry* — new row. Penguin Classics (no city, matching most sibling Penguin Classics rows), 2015, `9780141392042` (the official 2015 Drury/Moul edition; checksum valid). `original_year` 1633 (*The Temple*). Genre Poetry, unread, owned. Author George Herbert; editor John Drury; Victoria Moul as translator (she translated the Latin verse; some listings also credit her as co-editor). The suggested ISBN `9780141392479` was not used: it belongs to a different Penguin volume, *Herbert: Poems* (2004).
- *Heredotus* — typo fixed on person `b897f3a5-6f8b-4e0b-ad08-aaca9df8af2c`. No second Herodotus person existed, so there was nothing to merge.
- Only *Lysistrata and Other Plays* is the Aristophanes volume; no change.

## Schema changes

- `20261204021030_library_isbn_picks_herbert_herodotus.sql`: DML only.

## New components / patterns added

- None.

## Open questions surfaced

- *The Idiot* AST 1969 row still carries the Barnes and Noble Classics `series_id`. Confirm whether that attachment should be cleared.
- *Republic* and *The Histories* translators, when the title pages are checked (often Jowett; G. C. Macaulay revised by Donald Lateiner).
- *Pride and Prejudice*: confirm `9780141439518` / 2003 (vs a later deluxe or black-spine reprint) on the copyright page.
- *The Complete Poetry*: confirm `9780141392042` on the copyright page (not `9780141392479`).
- *Robinson Crusoe*, *Animal Farm*, and *Brave New World* still have no copyright-page answers.
- The leftover Gece Kitapligi *Heart of Darkness* row, and the Bedford 2011 ISBN star pick `9780312457532` vs Palgrave `9780230333451`, are unchanged from [349](349-library-classic-fiction-copyright-pages.md).

## Surprises (read these before the next session)

- The suggested Herbert ISBN `9780141392479` is not the 2015 Complete Poetry edition.
- The AST *Idiot* row already had the B&N Classics series attached.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
- [x] Verified: Fahrenheit, converted Idiot + untouched AST row, twelve B&N ISBNs/years, four Penguin ISBNs/years, new Herbert volume with Drury/Moul, Herodotus spelling, Lysistrata unchanged
