# 413 — Library: extend IVP end-page rule to NDT and DPL second editions

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc library correction

## Built

- Migration `20261231183816_library_dec31_ndt_dpl2_end_pages.sql` (applied via Supabase MCP `apply_migration`; DML only).
- Follow-up to [412](412-library-dec31-ivp-end-pages.md), extending the same rule to two more dictionaries: a live article's `page_end` is the start page of the next live article in the same book. If the next article starts on the same page, the article is single-page.
- Rows changed (910 of 1,027 live articles):
  - NDT 2nd ed.: 702 of 818.
    - 656 had `page_end` equal to the next article's start minus 1.
    - 46 were followed by another article starting on the same page, but had a derived end page based on the next strictly later start page minus 1. These are now single-page.
  - DPL 2nd ed.: 208 of 209. All 209 end pages were previously NULL; start pages came from the publisher's table of contents.
- Left unchanged:
  - 114 NDT articles that were followed by another article on the same page and already ended on that page.
  - NDT "Ethiopian Orthodox theology", which has no page number.
  - The last articles: NDT "Zwingli, Huldrych" (984) and DPL 2nd ed. "Wrath, Destruction" (1157), both with NULL end pages.
  - DOT Historical Books "Shechem" (889–892), the cited range kept by default under decision 412.

## Decided

- NDT's derived end pages all use the same end rule as the other IVP dictionaries, including articles that share a start page.
- Blank DPL 2nd ed. end pages are filled from the next article's start page. These end pages are derived estimates; the publisher's start pages are unchanged.

## Schema changes

- `20261231183816_library_dec31_ndt_dpl2_end_pages.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- None

## Surprises (read these before the next session)

- NDT was originally loaded with the next *strictly later* start page minus 1. For the 160 NDT articles followed by another article on the same page, the literal condition `page_end = next start - 1` would have matched none of them, leaving 46 derived ranges longer than the common rule allows.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
