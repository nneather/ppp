# 347 — Barnes & Noble Classics shelf editions

**Date:** 2026-12-03
**Module:** library
**Tracker session:** ad-hoc data cleanup (books-in-hand classics)

## Built

- Migration `20261204014407_library_barnes_noble_classics.sql` (hosted push). DML only. Existing rows updated; no new book rows. New people: Constance Garnett, Lionel Giles, Wayne A. Rebhorn, Ralph Robinson, Peter Constantine. Henry Wadsworth Longfellow reused.
- Imprint on 20 unique matches: publisher `Barnes & Noble Classics` (free text; there is no publishers-registry row, matching the existing *Heart of Darkness and Selected Short Fiction* sibling), location New York.
- Year and ISBN only where the Classics series has a single ISBN (checksums validated). Translators set where the series uses one named translator, including on volumes whose paperback/hardcover ISBNs still differ.

## Decided

- Owner: these copies are Barnes & Noble Classics editions.
- ***The Idiot*** was not changed. Two existing rows (AST 1969, 9789750527388; Washington Square Press 1916, 9781470191559). Either could be the shelf copy.
- **Unique Classics ISBN** (year, ISBN, and translator if any):
  - *Ward No. 6 and Other Stories* — 2003, 9781593080037, Constance Garnett (`original_year` 1892)
  - *Crime and Punishment* — 2007, 9781593080815, Constance Garnett (`original_year` 1866)
  - *The Scarlet Pimpernel* — 2005, 9781593082345 (`original_year` 1905)
  - *Three Theban Plays* — 2008, 9781593082352, Peter Constantine
  - *Grimm's Fairy Tales* — 2005, 9781593080563 (`original_year` 1812; no named series translator)
  - *War and Peace* — 2006, 9781593080730, Constance Garnett (only Classics-series ISBN; Garnett is the series translator; `original_year` 1869 already present)
  - *The Paradiso* — 2006, 9781593083175, Henry Wadsworth Longfellow (only Classics-series ISBN for this volume)
- **Translator only, year/ISBN left pending** (more than one Classics ISBN, usually paperback vs hardcover). Star pick is the earlier paperback:
  - *The Inferno* — Longfellow. ⭐ 9781593080518 vs 9781593083311
  - *The Purgatorio* — Longfellow. ⭐ 9781593082192 vs 9781593083717
  - *The Art of War* — Lionel Giles. ⭐ 9781593080167 (2003 paperback) vs 9781593080174 vs 9781593081720 (2004 hardcover)
  - *The Brothers Karamazov* — Garnett. ⭐ 9781593080457 (2004) vs 9781593083526
  - *The Prince and Other Writings* — Wayne A. Rebhorn. ⭐ 9781593080600 (2003) vs 9781593083281
  - *Utopia* — Ralph Robinson. ⭐ 9781593082444 (2005 paperback) vs 9781593083694
- **Imprint only** (no single ISBN, no translator to add):
  - *Heart of Darkness and Selected Short Fiction* — already Barnes & Noble Classics, 2003, 9781593080211 (that is the ⭐ paperback; the later ISBN is 9781593083267). Location set to New York; ISBN/year left as they were.
  - *The Picture of Dorian Gray* — ⭐ 9781593080259 (2003) vs 9781593081751 (2004)
  - *Uncle Tom's Cabin* — ⭐ 9781593080389 (2003) vs 9781593081812 (2004) vs 9781593081218 (2005). `original_year` 1852 and `needs_review` left as they were.
  - *Narrative of the Life of Frederick Douglass, an American Slave* — title already the longer form. ⭐ 9781593080419 vs 9781593083571 (both 2005)
  - *Paradise Lost* — ⭐ 9781593080952 (2004) vs 9781593083649 (2005)
  - *Republic* — ⭐ 9781593080976 (2005) vs 9781593083595. Translator not set (Benjamin Jowett is often named for this series, not confirmed here against a title page).
  - *The Histories* — ⭐ 9781593081027 vs 9781593083557. Translator not set (G. C. Macaulay, revised by Donald Lateiner, is often named, not confirmed here against a title page).
- *Folk-Lore and Fable Aesop Grimm Andersen* and the standalone *Heart of Darkness* (Gece Kitapligi) were left alone.

## Schema changes

- `20261204014407_library_barnes_noble_classics.sql`: DML only.

## New components / patterns added

- None

## Open questions surfaced

- *The Idiot*: which of the two rows is the B&N copy (or should a third not be created)? Classics ISBNs ⭐ 9781593080587 (2004) vs 9781593083472, translator Constance Garnett.
- Confirm star-pick ISBNs from the copyright pages, especially the Dante, Art of War, Karamazov, Prince, Utopia, Dorian Gray, Uncle Tom, Douglass, Paradise Lost, Republic, and Histories volumes.
- Republic and Histories translators, if the title page names them.
- *The Histories* author row is still spelled "Heredotus".

## Surprises (read these before the next session)

- *Heart of Darkness and Selected Short Fiction* was already a Barnes & Noble Classics row with the 2003 paperback ISBN.
- No Barnes & Noble row exists in the publishers registry.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
- [x] Verified: 20 rows on the imprint in New York; *The Idiot* unchanged; unique-ISBN years/ISBNs present; translators attached as listed
