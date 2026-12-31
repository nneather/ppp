# 402 — Library: articles of the *Dictionary of the Old Testament: Pentateuch*

**Date:** 2026-12-31
**Module:** library, studies
**Tracker session:** ad-hoc library addition

## Built

- Migration `20261231133423_library_dec31_dotpent_articles.sql` (applied via Supabase MCP `apply_migration`; DML only).
- The *Dictionary of the Old Testament Pentateuch* book row already existed (`9b02d3d2-fce5-4a73-a144-d6d2fe4ba782`, IVP 2002). It was not changed. `citation_guidance` stays NULL.
- 158 articles, with authors and pages. The book already had 157 titles-only rows; those were filled with start and end pages. One index article had no row, "Theft and Deprivation of Property" (841), and was inserted.
- 161 article-author links in `essay_authors`. Every article has an author. Three articles have two authors, because the Contributors list names the same article under each of them: Isaac (Sheri L. Klouda, A. Boyd Luter Jr.), Evil (A. Boyd Luter Jr., Katherine L. Squires), and Nations of Canaan (David W. Baker, Philip E. Satterthwaite).
- 32 new people. 54 of the 86 contributors were already in the people registry and were reused, including shorter or different forms of the same name: K. A. Kitchen (Kenneth A. Kitchen), Alan Ralph Millard (Alan Millard), John Oswalt (John N. Oswalt), Philip E. Satterthwaite (Philip Satterthwaite) and J. R. Soza (Joel R. Soza).
- No Gold and Pearls candidates added. Parker said OT dictionaries should not be assumed to have fits unless the link is abundantly clear.

## Decided

- Parker sent photos on 2026-12-31: "Dictionary of the Old Testament Pentateuch".
- Source: Parker's photos of the title page, the Contributors list (pp. xx–xxii) and the Articles Index (p. 954). Titles and start pages come from the Articles Index; authors come from the bold article titles at the end of each contributor bio. Every contributor article matched an index entry and every index entry matched a contributor.
- `page_end` is the next article's start page minus 1. The last article, "Zoology" (914), has no following article in the photos, so its `page_end` is NULL.
- Existing titles were kept as stored. 64 of the earlier rows are in capitals (for example "MANNA"), and "Herem" is stored as "ḤĒREM" (the index prints italic *Herem*). Nothing was renamed or deleted.
- "Nations of Canaan" is listed under both David W. Baker and Philip E. Satterthwaite in the Contributors list, so both are linked.
- Possible fits not added as candidates: Women; Honor and Shame; Wealth and Poverty; Sexuality, Sexual Ethics; Zelophehad, Daughters of; Arts and Crafts.
- People inserts look up live rows by name, so contributors already added by parallel dictionary loads were reused. Every insert is guarded by a natural-key check, so a rerun changes nothing.

## Schema changes

- `20261231133423_library_dec31_dotpent_articles.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- The end page of "Zoology" is unknown without a photo of the page where the indexes begin.
- Whether the capitalized earlier titles and "ḤĒREM" should be changed to the index's printed form.

## Surprises (read these before the next session)

- `apply_migration` records its own timestamp as the version, so the repo filename uses `20261231133423`.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
