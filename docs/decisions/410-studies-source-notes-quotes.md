# 410 — Studies: bigger source notes box and quote entries on study notes

**Date:** 2026-12-31
**Module:** studies
**Tracker session:** ad-hoc studies feature (number provisional — renumber if another 410 lands first)

## Built

- **Source notes box.** The notes on a study source (`study_sources.notes`) now open in a near-full-screen sheet (`<StudySourceNotesSheet>`) instead of a three-line inline textarea. It autosaves 800 ms after typing stops and also saves on blur, Done, Esc, tap-outside, tab hide, and page hide. A status line shows Unsaved / Saving… / Saved / Not saved; on failure, a Retry and Close-without-saving bar replaces the silent loss. Text is stored exactly as typed (no trim, no CRLF rewrite); only an empty or whitespace-only box clears the column. `updatePaperSourceNotes` returns 404 when RLS or a removed source updates nothing, and caps notes at 50,000 characters. Helpers: `src/lib/studies/source-notes.ts`.
- **Quote entries.** A study source can hold ordered entries made of a page, a quote, and Parker's comment. Each entry has copy-ready Turabian **Footnote** and **Short** buttons built from the catalog data. The entry's page replaces the stored span, multi-volume works get `vol:page`, and missing fields are omitted. Both buttons mark the source cited, the same as the row's buttons. The owner can add, edit, move up or down, and delete (confirm) from the source row's Excerpts disclosure (`<StudySourceExcerpts>`, `<StudySourceExcerptCard>`, `<StudySourceExcerptSheet>`). Adding an entry moves a candidate source to consulted, as a reading note does.
- **Storage is `study_notes`, not a new table.** A quote entry is a live `study_notes` row with `source_id` set and a non-blank `quote`. `body` is the comment and may be `''`. `paper_id` / `sermon_id` are copied from the source row, so the parent-xor check holds. Order is `sort_order` (nulls last), then `created_at`. Delete is soft (`deleted_at`). Actions are `createStudySourceExcerpt`, `updateStudySourceExcerpt`, `softDeleteStudySourceExcerpt`, and `moveStudySourceExcerpt` on the paper and sermon routes. They are owner-checked, and RLS is unchanged (`study_notes_write` is owner-only). Server: `src/lib/studies/server/excerpt-actions.ts`; client helpers: `src/lib/studies/source-excerpt.ts`.
- **Existing notes UI shows quotes.** `<StudyNoteRow>` shows the quote as a blockquote, then "My comment:" only when the body is non-blank, so quote-only entries never render an empty line. Editing a quote entry there shows the quote read-only and allows a blank comment. `updateStudyNote` accepts a blank body only when the stored row has a quote and never writes the `quote` column, so the quote cannot be lost from that form. Copy notes writes `“quote” — comment`. Notes on other studies show the quote. Note search (`searchStudyNotes`, MCP `search_study_notes`) matches the body or the quote and returns `quote`. The audit-log label falls back to the quote when the body is blank.
- On a source row, quote entries appear under Excerpts and plain notes stay under "Show N notes". The Notes panel at the top lists both.
- **Turabian short-form fix (applies to every page box).** Essay and multi-volume book short forms keep `vol:page` like the first note (`Edwards, "Dress and Ornamentation," 2:235.`). Commentary parts and numbered series volumes keep the bare page. A typed page that already names the volume (`2:235`) is not doubled.
- Pilot: three entries on the ABD "Dress and Ornamentation" source (`a397c165-…`) on the Gold and Pearls paper (`d402664b-…`), pages 235 / 236 / 236. Only the first has a comment.

## Decided

- **Reuse `study_notes` instead of a `study_source_excerpts` table** (Parker's course change). A quote is a reading note that has a quoted passage, and putting it on `study_notes` keeps one RLS / audit / soft-delete path. It also brings the existing capture, search, copy, and MCP readers for free. Rejected: a separate table, which would duplicate all of that and need its own readers.
- `body` stays `NOT NULL`; quote-only entries store `''`. The check `study_notes_body_not_blank` now passes when the body **or** the quote is non-blank, so plain notes keep the old rule.
- `sort_order` is nullable. Only quote entries set it, and plain notes keep null. New entries take `max(sort_order, count) + 1`, and a move renumbers the source's entries 1..n, which also fixes any nulls.
- The quote is edited only in the excerpt sheet. The general note editor leaves it alone rather than risk overwriting it from a form that does not show it as a field.
- Footnotes are computed on the client from the source's catalog view (`studySourceFootnote` / `studySourceShortForm`). Nothing is stored, so a catalog fix changes every entry's note.
- Placement: Excerpts sits on each source row (used every visit while reading); Add excerpt is a text link beside it; edit, move, and delete are in each entry's ⋯. The notes box opens from the existing pencil icon or the row's note text.

## Schema changes

- `20261231170318_studies_note_quotes.sql` — `study_notes.quote text` and `study_notes.sort_order integer` (nullable, `add column if not exists`); `study_notes_body_not_blank` dropped and re-added as body-or-quote non-blank; `study_notes_source_id_idx` ensured (already exists).
- `20261231170325_studies_note_quotes_pilot.sql` — DML only: three pilot rows with fixed ids. Each inserts only if absent and only if the source exists on the paper; `created_by` is the source's. `study_sources` is not touched.
- `src/lib/types/database.ts` edited by hand in gen-types shape (Row / Insert / Update gain `quote`, `sort_order`). Regenerate after push.

## New components / patterns added

- `src/lib/components/study-source-notes-sheet.svelte` — autosaving full-height notes editor for one study source.
- `src/lib/components/study-source-excerpts.svelte` / `study-source-excerpt-card.svelte` / `study-source-excerpt-sheet.svelte` — quote entries on a source row.
- `src/lib/studies/source-excerpt.ts` — note → entry view, grouping and order, footnote and short form, move helpers.
- `src/lib/studies/source-notes.ts` — verbatim notes value, change test, save-state labels, debounce.

## Open questions surfaced

- The ABD vol. 2 series abbreviation is ABD, so the pilot notes read `Douglas R. Edwards, "Dress and Ornamentation," in ABD, 2:235.`, and the short form is the same.
- Should the note capture line (Towner 215 — …) learn a quote syntax? Not in this change.

## Surprises (read these before the next session)

- An earlier draft added a `study_source_excerpts` table. It was never pushed or applied, and it was dropped from this branch before merge; quote entries live on `study_notes`.

## Carry-forward updates

- [x] components.mdc updated
- [x] AGENTS.md inventory updated
- [x] new env vars documented (none)
- [x] migrations applied to the PPP project (versions match file names); `database.ts` edited by hand in gen-types shape
