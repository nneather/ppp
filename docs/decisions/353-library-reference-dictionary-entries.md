# 353 — Library reference dictionary entries (ABD + DPL 2nd ed.)

**Date:** 2026-12-10
**Module:** library
**Tracker session:** ad-hoc (owner request: load each reference dictionary's article list as searchable contents)

## Built

- Migration `20261211021417_library_abd_articles.sql` and follow-up `20261211021820_library_abd_articles_see_also_fix.sql` (applied to hosted by the PPP bot, then committed). Data only.
  - **Anchor Bible Dictionary (1992), all 6 volumes:** 4,698 signed articles added as `essays` rows on the right volume, each with its volume page range (`page_start`/`page_end`) and contributor(s) in `essay_authors`. Totals per volume (including the 4 rows that already existed): 1,083 / 652 / 815 / 739 / 801 / 612.
  - Multi-part articles are one row per signed part, titled `Parent: Part` (e.g. `Canon: New Testament`, `Art and Architecture: Persian Art`). The index's `(PERSON)` / `(PLACE)` / `(DEITY)` tags and numbering (`Abdon (PERSON) 1-4`) are kept because they tell same-name entries apart.
  - **928 new people** (ABD contributors not yet in the library); 60 existing people reused after a name-collision review (e.g. Raymond E. Brown, F. F. Bruce, N. T. Wright, Bruce K. Waltke, H. G. M. Williamson).
  - The 4 pre-existing ABD rows were kept as entered. "Abraham" and "Covenant" got their contributors (Millard; Mendenhall and Herion); "Canon" (Sanders) and "Parallelism" (Berlin) already had them.
- Migration `20261211021706_library_dpl2_articles.sql`: **Dictionary of Paul and His Letters, 2nd ed. (2023)**, all 209 article titles with starting page. No contributors (the source does not include the contributor list).

## Decided

- No schema or code change: book pages already list `essays`, and `/library` search matches essay titles and essay-author last names.
- Cross-reference entries ("X. See Y") and unsigned section headers are not loaded; only signed articles.
- Translators (18 ABD credits) are not recorded because `essay_authors.role` only allows `author`.
- Entry lists only (title, page, contributor). No article text.

## Sources

- ABD: Kevin P. Edgecomb, *Anchor Bible Dictionary Index* (article title, volume:page, author), https://www.bombaxo.com/anchor-bible-dictionary-index/
- DPL 2nd ed.: the book's table of contents in IVP's published excerpt, https://www.ivpress.com/Media/Default/Downloads/Excerpts-and-Samples/1785-excerpt.pdf

## Open questions surfaced

- Pre-existing ABD rows cite slightly different pages from the index: "Canon" p. 835 (index: Canon, Hebrew Bible starts 837) and "Covenant" p. 1120 (index: 1:1179–1202). Left as entered.
- No legitimate public article list was found for the other IVP dictionaries (DJG 1st/2nd, DPL 1st, DLNTD, DNTB, DOTP, DOTHB, DOTWPW, DOTPr), NDT, EDT, Westminster (1971), ODCC 3rd, Muller, or EBGLL. Only pirated full-text copies turned up, and those were not used.
- `/library` essay search shows at most 20 hits (`ESSAY_SEARCH_HIT_LIMIT`), so broad words like "God" now cap out. Narrower terms work fine.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only, so `gen-types` skipped

## Addendum (2026-12-10): Encyclopedia of Biblical Greek Language and Linguistics

- Migration `20261211023805_library_ebgll_articles.sql` (applied to hosted, then committed). Data only.
  - **EBGLL (Baker Academic, 2026):** all 278 article titles with starting page, from the book's own "Articles" list (pp. vii–xi) in Baker Academic's published excerpt ("Read a Sample" on the product page): https://cdn-static.supadu.com/baker-academic-us/pdf/Excerpt_9781540961631.pdf
  - Contributors: the excerpt's List of Contributors does not map names to articles, so only "Accentuation and Accent" (James B. Prothro, byline shown in the excerpt) has an author. One new person (Prothro).
  - Supersedes the "no legitimate public list for EBGLL" note above.
