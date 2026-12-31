# 394 — Library: articles of the *Dictionary of New Testament Background*

**Date:** 2026-12-31
**Module:** library, studies
**Tracker session:** ad-hoc library addition

## Built

- Migration `20261231131739_library_dec31_dntb_articles.sql` (applied via Supabase MCP `apply_migration`; DML only).
- The *Dictionary of New Testament Background* book row already existed (`abf8e1af-36ec-4076-a8a0-423fec13f1db`, IVP 2000, ISBN 9780830817801, IVP Bible Dictionary Series). It was not changed.
- 313 articles, with authors and pages. 65 existing titles-only rows were completed (64 exact title matches, plus the Joseph row below), and 248 articles were inserted.
- 319 article-author links in `essay_authors`. Five articles have more than one author, because the Contributors list names the same article under each of them: Apocalypticism (David E. Aune, Craig A. Evans, Timothy J. Geddert); Apocrypha of Moses (Martin G. Abegg Jr., Carol A. Newsom); Rome: Overview (Ruth B. Edwards, Mark Reasoner); Synagogues (Bruce Chilton, Edwin M. Yamauchi); Temple, Jewish (Bruce Chilton, Philip W. Comfort).
- 83 new people. 71 of the 154 contributors were already in the people registry and were reused, including shorter forms of the same name: Richard Bauckham (Richard J. Bauckham), John Kampen (John I. Kampen), Howard Clark Kee (Howard C. Kee), Craig Keener (Craig S. Keener), Colin Kruse (Colin G. Kruse), John McRay (John R. McRay), Brian Rapske (Brian M. Rapske), Mark Reasoner (Mark P. Reasoner), and "Peiter W. van der Horst" (Pieter W. van der Horst; the stored first name is misspelled, and the row was reused rather than duplicated).
- 12 strong-fit articles added as candidates (`study_sources`, `usage = 'candidate'`) on the Gold and Pearls paper (`d402664b-ca63-48fe-8a90-9d2978c643c2`):
  - Head Coverings (442), Pliny the Elder (807) and Vice and Virtue Lists (1252), in "Potential articles: dress, gold & jewels".
  - Travel and Trade (1245) and Rome: Overview (1010), in "Potential articles: Babylon, trade & New Jerusalem".
  - Women in Greco-Roman World and Judaism (1276), Family and Household (353), Marriage (680), Honor and Shame (518), Social Values and Structures (1127), Roman Social Classes (999) and Patronage (766), in "Potential articles: women, households & the letters".

## Decided

- Parker sent photos on 2026-12-31: "Great. Here is the Dictionary of New Testament background too".
- Source: Parker's photos of the Contributors list (pp. xxxi–xxxiv) and the Articles Index (pp. 1327–1328). Titles and start pages come from the Articles Index; authors come from the bold article titles in the Contributors list. Every contributor article matched an index entry and every index entry matched a contributor.
- `page_end` is the next article's start page minus 1, following the DLNT pattern. "Vineyard Text (4Q500)" and "Visions of Amram (4Q543-548)" both start on 1257, so the Vineyard Text ends on 1257. The last article, "Zenon Papyri" (1300), has no following article, and the photos do not show where the indexes begin, so its `page_end` is NULL.
- Titles follow the Articles Index, including printed superscripts: "Isaiah Scrolls (1QIsaiahᵃ, ᵇ)" and "Tale of Bagasraw (Pseudo-Esther) (4Q550ᵃ⁻ᶠ)". The index prints the start page of "Belial, Beliar, Devil, Satan" as 1153; it is stored as 153, which fits between Beatitudes Text (151) and Benefactor (157).
- The existing row "Apocryphon of Joseph (4Q371-372, 539)" is the index article "Apocryphon of Joseph (4Q371-373, 539)". Its title was corrected to the printed 4Q371-373 and its pages filled in. Nothing was deleted.
- 34 earlier titles-only rows are see-references from the preview table of contents (for example "Abba Hilqiah", "Betrothal", "Census"), not articles. They were left as they are, without pages or authors.
- `citation_guidance` stays NULL on the book and the articles, as on the DLNT and the sibling IVP dictionaries.
- Possible fits not added as candidates: Art and Architecture: Greco-Roman; New Jerusalem Texts; Jerusalem; Benefactor; Economics of Palestine; Domestic Religion and Practices; Ruler Cult; Adultery, Divorce; Banquets; Slavery.
- People inserts look up live rows by name, so a contributor already added by the parallel DLNT load was reused. Every insert is guarded by a natural-key check, so a rerun changes nothing.

## Schema changes

- `20261231131739_library_dec31_dntb_articles.sql` — DML only

## New components / patterns added

- None

## Open questions surfaced

- The end page of "Zenon Papyri" is unknown without a photo of the page where the indexes begin.
- The 34 see-reference rows from the earlier partial list are still on the book. Removing them would be a delete, so it needs Parker's OK.

## Surprises (read these before the next session)

- `apply_migration` records its own timestamp as the version, so the repo filename uses `20261231131739`.
- The book page orders articles by `page_start` as text, so "100" sorts before "20". This was already true for other books.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
