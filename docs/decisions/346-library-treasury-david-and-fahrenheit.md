# 346 — Treasury of David set and Fahrenheit 451 year

**Date:** 2026-12-03
**Module:** library
**Tracker session:** ad-hoc data cleanup (follow-up to 341 and 339)

## Built

- Migration `20261204013558_library_treasury_david_and_fahrenheit.sql` (hosted push). DML only. Converted the three existing *Treasury of David* rows; no new book rows.
  - ***The Treasury of David*** (C. H. Spurgeon; existing person remains Charles Spurgeon). Hendrickson 3-volume set, Peabody, MA, printed 2016 (owner title page of volume 1). `original_year` 1869 (first year of the original 1869–1885 publication; `original_year` is an integer, so the close year is in the decision only). `total_volumes` 3. Genre Commentary, reading status reference. Psalms coverage already present on all three; left in place (joins *Commentaries: Psalms* by rule, no member row). ISBN null on all three. Review flags cleared.
    - Vol 1 (was the Hendrickson row with a Baker-prefix ISBN): subtitle *Psalms 1–57*
    - Vol 2 (was MacDonald, no ISBN): subtitle *Psalms 58–110*
    - Vol 3 (was MacDonald with a Thomas Nelson-prefix ISBN): subtitle *Psalms 111–150*
    Volume 2 and 3 Psalm ranges are those of the Hendrickson 3-volume edition (each volume is in two continuously paged parts).
  - ***Fahrenheit 451*** (kept Simon & Schuster row, two copies): year 2013, `original_year` 1953. Publisher left as Simon & Schuster with no city and no registry link, matching the other Simon & Schuster rows. ISBN left null.

## Decided

- Owner: Treasury is the Hendrickson 3-volume set, printed 2016; no ISBN on the title page. Fahrenheit is a Simon & Schuster 2013 printing.
- **Treasury ISBN:** not set. Hendrickson and Tyndale list `9781565639454` (checksum valid) for the 3-volume set, with a May 1990 publication date and later reprints (including 2005 listings). `9780917006258` also appears on some Hendrickson/MacDonald 1988 set listings (also a valid checksum). Neither can be tied to this 2016 printing from the title page, so both stay off the record.
- **Fahrenheit ISBN:** not set. The common 2013 Simon & Schuster trade paperback (60th-anniversary, introduction by Neil Gaiman) is `9781451673319` (checksum valid). The matching 2013 hardcover is `9781451673265`. The official Simon & Schuster page for the paperback also gives a January 10, 2012 date. The owner did not name a format, so the ISBN stays null.
- Wrong import ISBNs on Treasury volumes 1 and 3 were cleared.
- No change to the Spurgeon person row.

## Schema changes

- `20261204013558_library_treasury_david_and_fahrenheit.sql`: DML only.

## New components / patterns added

- None

## Open questions surfaced

- Treasury: confirm if the 2016 copies carry `9781565639454` (or another set ISBN) on a copyright page or jacket.
- Fahrenheit: paperback `9781451673319` vs hardcover `9781451673265`, if the copyright page has an ISBN.

## Surprises (read these before the next session)

- All three Treasury rows already had Psalms coverage and Charles Spurgeon as author, and were already genre Commentary / reading status reference.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
- [x] Verified: three Treasury volumes, pages/ranges as above, all Hendrickson / Peabody / 2016 / original 1869 / ISBN null / Psalms coverage; Fahrenheit year 2013, original_year 1953, ISBN null, copy_count 2
