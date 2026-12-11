# 354 — Harvard Classics translators

**Date:** 2026-12-10
**Module:** library
**Tracker session:** ad-hoc (owner request: research the translators and catch any)

## Built

- **Schema:** `essay_authors.role` now allows `'translator'` as well as `'author'` (migration `20261211023144_library_essay_translator_role.sql`; the old author-only CHECK is replaced by `role IN ('author','translator')`, no rows touched).
- **App:** contents rows show `Author · trans. Name` (and `trans. Name` alone when a work has no recorded author) on the book page and in `/library` search hits. Translators are kept out of `EssayRow.authors` (new `EssayRow.translators`), so author fields, the essay editor and Turabian essay notes behave as before. The essay editor's author sync only touches `role = 'author'` rows, so saving an essay never deletes its translator credits. Small unit test for the credit line (`essay-credits-label.test.ts`).
- **Data** (`20261211023311_library_hc_translators.sql`, applied by the PPP bot): 261 translator credits on 205 Harvard Classics works across 23 volumes, plus 13 `book_authors` translator links on the 8 single-author volumes that are translations (7 Augustine/à Kempis, 12 Plutarch, 13 Virgil, 14 Cervantes, 20 Dante, 22 Homer, 31 Cellini, 48 Pascal), so footnotes print "trans. …". 63 new people; existing people reused (Jowett, Dryden, Clough, FitzGerald, G. C. Macaulay, Ralph Robinson, William Morris).
- **Follow-ups** (`20261211023803_library_translator_followups.sql`): James Kennedy added as co-translator of Keil & Delitzsch vol. 8 (with David Patrick); *Count of Monte Cristo* (Book League, 1940) and the second *Idiot* row taken out of the Barnes & Noble Classics series; the *Idiot* row flagged for review (its ISBN 9789750527388 is Elif Batuman's Turkish *Budala*, not Dostoevsky).

## Decided

- **Only what the Collier Harvard Classics edition itself credits** (volume title pages, contents pages, per-work headings in the 1909–1914 printing; Internet Archive scans). Where the edition names a reviser ("Dryden's translation corrected and revised by Clough", Lane "revised by Lane-Poole", Pliny by Melmoth "revised by Bosanquet") both names are recorded as translators, in credit order.
- **Not credited in the edition, so left blank:** Faust (vol. 19), Manzoni (21), Aesop/Grimm/Andersen (17), Descartes/Voltaire/Rousseau (34), Schiller's *Letters* and Mazzini (32), Copernicus/Goethe/Hugo/Taine prefaces (39), Confucius/Hebrew/Christian texts (44), the Hippocratic texts (38).
- Translator credits are not yet used in Turabian essay notes (only on contents rows); book-level footnotes for the 8 volumes above already print "trans.".
- Corrections to earlier guesses: Dante is Cary (not Longfellow), the *Odyssey* is Butcher and Lang, Cervantes is Shelton (not Ormsby), the *Nights* is Lane (not Burton).

## Schema changes

- `20261211023144_library_essay_translator_role.sql` — widens the `essay_authors.role` CHECK.

## Sources

- Collier Harvard Classics volume scans on the Internet Archive (`harvardclassicsNNelio` series), read at the title page, contents page and work headings.
- Keil & Delitzsch vol. 8: Eerdmans reprint front matter (Internet Archive), CiNii record, Shepherd's *Jeremiah* citation.
- *Grimm's Fairy Tales* (B&N Classics): copyright page says "This anonymous translation … first published in 1869" — no named translator exists.
