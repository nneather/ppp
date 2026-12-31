# 400 — Library: articles of the *Dictionary of the Old Testament: Historical Books*

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc library addition

## Built

- Migration `20261231133039_library_dec31_dothb_articles.sql` (applied via Supabase MCP `apply_migration`; DML only).
- The *Dictionary of the Old Testament Historical Books* book row already existed (`241b0487-5b2e-4129-832e-47423f1d53e7`, IVP 2005, ISBN 9780830817825, `DOTHB`). It was not changed.
- 161 articles total, all with authors and pages: 5 articles already existed with pages and authors (Canaan, Canaanites; Jeroboam; Judges, Book of; Rehoboam; Shechem) and were left intact; 156 articles were inserted.
- 163 article-author links in `essay_authors`. Two articles have two authors: History of Israel 5: Assyrian Period (Brad E. Kelle, Brent A. Strawn) and Word of God (Bill T. Arnold, Paul M. Cook).
- 47 new people inserted; 75 of the 122 contributors were already in the people registry and reused (including shorter or fuller stored forms such as Craig G. Bartholomew, Peter Bedford, Trent C. Butler, J. Andrew Dearman, Nili Fox, G. Gilmour, A. Kirk Grayson, Knut M. Heim, T. R. Hobbs, K. A. Kitchen, David Lamb, J. Gordon McConville, Samuel A. Meier, Carol L. Meyers, Alan Ralph Millard, John M. Monson, John Oswalt, J. R. Soza, L. G. Stone, David Toshio Tsumura, H. G. M. Williamson, Albert Wolters, Christopher J. H. Wright, and Randall W. Younker).
- Corrected the misspelled first name on `Peiter W. van der Horst` (`5f170fc3-384f-5f11-a6f9-511134de78f7`) to `Pieter`.
- 0 Gold and Pearls candidates added (per Parker's guidance that OT dictionaries need not be assumed to have fits for the mainly NT focus passages). Near-misses noted for Parker's review: Babylonia, Babylonians; Honor and Shame; Trade and Travel; Women; Zion Traditions; Phoenicia, Phoenicians; Jerusalem.

## Decided

- Parker sent photos on 2026-12-31: "Dictionary of the Old Testament Historical Books".
- Source: Parker's photos of the title page, Contributors list (pp. xxi–xxiii), and Articles Index (p. 1060). Titles and start pages come from the Articles Index; authors come from the bold article titles in the Contributors list. Every contributor article matched an index entry and every index entry matched a contributor (normalizing `&` in contributor bios to `and` as printed in the index, `Tribes of Israel & Land Allotment/Borders` to `Tribes of Israel and Land Allotments/Borders`, and the contributor-list typo `Meggido` to `Megiddo`).
- `page_end` is the next article's start page minus 1, matching the DLNT and DNTB pattern. The last article, "Zion Traditions" (1019), has no following article in the photos, so its `page_end` is NULL.
- `citation_guidance` stays NULL on the book and the articles, matching the sibling IVP dictionaries.
- People inserts look up live rows by name, so contributors already added by parallel dictionary loads were reused. Every statement is idempotent.

## Schema changes

- `20261231133039_library_dec31_dothb_articles.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- The end page of "Zion Traditions" (1019) is unknown without a photo of the page where the back-matter indexes begin.

## Surprises (read these before the next session)

- None.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
