# 412 — Library: correct derived IVP dictionary article end pages

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc library correction

## Built

- Migration `20261231183243_library_dec31_ivp_end_pages.sql` (applied via Supabase MCP `apply_migration`; DML only).
- Parker noticed that DLNT "Virtues and Vices" (Reid) runs to p. 1194, not 1193, and approved correcting the same problem across the IVP dictionaries indexed on 2026-12-31: "Go ahead and".
- The Dec 31 loads set each article's `page_end` to the next article's start page minus 1. In the IVP dictionaries a new article usually starts partway down a page, so an article normally ends on the page where the next article starts.
- For live rows, ordered by numeric start page within the book, `page_end` was set to the next article's start page only where it equaled next start minus 1.
- Rows changed (1,669):
  - DLNT: 230
  - DNTB: 311
  - DPL 1st ed.: 213
  - DJG 1st ed.: 175
  - DJG 2nd ed.: 174
  - DOT Prophets: 112
  - DOT Wisdom, Poetry & Writings: 142
  - DOT Historical Books: 155
  - DOT Pentateuch: 157
- Left unchanged:
  - DLNT "Virtues and Vices" (1190–1194), already corrected by hand.
  - DOTH B "Canaan, Canaanites" (122–132), "Jeroboam" (544–547), "Judges, Book of" (592–606) and "Rehoboam" (838–841), entered earlier from printed citations and already ending on the next article's start page.
  - DOTH B "Shechem" (889–892), entered 2026-10-24 from Parker's paper citation. The next article, "Shiloh", starts on 893, so the cited range says Shechem ends on 892.
  - DNTB "Vineyard Text (4Q500)", which shares p. 1257 with the next article and already ends on 1257.
  - The last article of each book, whose `page_end` is NULL because no following article gives its end.
  - The 34 soft-deleted DNTB cross-reference placeholders.
- DPL 2nd ed. was not changed: its 209 articles were loaded on 2026-12-11 from the publisher's table of contents with start pages only, and every `page_end` is NULL.
- No Gold and Pearls `study_sources.notes` quotes an article page range (they cite start pages, and the ranges in them are Bible verses), so no note changed.
- Not changed, reported only: NDT 2nd ed. end pages were derived the same way (next strictly later start page minus 1) for 816 of 818 articles. EDT 3rd ed. has no page numbers at all.

## Decided

- In the IVP dictionaries, an article's end page is the page where the next article starts, unless a printed or cited range says otherwise.
- A range that includes one shared page is safer for citing than one that cuts a page off.

## Schema changes

- `20261231183243_library_dec31_ivp_end_pages.sql` — DML only

## Open questions surfaced

- Should NDT 2nd ed. get the same correction? Not approved yet.
- Should DPL 2nd ed. end pages be filled in the same way? They are currently blank.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
