# 360 — Harvard Classics page numbers

**Date:** 2026-12-10
**Module:** library
**Tracker session:** ad-hoc (owner request: add page numbers to the Harvard Classics contents rows)

## Built

- **Data only** (`20261211030825_library_harvard_classics_page_numbers.sql`, additive and idempotent): fills `essays.page_start` on **1,284 of the 1,386** Harvard Classics contents rows (only where it was still empty) and adds **417 individual Burns poems and songs** (vol. 6, with their start pages and Robert Burns as author) under the existing "Poems and Songs" row, which now starts at p. 19. No schema or code change; the book page already sorts contents rows by page.
- **Vol. 17 "Andersen's Fairy Tales"** (the section row) now carries p. 221, the page the first tale (*The Ugly Duckling*) starts on. Kept, not deleted.
- **Not numbered (102 rows):** single-work volumes whose text starts after unnumbered front matter (e.g. vols. 7, 10, 21, 23, 25, 29, 31), works whose heading could not be found in any scan (e.g. the Arabian Nights stories in vol. 16, Caesar/Antony/Cicero in vol. 12, several Vol. 51 lectures, 19 of vol. 45's Buddhist/Hindu sections), and a few rows with conflicting evidence. They stay blank rather than guessed.

## Decided

- **Which printing:** Collier re-set the plates between printings, so pages differ. First printings (1909–10) give *Areopagitica* p. 193 and *Self-Reliance* p. 59 vs. 183 in later "Manufactured in U.S.A." printings. The owner's copies read *Areopagitica* p. 183 (vol. 3) and *Self-Reliance* p. 59 (vol. 5), so numbers follow the later printing (confirmed on vol. 3 scans `harvardclassics0003char_d6h3`/`_n9r5` and vol. 5 `harvardclassics05elio`; most other volumes from the Univ. of Toronto "uoft" scans of the same later series). Burns' poem pages come from the printed contents page, whose start pages agree across printings.
- Only `page_start` was set (not `page_end`).
- Each number was found from the volume's printed contents page, then matched to the work's own heading in the page scan; 1,267 were re-checked on the actual page. Others were kept when two or more scans agreed.

## Sources

- Internet Archive P. F. Collier Harvard Classics scans (`harvardclassicsNN…` items): printed contents pages and page-by-page OCR.
