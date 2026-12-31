# 384 — Systematics look at every passage on a study

**Date:** 2026-12-30
**Module:** studies / library
**Tracker session:** ad-hoc (owner noticed it on the Gold and Pearls paper)

## Built

- The Systematic theologies section on papers and sermons runs the index lookup for every primary passage. It used to run for the first one only.
- `loadSystematicsForPassages` merges the results into one card per systematic. A hit that covers two passages (a whole-chapter entry) shows once.
- Opening a deferred card and sorting by verse refetch with every passage. `/library/systematics.json` takes repeated `passage=Book|chapter|verse|chapterEnd|verseEnd` params in place of `bible_book`, `chapter`, and so on.
- `parsePassageDisplay` starts a new book when a cluster opens with a book name. "1 Timothy 2:9–10; 1 Peter 3:3–5" used to read as 1 Timothy 1:3–5.

## Decided

- **Book names in verse labels only when the passages span books.** Single-book studies keep the compact `8:14` labels. A card covering several books lists the books, since each row carries its own verse.
- **Verse order is canonical**, then chapter and verse.
- The 150-hit inline limit applies to the merged total.

## Data

- Revelation 21:2 added to `paper_passages` for Gold and Pearls. It was in the display label but not in the saved passages.

## Schema changes

- None.
