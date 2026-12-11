# 361 — Library: ISBE (5 vols) + IVP dictionary article lists

**Date:** 2026-12-10
**Module:** library
**Tracker session:** ad-hoc (owner request: add the International Standard Bible Encyclopedia; look again for IVP dictionary article lists)

## Built

- Migrations `20261211030837` / `…030850` / `…030902` `library_isbe_articles_1–3` (applied to hosted by the PPP bot, then committed). Data only. The load is split in three because one migration call is capped at about 1 MB.
  - New series `ISBE` (*International Standard Bible Encyclopedia*, not cited by abbreviation, like ABD) and **5 volume rows** of *The International Standard Bible Encyclopedia* (Eerdmans, Grand Rapids, MI, 1955; `original_year` 1929; `rev. ed.`; genre Biblical Reference, work type reference work). Editor: James Orr. The title page spells it "Encyclopaedia"; the row uses the modern spelling so search finds it.
  - **6,836 articles** as `essays` rows with volume, **start page and end page**: vol. 1 1,645 (pp. 1–668), vol. 2 1,589 (669–1376), vol. 3 1,397 (1377–2106), vol. 4 1,422 (2107–2820), vol. 5 783 (2821–3159). Pages run continuously across volumes, as in the printed set.
  - **Contributors on 2,430 articles** (about 36%), 148 new people. Names come from the book's own Index of Contributors (vol. 5). The other articles are unsigned in the book, or the scan's signature was too garbled to match safely, so they carry no contributor rather than a guess.
  - Multi-entry headwords that repeat in a volume are numbered ("Atonement (1)", "Atonement (2)"). Cross-reference stubs ("X. See Y.") are not loaded.
- Migration `20261211030321_library_ivp_dictionary_titles.sql`: titles only (no pages, no contributors) for two IVP dictionaries.
  - *Dictionary of the Old Testament: Pentateuch* (2002): **157 articles**, complete.
  - *Dictionary of New Testament Background* (2000): **99 articles, partial** (Abba Hilqiah to Civic Cults); the source cuts the list off there.

## Decided

- ISBE is the 1929 revised edition. The 1955 Eerdmans printing keeps the 1929/1939 pagination, so scan page numbers apply to Parker's set. The scan's page numbers were cross-checked against the printed running heads (69 of 75 sampled heads match in vol. 1; the others had unreadable numbers) and against the Index's own page references (e.g. "Abraham 18 (Boyd)").
- Contributor matching uses a curated roster built from the Index of Contributors (OCR names corrected by hand) and requires both a close surname match and the given-name initial or name. Same-name different people stay separate: existing Herman Bavinck, A. T. Robertson and B. B. Warfield were reused; Charles Hodge (not Caspar Wistar Hodge), C. S. Lewis (not Charles Smith Lewis), M. G. Easton (not Burton Scott Easton), W. G. Lambert, John Webster and the like were left alone and new rows created.
- The IVP lists come from Laridian's public "Preview Book" table of contents (a legitimate publisher-partner preview; no book text). In that preview a full article has a section list under it and a see-reference headword has none, which is why DOTP (157 articles of 568 headwords) is loadable cleanly. DJG 2nd ed., DOTPr, DOTHB, DOTWPW and DLNTD show only a flat list that mixes articles with roughly two-thirds see-references, so they were **not** loaded. DPL 2nd ed. was already loaded from IVP's own excerpt (353).
- Not found anywhere legitimate: DJG 1st ed. (1992) and DPL 1st ed. (1993) article lists.

## Open questions surfaced

- A few ISBE headwords may carry OCR slips (a letter off) or be missing where the scan was too damaged to read the heading; roughly 6,800 of about 7,000+ non-stub entries were captured. Signatures with unreadable surnames were left unsigned.
- Optional follow-up: load the five mixed IVP lists as headword lists (titles only) if see-references are acceptable.

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only, so `gen-types` skipped
