# 361 — Bavinck scripture index import

**Date:** 2026-12-10
**Module:** library
**Tracker session:** ad-hoc (systematics capture)

## Built

- `npm run bavinck:import` (`scripts/ocr-index-eval/import-bavinck-index.ts`, `bavinck-index-parse.ts`, `bavinck-index-plan.ts`). Modeled on the Calvin importer; reads the two Logos `.docx` exports with `--docx` twice (OT, NT). Dry run by default, `--apply` writes.
- Applied 2026-12-10 by Parker. 19,262 inserted; live counts per volume match the dry run (v1 2,487 · v2 5,001 · v3 4,820 · v4 6,955). Smoke: 1 Thessalonians 1:5 returns Bavinck on vol 3 p. 505 and vol 4 pp. 43, 459.

## Decided

- **Source is the English Baker combined scripture index**, not the Dutch 4th-edition register that [267](267-systematics-index-sources.md) guessed at. It cites `vol.page` in English pagination, the same shape as Turretin, so no TOC-to-§ step.
- **Passage reading:** a bare number is a chapter, except in single-chapter books (verse of ch. 1). `N–N` is a chapter span. `MT` / `LXX` tags and footnote marks (`2.512n1`) go in `review_note`; they are not review flags.
- **One cross-book line:** 1 Kings `17–2 Kings 13` (vol 1 p. 338) is two flagged rows: 1 Kings 17–22 and 2 Kings 1–13, original text in the note. Applied as a re-run delta on 2026-12-10.
- The hand-seeded 1 Thess 1:9 → vol 4 p. 136 row is in the file, so it stays live as the file's twin (nothing retired).
- 32 hits repeat the same passage and page after normalisation; dropped as in-file duplicates.

## Surprises

- The checklist said Bavinck was "not chosen" and to wait for van Mastricht. Parker supplied the English index, so it went first. van Mastricht is still open.
