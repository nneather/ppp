# 407 — Library: authors of the *Dictionary of Paul and His Letters*, 2nd ed. (2023), and DPL 1st ed. citation guidance

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc library addition

## Built

- Migration `20261231142949_library_dec31_dpl2_authors.sql` (applied via Supabase MCP `apply_migration`; DML only).
- 214 article-author links on the 209 DPL 2nd ed. articles (`c1d69b7a-4b80-41ae-afc4-cb500c567096`). Every article now has an author. Five articles have two authors:
  - Ascension: Becky Castle Miller and Cherith Fee Nordling
  - Colossians, Letter to the: Allan R. Bevere and John Frederick
  - Hermeneutics/ Interpreting Paul: Jeannine K. Brown and Nickolas A. Fox
  - Knowledge And Mind: Dru Johnson and B. G. White
  - Tongues: Craig Keener and Joy Vaughan
- 52 existing people reused, including name variants: John Dickson (John P. Dickson), Judith M. Gundry-Volf (Judith M. Gundry), Wesley Hill (Wesley A. Hill), Craig Keener (Craig S. Keener), and Brian Rapske (Brian M. Rapske). 89 new people added.
- DPL 1st ed. (`49ea390b-fbcb-4113-856d-6e02b411c08e`, 214 articles) citation guidance recomputed with Parker's rule:
  - 16 same or equivalent heading and overlapping author: `citation_guidance = 'historic_only'`, caution note cleared.
  - 151 same or equivalent heading, different author: no label, caution note names the 2nd-edition author(s).
  - 47 no overlap: unchanged.
- Gold and Pearls candidates from DPL 1st ed. were not changed. All 6 remain.

## Decided

- Source: Parker's photos of the DPL 2nd ed. Contributors pages (pp. xxv–xxx). Each bio ends with that person's article titles in bold.
- Downs's bio continues from the left column of xxvi to the top of the right column (Almsgiving and Rewards; Collection for the Saints). Gordley's bio continues from the bottom of xxvi right onto xxvii (Firstborn; Hymns, Hymn Fragments, Confessions).
- Two bold titles differ slightly from the stored headings and were mapped as the same article: "Interpretation: Modern Europe" (Bormann) → "Interpretation: Modern European"; "Cursed, Accursed, Anathema" (Stokes) → "Curse, Accursed, Anathema".
- No bold title lacked a stored heading, and no stored heading lacked an author.
- Gorman's articles are Church; Cruciformity; In Christ. "In Christ" is the title corrected in decision 405.
- Judith M. Gundry on the 2nd ed. Contributors list is the same person as Judith M. Gundry-Volf, author of the 1st ed. "Foreknowledge, Divine". That article is therefore `historic_only`.
- The 2nd ed. preface says fifteen articles were revised or reused from the first edition. Sixteen 1st-edition articles match the same-author rule, because the earlier overlap map treats some renamed headings as equivalent. All sixteen are listed in the report.
- Every insert is guarded by a natural-key check, and author links use `ON CONFLICT DO NOTHING`. Nothing was deleted.

## historic_only (16)

- Circumcision (Thomas R. Schreiner)
- Citizenship, Roman and Heavenly (Mark Reasoner; 2nd ed. "Citizenship")
- Fear, Reverence (Stanley E. Porter)
- Foreknowledge, Divine (Judith M. Gundry-Volf; 2nd ed. Judith M. Gundry)
- Fullness (David S. Lim)
- Healing, Illness (Graham H. Twelftree)
- Itineraries, Travel Plans, Journeys, Apostolic Parousia (Paul R. Trebilco; 2nd ed. "Travel and Itinerary Plans")
- Jesus and Paul (John M. G. Barclay)
- Magic (Clinton E. Arnold)
- Political Systems (Mark Reasoner)
- Prophet, Paul as (Craig A. Evans)
- Rome and Roman Christianity (Mark Reasoner; 2nd ed. "Roman Christianity")
- Satan, Devil (Daniel G. Reid)
- Signs, Wonders, Miracles (Graham H. Twelftree)
- Tentmaking (Paul W. Barnett)
- Triumph (Daniel G. Reid)

## Schema changes

- `20261231142949_library_dec31_dpl2_authors.sql` — DML only

## Open questions surfaced

- None

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML-only — skipped `gen-types`
