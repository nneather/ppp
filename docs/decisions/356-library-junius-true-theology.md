# 356 — Library: Junius, *A Treatise on True Theology* (not owned)

**Date:** 2026-12-10
**Module:** library
**Tracker session:** ad-hoc (owner request: add as not owned)

## Built

- **Data** (`20261211025547_library_junius_true_theology.sql`, applied by the PPP bot): one book, `owned = false`.
  - *A Treatise on True Theology* / subtitle *With the Life of Franciscus Junius*; Reformation Heritage Books (`publisher_id` 97a8412b…), Grand Rapids, MI, 2014; `original_year` 1594 (Latin *De vera theologia*, Leiden); ISBN `9781601783417` (hardcover); 247 pp. (lii + 247); genre Systematic Theology; monograph; english; unread; no series.
  - New people: Franciscus Junius (author; aliases François du Jon, Franciscus Junius the Elder) and David C. Noe (translator).
  - `personal_notes`: cited pp. 164–165 and the Junius Institute companion link (no URL/citation column exists on `books`).
- **Test:** footnote + bibliography regression in `turabian/__tests__/format.test.ts`.

## Decided

- Hardcover ISBN `9781601783417` (Blackwell's, IxTheo, SCJ review). `9781601783424` in Open Library is a second format of the same edition; not used.
- No study-set member row (Systematic Theology set has empty rules; not-owned add).
- `original_year` set without reprint fields, so the footnote stays a plain 2014 citation (no "repr.").

## Surprises

- `people.aliases` is NOT NULL (use `'{}'`), and `books.title_sort_key` is a generated column — both broke the first apply attempts (rolled back cleanly).
