# 396 — Library: articles of the *New Dictionary of Theology: Historical and Systematic*, 2nd ed.

**Date:** 2026-12-31
**Module:** library, studies
**Tracker session:** ad-hoc library addition

## Built

- Migration `20261231132244_library_dec31_ndt_articles.sql` (applied via Supabase MCP `apply_migration`; DML only).
- The *New Dictionary of Theology* book row already existed (`4fbce885-675c-4444-bf64-90460b6af543`, subtitle "Historical and Systematic", IVP 2016, ISBN 9780830824557). It was not changed.
- 818 articles, with start pages. No authors and no new people.
- 1 strong-fit article added as a candidate (`study_sources`, `usage = 'candidate'`) on the Gold and Pearls paper (`d402664b-ca63-48fe-8a90-9d2978c643c2`):
  - Poverty and wealth (693), in "Potential articles: dress, gold & jewels".

## Decided

- Parker sent photos on 2026-12-31: "New Dictionary of Theology (2nd edition). It looks like contributors aren’t lined up here, so you may need to do some research (or add in the articles without authors if uncertain)".
- Source: Parker's photos of the Index of articles (pp. 1011–1016). Titles and start pages come from that index.
- The Contributors list (pp. xvii–xxviii) names contributors and their affiliations only. It does not say who wrote which article; NDT signs articles at the end of each entry. A bounded search of public publisher, Google Books and catalog listings did not find a source that clearly pairs an article with its author. Every article is stored without an author, as Parker allowed.
- `page_end` is the next strictly later start page minus 1. The printed index is out of page order in three places: Contextualization (215) is printed before Contextual theologies (213); Covenanters (227) before Covenant theology (225); Logical positivism (528) before Logic in theology (527). Using the next printed entry would give a backwards end page, so the end page uses page order instead. An article that ends mid-page shares that page with the next one.
- "Ethiopian Orthodox theology" is printed in the index with no page number. Its `page_start` and `page_end` are NULL. It sits between Ethics (300) and Eucharist (305), so Ethics ends on 304, which may include the unnumbered Ethiopian article.
- The last article, "Zwingli, Huldrych" (984), has no following article, and the photos do not show where the book ends, so its `page_end` is NULL.
- `citation_guidance` stays NULL on the book and the articles, as on the sibling IVP dictionaries.

## Schema changes

- `20261231132244_library_dec31_ndt_articles.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- Article authors are blank. They could be filled later from the signature at the end of each article, if Parker photographs those pages.
- The page number of "Ethiopian Orthodox theology" is unknown.
- The end page of "Zwingli, Huldrych" is unknown without a photo of the page where the back matter begins.

## Surprises (read these before the next session)

- `apply_migration` records its own timestamp as the version, so the repo filename uses `20261231132244`.
- The book page orders articles by `page_start` as text, so "100" sorts before "20". This was already true for other books.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
