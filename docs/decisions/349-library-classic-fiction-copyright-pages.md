# 349 — Classic-fiction copyright pages (group 1)

**Date:** 2026-12-03
**Module:** library
**Tracker session:** ad-hoc data cleanup (books-in-hand classic fiction)

## Built

- Migration `20261204020652_library_classic_fiction_copyright_pages.sql` (hosted push). DML only.
  - Six existing rows updated from the owner's copyright pages. Wrong import ISBNs cleared. ISBN not set where more than one printing could match.
  - One new *Heart of Darkness* row (Bedford/St. Martin's 2011). New person: Ross C. Murfin (editor). Joseph Conrad reused.
  - *Robinson Crusoe*, *Animal Farm*, and *Brave New World* had no answer and were not changed.

## Decided

- *Oliver Twist* — Book-of-the-Month Club, 1997. `original_year` 1838 already present. Review flag cleared.
- *Great Expectations* — Barnes & Noble, 2018, not the earlier Barnes & Noble Classics series (that line is mid-2000s). Location left blank, matching the other plain Barnes & Noble rows. `original_year` 1861.
- *David Copperfield* — Oxford University Press, Oxford, attached to Oxford World's Classics, 1991. The import year 1800 was replaced; `original_year` 1850.
- *Ben-Hur* — title hyphenated; Harper & Brothers, New York; edition Wallace Memorial Edition; year 1908; `original_year` 1880 already present. The owner was unsure of the year, and catalogs also give ca. 1910, so `needs_review` stays on with a note. Pre-ISBN; the Kessinger reprint ISBN was cleared.
- *The Great Gatsby* — Simon & Schuster, 2004, no city, matching other Simon & Schuster rows (including *Fahrenheit 451*). `original_year` 1925 already present. ISBN not set: the well-known 2004 trade paperback is a Scribner imprint (`9780743273565`). Review flag cleared.
- *Frankenstein* — Bantam Classics, 2003 (no city; Bantam siblings are unlocated and unlinked). `original_year` 1818. ISBN not set (the long-running Bantam Classics ISBN has many printings).
- *Heart of Darkness* — a second copy, added as a new row, not merged into the Barnes & Noble Classics *Heart of Darkness and Selected Short Fiction* row. Bedford/St. Martin's, Boston, 2011, Third edition, *Case Studies in Contemporary Criticism*, ed. Ross C. Murfin (verified as the 2011 3rd edition). `original_year` 1899. ISBN left null: the US Bedford ISBN is `9780312457532`; Palgrave issued the same edition outside North America as `9780230333451`. Star pick: `9780312457532`.
- The older *Heart of Darkness* row (Gece Kitapligi, 1899, `9780393096040`) was left alone.

## Schema changes

- `20261204020652_library_classic_fiction_copyright_pages.sql`: DML only.

## New components / patterns added

- None. The Case Studies in Contemporary Criticism series was not added as a `series` row (no sibling in the registry; one volume).

## Open questions surfaced

- *Ben-Hur* Wallace Memorial Edition: confirm 1908 vs ca. 1910 from the title or copyright page.
- *The Great Gatsby*: is the 2004 copy the Scribner paperback `9780743273565`?
- *Heart of Darkness* (Bedford): confirm `9780312457532` on the copyright page.
- *Great Expectations*, *David Copperfield*, *Oliver Twist*, *Frankenstein*: ISBNs from the copyright page, if present.
- *Robinson Crusoe*, *Animal Farm*, *Brave New World*: still waiting on a copyright-page pass.
- The leftover Gece Kitapligi *Heart of Darkness* row.

## Surprises (read these before the next session)

- None beyond the third *Heart of Darkness* row already in the library.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
- [x] Verified: six updates as above; new Bedford row with Conrad + Murfin; three unanswered titles unchanged
