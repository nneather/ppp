# 392 — Library: articles of the *Dictionary of the Later New Testament & Its Developments*

**Date:** 2026-12-31
**Module:** library, studies
**Tracker session:** ad-hoc library addition

## Built

- Migration `20261231130022_library_dec31_dlnt_articles.sql` (applied via Supabase MCP `apply_migration`; DML only).
- 232 articles added to the existing DLNT book row (`e2229586-36a5-48c5-8b4d-aad2b7b874b2`, IVP 1997, ISBN 9780830817795) as `essays`, with start and end pages. The book had no articles before.
- 233 article-author links in `essay_authors`. "Hymns, Songs" has two authors: Sharon Clark Pearson and Julie L. Wu.
- 65 new people. 55 of the 120 contributors were already in the people registry and were reused, including name variants: Brad Blue (Bradley B. Blue), L. D. Hurst (Lincoln D. Hurst), Larry W. Hurtado (L. W. Hurtado), David J. Williams (David John Williams) and Ben Witherington III.
- 9 strong-fit articles added as candidates (`study_sources`, `usage = 'candidate'`) on the Gold and Pearls paper (`d402664b-ca63-48fe-8a90-9d2978c643c2`):
  - Virtues and Vices (1190) and Riches and Poverty (1051), in "Potential articles: dress, gold & jewels".
  - Babylon (111), Jerusalem, Zion, Holy City (561) and Revelation, Book of (1025), in "Potential articles: Babylon, trade & New Jerusalem".
  - Woman and Man (1205), Women in the Early Church (1215) and Household Codes (513), in "Potential articles: women, households & the letters".
  - 1 Peter (914), in "Commentaries: 1 Peter".

## Decided

- Parker asked on 2026-12-31: "Are you able to read this well enough to add articles for the Dictionary of the Later Mew Testament and its Developments to ppp, then to consider if any would be good fits?"
- Source: Parker's photos of the Contributors list (pp. xxvii–xxx) and the Articles Index (pp. 1288–1289). Titles and start pages come from the Articles Index; authors come from the Contributors list. Every contributor article matched an index entry and every index entry matched a contributor.
- `page_end` is the next article's start page minus 1, following the brief. An article that ends partway down a page therefore shares its end page with the next article. The last article, "Wrath, Destruction" (1238), has no following article in the photos, so its `page_end` is NULL.
- Titles follow the Articles Index. Two contributor spellings differ only in wording: "Didache" is stored as "Didache, The", and "Preaching from Acts, General Epistles and Revelation" as "Preaching from Acts, General Epistles, Revelation".
- "Thomas, Gospel of" (1175) is printed in italics in the index, like the other early-writing titles ("Barnabas, Epistle of", "Peter, Gospel of"). It is a real article by Craig A. Evans, listed at the top of p. xxviii.
- The book row already existed and was not changed. `citation_guidance` stays NULL on the book and the articles, as on the sibling IVP dictionaries.
- Possible fits not added as candidates: Household, Family; Social Setting of Early Non-Pauline Christianity; Old Testament in Revelation; Heaven, New Heaven; Pride and Humility; Religions, Greco-Roman; Roman Empire, Christians and the; Marriage, Divorce, Adultery; Pastoral Theology; Sexuality, Sexual Ethics; Slave, Slavery.
- Every insert is guarded by a natural-key check, so a rerun changes nothing. Nothing was deleted.

## Schema changes

- `20261231130022_library_dec31_dlnt_articles.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- The end page of "Wrath, Destruction" is unknown without a photo of the last page of the dictionary.

## Surprises (read these before the next session)

- `apply_migration` records its own timestamp as the version, so the repo filename uses `20261231130022`.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
