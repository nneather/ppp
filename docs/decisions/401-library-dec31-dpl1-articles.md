# 401 — Library: articles of the *Dictionary of Paul and His Letters*, 1st ed. (1993)

**Date:** 2026-12-31
**Module:** library, studies
**Tracker session:** ad-hoc library addition

## Built

- Migration `20261231132912_library_dec31_dpl1_articles.sql` (applied via Supabase MCP `apply_migration`; DML only).
- 214 articles added to the existing DPL 1st ed. book row (`49ea390b-fbcb-4113-856d-6e02b411c08e`, IVP 1993, ISBN 9780830817788) as `essays`, with start and end pages. The book had no articles before.
- 216 article-author links in `essay_authors` (every article attributed; 2 co-authored articles: "God" by Donald Guthrie & Ralph P. Martin, and "Righteousness, Righteousness of God" by Manfred T. Brauch & Karen L. Onesti).
- 32 new people. 76 of the 108 contributors were already in the people registry and were reused, including name variants: Brad Blue (Bradley Byron Blue), Nancy Calvert-Koyzis (Nancy L. Calvert), Catherine C. Kroeger (C. C. Kroeger), J. Ramsey Michaels (J. Ramsay Michaels), and Eckhard J. Schnabel (E. J. Schnabel). Donald Guthrie (London Bible College NT scholar) was added as a new person rather than linked to existing Donald C. Guthrie (educational ministries).
- Citation guidance compared against the 209 headings of DPL 2nd ed. (2023, `c1d69b7a-4b80-41ae-afc4-cb500c567096`, already in PPP and verified against IVP's official excerpt PDF `1785-excerpt.pdf`):
  - 167 overlapping articles (133 exact heading matches + 34 clearly same-topic renamed headings): `citation_guidance` left NULL with a caution note naming the 2nd ed. heading.
  - 47 non-overlapping articles (dropped/absent in 2nd ed.): `citation_guidance` NULL, `citation_guidance_note` NULL (fine to use).
  - 0 marked `historic_only` yet: DPL 2nd ed.'s contributor list (pp. xxv–xxx) is not publicly available online and PPP's 2nd ed. essays do not yet have authors linked, so the ~15 same-author revisions mentioned in the 2nd ed. Preface cannot yet be separated from new-author replacements.
- 6 strong-fit articles added as candidates (`study_sources`, `usage = 'candidate'`) on the Gold and Pearls paper (`d402664b-ca63-48fe-8a90-9d2978c643c2`):
  - Virtues and Vices (962, Kruse — dropped from 2nd ed.) and Riches and Poverty (826, Schmidt), in "Potential articles: dress, gold & jewels".
  - Man and Woman (583, Keener), Households and Household Codes (417, Towner), Pastoral Letters (658, Ellis), and Social Setting of Mission Churches (883, Tidball), in "Potential articles: women, households & the letters".

## Decided

- Source: Parker's photos of the List of Contributors (pp. xxvii–xxix) and Articles Index (pp. 1037–1038). Titles and start pages follow the Articles Index (4 minor wording differences in the Contributors list resolved to the index: "Chronology" → "Chronology of Paul", "Law Suit" → "Lawsuit", "Image, Image of God" → "Image of God", "Demons, Exorcism" → "Demons and Exorcism").
- `page_end` is the next article's start page minus 1; the last article, "Wrath, Destruction" (991), has `page_end` NULL.
- Near-misses not added as Gold and Pearls candidates: Weakness (2 Cor apostolic weakness focus), Sexuality, Sexual Ethics (sexual morality rather than adornment/wealth), World, Cosmology (cosmological/apocalyptic focus), Ethics (broad survey), Marriage and Divorce, Adultery and Incest (mainly 1 Cor 7).
- Every insert is guarded by a natural-key check, so a rerun changes nothing. Nothing was deleted.

## Schema changes

- `20261231132912_library_dec31_dpl1_articles.sql` — DML only

## Open questions surfaced

- Photos of DPL 2nd ed. (2023) Contributors pages (pp. xxv–xxx) would allow populating authors on DPL 2nd ed. in PPP, flipping the ~15 same-author revisions on DPL 1st ed. to `historic_only`, and adding 2nd-ed. author names to the remaining caution notes.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
