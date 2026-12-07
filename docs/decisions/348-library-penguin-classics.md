# 348 — Penguin Classics shelf editions

**Date:** 2026-12-03
**Module:** library
**Tracker session:** ad-hoc data cleanup (books-in-hand classics)

## Built

- Migration `20261204015806_library_penguin_classics.sql` (hosted push). DML only. Existing rows updated; no new book rows. New people: Alan H. Sommerstein, Alastair Hannay, J. M. Cohen, Gerald E. Bevan.
- Imprint `Penguin Classics` on ten existing matches (free text; there is no Penguin row in the publishers registry). Location left null, matching the existing *Either/Or* and *Essays and Aphorisms* siblings, except *The Complete Dead Sea Scrolls in English*, which already had London and keeps it.
- Year/ISBN only when the edition is unique or already correctly identified.

## Decided

- Owner: these copies are Penguin Classics (*Death of a Salesman*: Classics/Modern Classics).
- ***George Herbert: The Complete Poetry*** was not on the shelf under that title. The only nearby row is the Norton anthology *George Herbert and the Seventeenth-Century Religious Poets* (Mario A. Di Cesare, 1978), which was left alone.
- Only one Aristophanes volume is on the shelf: *Lysistrata and Other Plays* (Acharnians, Clouds, Lysistrata).
- **Certain fields added or confirmed:**
  - *Lysistrata and Other Plays* — already 9780140448146 (year 2002 left as-is; official listings also say 2003). Translator Alan H. Sommerstein added.
  - *The Conquest of New Spain* — J. M. Cohen, ISBN 9780140441239, year 1963 kept (first year of the Cohen Penguin).
  - *Either/Or* — already Penguin Classics, 1992, 9780140445770 (Hannay abridged). Translator Alastair Hannay added.
  - *Essays and Aphorisms* — already Penguin Classics, 1970, 9780140442274, R. J. Hollingdale translator. Imprint already correct; no further change.
  - *Democracy in America and Two Essays on America* — already 9780140447606. Year set to 2003. Translator Gerald E. Bevan added. (*Democracy in America* I and II, Knopf and Creative Media Partners, were left alone.)
  - *The Complete Dead Sea Scrolls in English* — already 2011, 9780141197319, Geza Vermes as author and translator. Imprint set to Penguin Classics; London kept.
- **Imprint only** (more than one Penguin Classics or Modern Classics printing). Star picks:
  - *Pride and Prejudice* — several Penguin Classics ISBNs over the years (including 9780141439517 and later deluxe/black-spine issues). Year 1813 left in place as the original year until a printing ISBN is confirmed.
  - *A Tale of Two Cities* — ⭐ 9780141439600 (2003 black-spine Classics) among other Classics ISBNs. The current 9798524632371 was left (a bad import match).
  - *The Crucible* — ⭐ 9780141182551 (Penguin / Modern Classics). The current 9781580812191 looks like a L.A. Theatre Works/Turtleback issue, left until confirmed. Year 1953 (the play's first year) left in place.
  - *Death of a Salesman* — ⭐ 9780141182742 (2000 Penguin Modern Classics). The current 9781444121582 looks like a study-guide ISBN, left until confirmed.

## Schema changes

- `20261204015806_library_penguin_classics.sql`: DML only.

## New components / patterns added

- None

## Open questions surfaced

- Confirm star-pick ISBNs from the copyright pages for Pride and Prejudice, A Tale of Two Cities, The Crucible, and Death of a Salesman.
- *Lysistrata and Other Plays*: keep 2002, or switch the year to 2003 (Penguin's listed publication date)?
- *George Herbert: The Complete Poetry*: add the book if it is on the shelf but was never imported, or is the Norton anthology the intended volume?
- Is there a second Aristophanes Penguin on the shelf (*Birds and Other Plays* or *Frogs and Other Plays*)? Only *Lysistrata and Other Plays* is in the library.

## Surprises (read these before the next session)

- *Either/Or*, *Essays and Aphorisms*, *Democracy in America and Two Essays on America*, and *The Complete Dead Sea Scrolls in English* were already Penguin (or Penguin Classics) rows with the right ISBNs.
- No Penguin row exists in the publishers registry.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
- [x] Verified: ten rows on Penguin Classics; Herbert Norton untouched; translators attached as listed
