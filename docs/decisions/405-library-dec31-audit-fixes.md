# 405 — Library: accuracy fixes after the Dec 31 dictionary loads

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc library audit

## Built

- Migration `20261231140714_library_dec31_audit_fixes.sql` (DML only).
- *Dictionary of the Old Testament: Pentateuch* (`9b02d3d2`): 72 article titles set to the form printed in the Articles Index (p. 954). That is 63 older titles stored in capitals (for example "MANNA" → "Manna"), "ḤĒREM" → "Herem" (the index prints *Herem* in italics), and 8 titles stored with "Of" (for example "Genesis, Book Of" → "Genesis, Book of").
- People: the duplicate "Jerome Murphy-O'Connor" (`746cf31a`, straight apostrophe, created today by the DNTB load) is merged into the existing "Jerome Murphy-O’Connor" (`b5abc4a6`, curly apostrophe, 2026-12-11). Its one essay link, DNTB "Damascus Document (CD and QD)", is re-pointed first. The duplicate is soft-deleted with `merged_into_id` set, as in earlier people-merge migrations.
- *Dictionary of Paul and His Letters*, 2nd ed. (`c1d69b7a`): the article title "November 15, 2022 9:15 AM In Christ" (p. 476), loaded on 2026-12-11, is corrected to "In Christ". A spreadsheet had turned the heading into a date.

## Checked and found clean

- Live article counts match the reported numbers: DLNT 232, DNTB 313 (plus 34 soft-deleted placeholders), EDT 1,060, NDT 818, DOT Prophets 113, DOT Wisdom 143, DOT Historical Books 161, DOT Pentateuch 158, DPL 1st ed. 214, DJG 2nd ed. 175, DJG 1st ed. 176.
- No duplicate article titles within a book, no end page before its start page, no page range running past the next article. Where one article's end page equals the next start page, the two articles share that page.
- Every book that should be fully authored is, except EDT, where 30 entries have no contributor in the Contributors list. NDT (no authors by design) and DJG 1st ed. (70 of 176 attributed) are as reported.
- Citation guidance: DJG 1st ed. has 9 historic-only, 55 caution notes with a different 2nd-edition author, 89 caution notes with the author unverified, and 23 with no overlap. Each label agrees with the 2nd-edition authors stored in PPP. DPL 1st ed. has 167 caution notes and no labels. No other dictionary loaded today carries a label.
- Gold and Pearls: 36 candidates added today, none duplicated. DNTB 12; DLNT 10 (9 plus Pride and Humility); EDT 5; NDT 1; DPL 1st ed. 6; DJG 2nd ed. 2.
- Decision files 389–404 are unique. 399 is the DNTB placeholder removal (#126). The #125 merge commit message says "(397)", but its decision file is 401.
- All 279 repo migrations are applied on prod, and prod has no migration missing from the repo. Main CI is green.

## Decided

- Titles follow the printed Articles Index, as in the loads themselves.
- Exact duplicate people are merged by the existing soft-merge pattern. Name variants that may be different people are left for Parker.

## Schema changes

- `20261231140714_library_dec31_audit_fixes.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- DJG 1st ed.: 14 articles where the byline under the heading and the end signature disagree were left without an author. Should the end signature be used?
- Possible same-person pairs left alone: "Philip Hughes" and "Philip Edgcumbe Hughes"; "William C. Robinson Jr." and "William Childs Robinson".
- Older rows with a suffix inside the surname: "Ben Witherington III", "Irwyn L. Ince Jr.", "Robert Smith Jr.", "Henry M. Robert III".
