# 398 — Library: articles of the *Dictionary of the Old Testament: Wisdom, Poetry & Writings*

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc library addition

## Built

- Migration `20261231132843_library_dec31_dotwpw_articles.sql` (applied via Supabase MCP `apply_migration`; DML only).
- The *Dictionary of the Old Testament Wisdom, Poetry & Writings* book row already existed (`2d7c0db2-fa01-44f3-bf72-b3abc5d069f7`, IVP Academic / Inter-Varsity Press 2008, ISBN 9780830817832, eds. Tremper Longman III and Peter Enns). It was not changed; `citation_guidance` stays NULL.
- 143 articles inserted into `essays`, all with authors and start pages (`page_end` = next article's start page minus 1; last article, "Zion" on p. 936, leaves `page_end` NULL).
- 146 article-author links in `essay_authors`. Three articles have two authors:
  - Law (F. Rachel Magdalene, Bruce Wells)
  - Oral Poetry (Walter E. Brown, Jeffrey J. Rankin)
  - Parallelism (Joel M. LeMon, Brent A. Strawn)
- 48 new people added to `people`. 44 of the 92 contributors were already in the people registry and were reused, including existing name variants: Paul Wayne Ferris Jr. (Paul W. Ferris Jr.), James M. Hamilton Jr. (James M. Hamilton), K. A. Kitchen (Kenneth A. Kitchen), Alan Ralph Millard (Alan R. Millard), Ryan Patrick O'Dowd (Ryan O'Dowd), John Oswalt (John N. Oswalt), George M. Schwab Sr. (George M. Schwab), and Wade Dennis Tucker Jr. (W. Dennis Tucker Jr.).
- 0 Gold and Pearls candidates added (per Parker's guidance that the paper's focus passages are mainly NT/Revelation and OT dictionaries should only add abundantly clear fits).

## Decided

- Parker sent photos on 2026-12-31: "Dictionary of Old Testament Wisdom, Poetry, and Writings".
- Source: Parker's photos of the title page, Contributors list (pp. xxi–xxiv), and Articles Index (p. 967). Titles and start pages come from the Articles Index (authoritative); authors come from the bold article lists in the Contributors bios. Every index article matched at least one contributor and every contributor article matched an index entry.
- Minor title differences between the Contributors list and the authoritative Articles Index were normalized to the Index spelling:
  - Jamie A. Grant: "Kingship Psalms" → "Kingship, Psalms of"; "Wisdom Poems" → "Wisdom Poem"
  - Robert L. Hubbard Jr.: "Kinsman Redeemer and Levirate" → "Kinsman-Redeemer and Levirate"
  - Scot McKnight: "Salvation and Deliverance, Images of" → "Salvation and Deliverance Imagery"
- Printed typo in Contributors bio "Davies, Peter., BD" stored cleanly as Peter Davies.
