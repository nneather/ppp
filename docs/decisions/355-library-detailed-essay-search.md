# 355 — Library: books-only main search + detailed "search inside books"

**Date:** 2026-12-10
**Module:** library
**Tracker session:** ad-hoc (owner request: separate quick book search from academic article search)

## Built

- **Main `/library` search is books-only again** (title, subtitle, author/editor, series — unchanged book FTS). The "Articles in volumes" block that listed up to 20 contents hits above the books is gone. When the query also matches contents rows, a one-line hint appears: "N articles also match — search inside books →", linking to the detailed search with the same query. Cost: one cheap count call (`countEssayMatches`) on the first page of a keyword search.
- **New `/library/search` ("Search inside books")**, also a button on the library header:
  - Searches `essays` rows by **title** and **contributor name**. Every word typed has to match the title or a contributor (so "collins scrolls" works).
  - Filters: contributor, series (only series that have contents rows, with counts), type (dictionary/reference article, Harvard Classics work, essay or chapter), and an optional single-book scope (`?book_id=`, shown as a removable chip).
  - Each hit shows title, contributors (authors, then `trans.` translators), book + volume, page range and a type tag, linking to `/library/books/{id}#essay-{id}`.
  - Paginated 50 per page, with the total count. No 20-result cap. Plain GET form, so the URL is the state (shareable, back/forward work).
- **Database (additive, migration `20261211023813_library_search_essays.sql`):** `search_essays(...)` and `essay_series_options()` SQL functions (SECURITY INVOKER, so the existing essays / essay_authors / people / books RLS policies still decide what a caller sees; execute granted to `authenticated` only), plus indexes: `essays(parent_book_id)` (live rows), trigram index on `essays.essay_title`, and `essay_authors(person_id)`.
- **Type** is derived, not stored: series abbreviation `HC` → Harvard Classics; `work_type = reference_work` or genre Biblical Reference / Reference / Greek Language Tools → reference article; everything else → essay.
- **Data fixes** (migration `20261211023432_library_abd_edt_data_fixes.sql`): ABD vol. 1 "Canon" is now "Canon: Hebrew Bible", pp. 837–852; "Covenant" pp. 1179–1202 (the index rows for these two had been skipped on load, so there was nothing to merge). EDT set to 3rd ed., 2017, Baker Academic, Grand Rapids; Walter A. Elwell added as second editor beside Daniel J. Treier.

## Decided

- `loadEssaySearchHits` stays for the Studies source picker (`study-workspace.ts`); only `/library` stopped using it.
- Unowned books are hidden by default, same as before (`?include_unowned=true` shows them).
- Search is `ILIKE` over ~6.5k rows with a trigram index; no full-text ranking. Exact title, then title-prefix matches sort first, then books in title order.

## Tests

- `src/lib/library/__tests__/essay-search.test.ts`: URL parsing, href round-trip, page / contributor / range formatting, and the RPC wrappers (mocked client).

## Carry-forward updates

- [x] Decision + PLAN.md
- [x] DML + functions only, no table changes, so `gen-types` skipped
