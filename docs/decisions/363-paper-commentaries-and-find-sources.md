# 363 — Papers: commentary shelf and "Find sources"

**Date:** 2026-12-10
**Module:** studies (papers)
**Tracker session:** ad-hoc (owner approved the two ideas from the Gold and Pearls paper)

## Why

Building the Gold and Pearls paper showed two blind spots. Commentaries are tied to a Bible book by a coverage tag, not by article titles or the scripture index, so a search that only looked at those two missed nearly all of them. And the commentary shelf only appeared on sermons. The paper screen is already crowded, so both additions are closed by default.

## Built

No database change.

1. **Commentary shelf on papers.** `loadStudyWorkspace` now loads the shelf for papers too, for **every** passage on the paper (all primary `paper_passages` rows, deduped by Bible book), not just the first.
   - On the page it is one closed row: "Commentaries · 1 Timothy · 1 Peter · Revelation · N". Open it and each Bible book is its own closed shelf (the existing `SermonCommentaries`, with a new `compact` flag that drops its own heading).
   - Same rule as sermons: a paper with **Topical** off shows passage shelves; Topical on lets you add a Bible book. A paper with no passage and Topical off shows nothing.
   - The paper page now answers `?/setCommentaryRating` and `?/setCommentaryShelf` (the shelf rows post to them).
2. **Find sources.** A button next to Import sources opens a drawer (bottom sheet on a phone, right side on desktop). It is fetched only when opened from `/studies/find-sources.json?paper_id=…[&q=…]`, so the paper page does not wait on it.
   - Evidence, merged per book or article, best first:
     - **Exact verse**: scripture index row (`search_scripture_refs`, one call per passage) that names a verse inside the paper's passages. Score 100.
     - **Commentary**: Bible-book coverage tag via the same shelf loader (parked ones skipped). 60.
     - **Whole chapter**: index row on a chapter or chapter span while the paper passage is narrower. 35.
     - **Article title** that starts with a topic word. 30.
     - **Outline label** that starts with a topic word. 25.
   - Each extra passage, Bible book, or word adds a little. Owned books only. Article and outline matches skip Literature, Poetry, Drama, Science, Business, and Reference books, and the word must start the word ("dress" does not match "Address").
   - Search words come from the paper's **topic** (stemmed, Bible book names and filler dropped). They show in a box so Parker can retype them.
   - One tap on Add attaches the hit as a candidate through the existing `?/addPaperSource`. Anything already attached (or attached from the drawer) is hidden, with a count.
3. **Compact by design.**
   - Both are closed by default. The drawer shows 8 rows, then "Show 8 more"; the server returns at most 80.
   - Each row is a title, one line, small badges, and a one-line detail that opens when tapped.
   - The drawer does not take focus, so a phone keyboard does not pop up.

Checked at 390 px and 1280 px wide with a mock page (screenshots, not committed).

## Tests

- `find-sources.test.ts`: keywords, word-start matching, exact vs whole chapter, ranking, merging, attached skip, limits.
- `find-sources-loader.test.ts`: the loader against a fake Supabase (exact/chapter marks, parked commentaries, unowned books, literature and mid-word title hits, typed words, empty paper).
- `paper-commentary-shelves.test.ts`: one shelf per Bible book across all passages; no lookup without a passage.

## Left out

- No filter by kind (exact / commentary / title) inside the drawer.
- Add puts the source ungrouped; moving it to a group is the existing selector.
- Systematic-theology panel still uses only the first passage; Find sources covers all of them.
- Essay authors are not shown in the drawer (reference articles are mostly unsigned).
- Topic words only match article titles and outline labels, not whole text.
