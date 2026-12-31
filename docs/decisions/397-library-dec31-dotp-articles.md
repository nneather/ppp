# 397 — Library: articles of the *Dictionary of the Old Testament: Prophets*

**Date:** 2026-12-31
**Module:** library, studies
**Tracker session:** ad-hoc library addition

## Built

- Migration `20261231132659_library_dec31_dotp_articles.sql` (applied via Supabase MCP `apply_migration`; DML only).
- 113 articles added to the existing DOTP book row (`00559262-d760-4208-94a2-d50d87ff0194`, IVP 2012, ISBN 9780830817849) as `essays`, with start and end pages. The book had no articles before.
- 114 article-author links in `essay_authors`. Every article has an author. "Prophecy and Psychology" has two authors: Brad D. Strawn and Brent A. Strawn.
- 62 new people. 32 of the 94 contributors were already in the people registry and were reused, including name variants: Paul W. Ferris (Paul Wayne Ferris Jr.), Russell E. Fuller (Russell Fuller), David T. Lamb (David Lamb), Alan R. Millard (Alan Ralph Millard), Douglas Stuart (Douglas K. Stuart) and Al Wolters (Albert Wolters).
- No Gold and Pearls candidates. The paper's focus passages are mainly NT (Revelation), and no article in this OT dictionary is an abundantly clear fit.

## Decided

- Parker sent photos of the title page, the Contributors list (pp. xxiii–xxvi) and the Article Index (p. 966), and asked for the articles to be added with authors, then for Gold and Pearls fits to be considered.
- Titles and start pages come from the Article Index. Authors come from the bold article titles at the end of each contributor bio. Every contributor article matched an index entry and every index entry matched a contributor.
- "Ethics" and "Social-Scientific Approaches" belong to M. Daniel Carroll R. His bio starts at the bottom of the left column of p. xxiii ("Distinguished Professor of Old Testament, Denver Seminary,") and continues at the top of the right column ("Littleton, Colorado: Ethics; Social-Scientific Approaches.").
- `page_end` is the next article's start page minus 1, following the DLNT pattern. The last article, "Zion" (907), has no following article in the photos, so its `page_end` is NULL.
- The book row already existed and was not changed. `citation_guidance` stays NULL on the book and the articles, as on the sibling IVP dictionaries.
- Parker later noted that the Gold and Pearls focus passages are mainly NT (Revelation), and that a candidate should be added only if it is abundantly clear. None was, so none was added. Near-misses, not added: Babylon (53), Zion (907), Wealth and Poverty (835), Women and Female Imagery (847), Social Justice (719), Idols, Idolatry, Gods (351), Honor and Shame (333). Each overlaps a paper theme, but each is an Old Testament treatment and not an abundantly clear fit for the Revelation passages.
- Every insert is guarded by a natural-key check, so a rerun changes nothing. Nothing was deleted.

## Schema changes

- `20261231132659_library_dec31_dotp_articles.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- The end page of "Zion" is unknown without a photo of the last page of the dictionary.

## Surprises (read these before the next session)

- `apply_migration` records its own timestamp as the version, so the repo filename uses `20261231132659`.
- The "DOTP" list in decision 361 is the *Dictionary of the Old Testament: Pentateuch* (`9b02d3d2-fce5-4a73-a144-d6d2fe4ba782`), a different book from this Prophets volume.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
