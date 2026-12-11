# 365 — Library: page-number gaps (ESV Expository Commentary, Two Views, ISBE gemstones)

**Date:** 2026-12-10
**Module:** library
**Tracker session:** ad-hoc (overnight: fill missing start pages from legitimate sources only)

## Built

- Migration `20261211135330_library_page_gaps.sql` (applied to hosted by the PPP bot; data only, no deletes).
  - **ESV Expository Commentary**, vols. 1, 4, 5, 6, 7, 10, 11, 12 (Crossway): start and end pages on 51 book rows, from the printed Contents page of each volume's publisher excerpt PDF (`static.crossway.org/excerpts/...`). End page is the page before the next entry; the last book ends before the Scripture Index.
  - **Two Views on Women in Ministry** (Zondervan 2005): 4 essays, start pages 19 / 121 / 203 / 263; end page is the last page of the main essay (responses follow). Source: the book's printed contents (Koorong listing).
  - **ISBE**: added the real article *Stones, Precious* (vol. 5, pp. 2856–2862). "Pearl", "Sapphire", "Beryl", "Emerald", "Diamond", "Jasper", "Amethyst", "Agate", "Chrysoprase" and "Sardonyx" are cross-reference stubs in the printed set ("See Stones, Precious"), so they stay unloaded as decided in [361](361-library-isbe-and-ivp-lists.md). Pages follow the same archive.org scan and 1929/1939 pagination as the rest of the ISBE load.

## Not sourced (left blank, nothing guessed)

- **Bavinck, *Reformed Dogmatics* vol. 4** (18 chapters): publisher and catalog listings give titles only. The only page-numbered contents found belong to Monergism's re-translation of the Dutch 4th edition, which uses different pagination, so they were not used. Needs a photo of the printed Contents page.
- **IVP dictionaries** (DNTB 99, DOTP 157): no legitimate page-numbered list found (IVP front matter lists no article pages; full-book PDFs are pirated).
- **ESVEC vols. 2, 3, 8, 9** (Deuteronomy–Ruth, 1 Samuel–2 Chronicles, Matthew–Luke, John–Acts): Crossway has no excerpt PDF with a Contents page for these.
- Others left alone: Calvin, Philo, Josephus (in-copyright scans only), LCC 3, Bavinck vol. 1, Hendrickson Keil & Delitzsch, Synopsis vol. 1 Disputations XI–XIII (Brill page needs a browser), Harvard Classics (blanks deliberate, [360](360-library-harvard-classics-page-numbers.md)).

## Decided

- Page-number sources must be the publisher's own excerpt, a catalog or retailer listing of the printed Contents page, or a public-domain scan. A 785-page full-book PDF on a bookstore site was seen for ESVEC vol. 12 and not used.
- Before adding contents to any book, check both `essays` and `book_outline_sections` (carried forward from the Calvin duplicate).

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only, so `gen-types` skipped
