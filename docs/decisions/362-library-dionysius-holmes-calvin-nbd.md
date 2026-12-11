# 362 — Library: Pseudo-Dionysius, Holmes *Apostolic Fathers*, Calvin McNeill/Battles (LCC 20–21), *New Bible Dictionary* editions

**Date:** 2026-12-10
**Module:** library
**Tracker session:** ad-hoc (owner answers to the 358 copyright-page flags)

## Built

**Data** (applied by the PPP bot):
- `20261211031628_library_dionysius_holmes_calvin_fixes.sql`
- `20261211032147_library_nbd_editions_calvin_lcc.sql`

1. ***Pseudo-Dionysius: The Complete Works*** (`5e8661d6…`). The owner confirmed it's Pseudo-Dionysius, so the Vivekananda ISBN, publisher and year were wrong.
   - Now: trans. Colm Luibheid (translator row added), New York: Paulist Press, 1987, ISBN `9780809128389`, 318 pp.
   - New series *Classics of Western Spirituality* (`CWS`, citation on, unnumbered). New publisher *Paulist Press*.
   - `needs_review` cleared. Rorem, Roques and the introducers are named in the book notes.
   - Contents: 10 rows with start pages from the publisher TOC (Google Books contents / ecampus "Table of Contents provided by Publisher"):
     - Foreword (Rorem) 1, Preface (Roques) 5
     - Introductions: Pelikan 11, Leclercq 25, Froehlich 33
     - Divine Names 47, Mystical Theology 133, Celestial Hierarchy 143, Ecclesiastical Hierarchy 193, Letters 261
2. ***The Apostolic Fathers*** (`01102392…`). Holmes 3rd ed. assumed: Grand Rapids, MI: Baker Academic, 2007, ISBN `9780801034688`.
   - Holmes's role changed from author to **editor**. The title page reads "edited and translated by", but the formatter has no "ed. and trans." form, and a second translator row would print his name twice.
   - `needs_review` stays true: "Assumed 3rd ed. 2007; Parker to confirm edition."
   - Contents: 24 rows with start pages from Baker's own excerpt TOC ("Used by permission"):
     - Introduction, 1–2 Clement, Ignatius intro and 7 letters, Polycarp, Martyrdom, Didache, Barnabas
     - Hermas plus its Visions, Commandments and Parables
     - Diognetus intro, Diognetus, Quadratus, Papias, Traditions of the Elders
   - Ignatius, Polycarp and Papias are credited on their works (new people).
3. **Calvin, *Institutes*, McNeill/Battles** (vol. 1 `d361cec2…`, vol. 2 `a60309ed…`). The earlier 358 load was the Beveridge one-volume book.
   - Battles' chapter titles loaded on the right volume:
     - Vol. 1: 57 rows (3 front-matter pieces, I.1–18, II.1–17, III.1–19)
     - Vol. 2: 26 rows (III.20–25, IV.1–20)
   - Format "Book N, Chapter N: …", matching the Beveridge rows. Source: Books At a Glance's published TOC (6 parts, 2017).
   - Titles only. The only page numbers online are in unauthorized scans, and no legitimate source for McNeill's section headings was found, so none were loaded.
   - Publisher corrected to Philadelphia: Westminster, 1960. The ISBNs are the 1960 Westminster Press set, not the WJK reissue.
4. **LCC 20–21 for the Calvin set.**
   - New nullable columns `series.parent_series_name`, `parent_series_abbreviation` and `parent_series_numbers`. They are set on the set-series *Institutes of the Christian Religion (McNeill/Battles)* to LCC / 20–21.
   - Code: `formatParentSeriesSegment` in `publication.ts` prints the parent series in place of the (citation-off) set-series segment. The loaders' book detail and `BookCitationInput` carry the fields.
   - Note: John Calvin, *Institutes of the Christian Religion*, ed. John T. McNeill, trans. Ford Lewis Battles, LCC 20–21 (Philadelphia: Westminster, 1960), 1:35.
   - Full-set bibliography: Calvin, John. *Institutes of the Christian Religion*. Edited by John T. McNeill. Translated by Ford Lewis Battles. 2 vols. Library of Christian Classics 20–21. Philadelphia: Westminster, 1960.
   - Volume:page notes and the Calvin scripture index are unchanged, because the books keep the set-series.
   - Test: `src/lib/library/turabian/__tests__/calvin-lcc-set.test.ts`.
5. ***New Bible Dictionary***. The owner has both editions. J. D. Douglas's role changed from author to editor on both.
   - `ee5415ca…`: 1st ed., Grand Rapids, MI: Eerdmans, 1962. The ISBN is cleared, because it belonged to the 2nd ed.
   - `c789c3cb…`: *New Bible Dictionary* (the 2nd ed. drops "The"), 2nd ed., Wheaton, IL: Tyndale House, 1982, ISBN `9780842346672`, 1,326 pp.
     - Editors are J. D. Douglas (organizing editor) and Norman Hillyer (revision editor), both stored as `editor`.
     - It replaces the bogus Gale Ecco row data. New publisher *Tyndale House*.
   - `needs_review` cleared on both.

## Decisions

- **Parent series on the series row, not a second `books.series_id`.** One series per book stays the rule. A set-series can declare the numbered series that the whole set belongs to. This keeps `vol:page` notes and the scripture index working.
- **Contents ranges left open (`page_end` null)** where only start pages are published.
- **Battles titles normalized** to the edition's capitalization (Is/Are/Be/Its), which the review site lowercases.

## Open

- The Apostolic Fathers: owner to confirm the edition (2nd ed. 1999 vs 3rd ed. 2007).
- McNeill section headings and Battles page numbers: load from owner photos if wanted.
