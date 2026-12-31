# 411 — Studies: iPhone shell cutoff, compact notes, cleaner source cards, author sort, and gut-feel triage

**Date:** 2026-12-31
**Module:** studies (plus the app shell)
**Tracker session:** ad-hoc fix for regressions from [410](410-studies-source-notes-quotes.md), then three follow-ups from Parker on the same branch (number provisional — renumber if another 411 lands first)

One PR covers five things: (1) the iPhone shell cutoff after the notes sheet, (2) compact top Notes and clamped notes/excerpts, (3) cleaner, shorter source cards on a phone, (4) sources sorted by author last name, then title, and (5) a Key / Maybe / Skip gut-feel rating on each source with sort and filter controls. It adds one migration.

## Built

- **App shell can no longer ride up the screen.** On iPhone (Safari and the standalone PWA), after using a source's notes sheet on `/studies/papers/[id]`, the whole shell, tab bar included, ended about 58% down the screen. A keyboard-height blank band sat under it, and scrolling broke.
  - **Root cause.** The notes sheet is nearly full height, and its textarea gets focus when it opens. Its caret often sits where the iOS keyboard will cover it. To keep the caret visible, iOS scrolls the *document* (the layout viewport, `window.scrollY`) up by about the keyboard height. `overflow: hidden` on the body does not stop that. Tapping Done while the keyboard is up unmounts the focused textarea before it blurs. bits-ui's body scroll lock then restores the body styles, and Safari does not scroll the document back. The shell was an in-flow `h-dvh` box, so it moved up with the document. Below it was only empty document. Touches on that band, and on the shifted shell, hit the document instead of `<main>`, which is why scrolling broke. Every source row also kept its own notes sheet and excerpt sheet mounted, each adding `pagehide` / `visibilitychange` listeners.
  - **Fix.**
    1. The shell (`src/routes/+layout.svelte`) is now `fixed inset-0` with `data-ppp-shell`. It is pinned to the layout viewport, so a document scroll cannot move it.
    2. `app.css` locks `html` and `body` (`height: 100%`, `overflow: hidden`, `overscroll-behavior: none`) only while a shell is on the page, using `html:has([data-ppp-shell])`. `/login` keeps normal document scrolling. `<main>` gets `overscroll-y-contain`.
    3. A new `src/lib/ui/viewport-drift.ts` adds `installViewportDriftGuard(window)`, installed by the layout when not on `/login`. It listens for `focusout`, `visualViewport` resize, window scroll, `pageshow`, and orientation change. Once no text field has focus, it puts the document back at 0,0. It never scrolls while a field is focused, so it does not fight Safari mid-typing.
    4. Both sheets call `blurFocusedWithin(content)` before closing, so the keyboard goes down while the field still exists. The notes sheet does this on Done, Escape, tap outside, Close without saving, and unmount (navigation). The excerpt sheet does it on Cancel, Save, Escape, tap outside, and the X (`onOpenChange`).
    5. `<PaperSourceRow>` mounts `<StudySourceNotesSheet>` only on open. `<StudySourceExcerpts>` does the same for `<StudySourceExcerptSheet>` and the delete `<ConfirmDialog>`. Each unmounts 400 ms after it closes, once the exit animation is done.
- **Top Notes panel is compact.** `<StudyNotesPanel>` is collapsed on load. Its `SectionHeader` is collapsible and shows the count, plus “N notes · M quotes” when there are quote entries. Quick capture stays visible as one line beside Record. Once text is typed, the box grows to full width and Save appears. A save while the panel is collapsed announces “Note saved” in the status line. When the panel is expanded, plain notes come first (Group by verse still applies to them). Quote entries follow under a **Quotes** heading as one folded, dashed row per source (“Edwards, Dress and Ornamentation · 10 quotes”); each row expands to the entries. Helpers: `splitStudyNotesForPanel` and `studyNotesSummary` in `src/lib/studies/study-note.ts`.
- **Clamped text, tap to expand.** A new `<ExpandableText>` component clamps text to N lines. Tapping the text or More/Less toggles it, and the toggle shows only when the text is actually cut off. Long words and URLs wrap. `<StudyNoteRow>` clamps notes, quotes, and comments to 2 lines. `<StudySourceExcerptCard>` clamps the quote and comment to 3 lines. The source-notes preview on a source row clamps to 4 lines, and tapping it still opens the editor.
- **No sideways overflow on source rows at 375 / 430 px.** The row, meta line, and button rows get `min-w-0`, and long text uses `wrap-anywhere` (titles, author / container / journal, notes preview, excerpt footnote, notes on other studies). The group `<select>` is capped at `min(10rem, 100%)` and truncates. The page / Footnote / Short / Bib row already wrapped. The “Notes on other studies” toggle now has a 44 px tap target, matching Excerpts / Add excerpt.
- **Cleaner source cards** (`<PaperSourceRow>`, paper and sermon pages).
  - **Always on the card:** title, author, book / journal, badges (kind, Not owned, Reading, usage), the gut-feel chips, the notes preview (or Add note), the excerpts, and the plain-notes toggle.
  - **Behind an inline Cite & more disclosure** (the button reads “Cite” below the `sm` breakpoint and “Cite & more” above it): the page input, Footnote / Short / Bib, the research-group select, From set, and Notes on other studies. Opening it expands a tinted panel under the chips. Closing it keeps a typed page.
  - **Tighter spacing.** Card padding is `py-2` instead of `py-2.5`, and gaps are `mt-1.5`. Add note moved from its own 44 px line onto the chips row. Chips and the toggle are 36 px tall on a phone and 28 px from `md` up. Everything wraps, so there is no horizontal overflow at 375–430 px.
- **Author, then title order** (`src/lib/studies/source-sort.ts`, used by `<StudySourcesPanel>` on paper and sermon pages). Sources are sorted before `groupPaperSources` buckets them, so the order holds inside each research group and in Ungrouped. The author is the one the bibliography sorts on (`bibliographySortLastName`): the essay or article author for essays and journal articles, and the first author of a whole book, or its first editor if it has no author. Titles drop leading The / A / An (and German articles) through `titleSortKey`. An unsigned source puts its title in the author slot (Turabian 16.2.2.1). Ties keep load order (`created_at`).
- **Gut-feel triage** on `study_sources.triage_rating`.
  - **Owner view.** Each card has three chips: **Key**, **Maybe**, **Skip**. One tap sets the rating, and tapping the active chip clears it to unrated. The chips are submit buttons on one form posting to `?/setPaperSourceTriage`, so they also work without JS. The card changes at once (optimistic). If the save fails, the chip reverts and a toast shows the error. A sequence counter drops responses from earlier taps.
  - **Non-owner view.** A read-only badge shows when a rating is set.
  - **Skip rows stay visible** but are dimmed: `opacity-60`, a dashed border, and a faint tint, back to full opacity on hover or focus.
  - **Toolbar** above the list (shown when there are 2+ sources or any Skip): **Author A–Z | Gut feel** sort, plus a **Hide Skip (n)** toggle that is off by default. Gut feel orders Key → Maybe → unrated → Skip, then by author, then title, inside each group. Both choices are remembered on the device (`localStorage` `ppp.studies.sources.view`). When Hide Skip empties a group, the group says so.
  - **Server.** `setPaperSourceTriageAction` in `paper-actions.ts`, wired as `setPaperSourceTriage` on `/studies/papers/[id]` and `/studies/sermons/[id]`. It returns 400 on a bad id or rating and 404 when no live row was updated, and it writes only `triage_rating`. `loadStudySourceViews` reads the column into `PaperSourceView.triageRating`. MCP `get_study_sources` now includes `triage_rating`.

## Decided

- **Fixed shell plus a drift reset, not only a blur.** Blurring before close fixes the main path. But iOS can also drift the document on focus, on rotation, or when returning from the app switcher. The fixed shell makes drift harmless to layout, and the guard clears it for anything still reading `window.scrollY`. Rejected: tracking `visualViewport` to resize the sheet above the keyboard. Without a device to test on, it was too speculative.
- The fixed shell keeps the tab bar a flex footer inside the shell. The rule from 045/061 still holds: the tab bar is not `position: fixed` on a document-scrolling page.
- Quote entries stay in the top panel, folded by source rather than removed. Their copy and search behavior is unchanged, and they still list under each source's Excerpts.
- The panel opens collapsed on every visit; the state is not remembered. The brief asked for it collapsed on load.
- The More/Less toggle is 32 px tall (`min-h-8`), not 44 px. The clamped text itself is also a tap target, and 44 px per note would undo the compaction.
- **Triage is its own column, not `usage`.** `usage` (`candidate` / `consulted` / `cited`, [243](243-studies-session-0.md)) records what the paper actually uses. It drives the compiled bibliography, and note-taking and Cite promote it automatically. A gut feel while skimming is a different question. A Key source can still be a candidate, and a cited source can be Skip for the next draft. Triage never changes the bibliography or `usage`.
- **Unsigned sources sort by title in the author slot**, so a BDAG-style unsigned entry files under its title among the signed sources rather than ahead of all of them. The compiled bibliography's own sort (`paper-bibliography.ts`) is unchanged.
- **No drag reorder.** `study_sources.sort_order` (from classwork, `default 0`) is selected by the loader but has never set display order. Rows load by `created_at`, the app never writes the column, and there is no drag UI for sources. Only some Dec 31 data migrations insert explicit values. Display order is now computed, so nothing that existed is affected. Research-group order (`study_research_groups.sort_order`, moved with the up and down buttons) is unchanged.
- Hide Skip is off by default, so a Skip rating never makes a source vanish without a second choice.
- Sort and filter are remembered per device, not per study, so one choice carries across papers and sermons.

## Schema changes

- `supabase/migrations/20261231180000_study_sources_triage_rating.sql` (additive, idempotent): `alter table public.study_sources add column if not exists triage_rating text` plus `study_sources_triage_rating_check` (`triage_rating is null or triage_rating in ('key', 'maybe', 'skip')`), with a column comment. It changes no data. The existing `trg_audit_paper_sources` (`write_audit_log`) row trigger records rating changes. RLS is unchanged: the `study_sources` write policy is already owner-only.

## New components / patterns added

- `src/lib/ui/viewport-drift.ts` — `isKeyboardEditable`, `shouldResetDocumentScroll`, `resetDocumentScrollDrift`, `blurFocusedWithin`, `installViewportDriftGuard`; unit tests `viewport-drift.test.ts`.
- `src/lib/components/expandable-text.svelte` — clamp + tap to expand.
- `splitStudyNotesForPanel` / `studyNotesSummary` in `src/lib/studies/study-note.ts`; unit tests `__tests__/study-note-panel.test.ts`.
- Pattern: mount a per-row sheet only while it is open, then unmount it after the exit animation.
- `src/lib/studies/source-triage.ts` — `STUDY_TRIAGE_RATINGS`, `STUDY_TRIAGE_LABELS`, `parseStudyTriageRating`, `readStudyTriageInput`, `toggleStudyTriage`, `studyTriageRank`; tests `__tests__/source-triage.test.ts`.
- `src/lib/studies/source-sort.ts` — `studySourceSortKey`, `sortStudySources(sources, 'author' | 'triage')`, `filterStudySources(sources, { hideSkip })`; tests `__tests__/source-sort.test.ts` (books with an author, editor-only books, essays vs. the volume editor, articles, unsigned sources, The / A / An, stability, per-group order, gut-feel order, hide Skip).
- Pattern: an inline “Cite & more” disclosure for secondary per-row tools on a phone.

## Verification

- `npm run check`: 0 errors. Warnings are the existing repo-wide `use:` / `{@const}` deprecations; this change adds none.
- Unit tests: all 134 files / 1245 tests pass (26 new for sort and triage), run with a temporary vitest config that skips the SvelteKit env plugin because no `.env` was available in the agent sandbox. `npm run test` and `npm run build` both stop on missing `PUBLIC_SUPABASE_URL` / `PUBLIC_SUPABASE_ANON_KEY` there and need a normal checkout to run.
- Not tested in a browser. The paper page needs a signed-in Supabase session, and no mobile emulator or iPhone was available. **Parker to confirm on the iPhone 15 Pro Max**, in Safari and the installed PWA:
  1. Open a source's notes, type, then tap Done with the keyboard up.
  2. Do the same with Escape (hardware keyboard) and with a tap outside.
  3. Add an excerpt, then Save, and also Cancel, with the keyboard up.
  4. In each case, the tab bar should sit at the bottom and `<main>` should scroll.
  5. Source cards at 375–430 px: no sideways scroll; Cite opens and closes inline; Key / Maybe / Skip save and survive a reload; tapping the active chip clears it; Skip rows dim; Gut feel and Hide Skip reorder and filter inside each group.
- The migration must be applied to the hosted project before the triage chips can save. Until then the loader's `select` will fail on the missing column, so apply it before or with the deploy.

## Open questions surfaced

- Should the top Notes panel remember its open state per study, like Excerpts?
- Should Hide Skip also leave Skip sources out of “Include candidates” bibliography exports? For now, triage never touches the bibliography.

## Carry-forward updates

- [x] components.mdc updated (`ExpandableText`, `StudyNoteRow` clamp, `PaperSourceRow` Cite & more + triage chips, `StudySourcesPanel` sort/filter)
- [x] AGENTS.md mobile app shell note and studies helpers (`source-triage.ts`, `source-sort.ts`, `setPaperSourceTriageAction`) updated
- [x] new env vars documented (none)
- [x] migrations: `20261231180000_study_sources_triage_rating.sql`; `src/lib/types/database.ts` updated by hand to match
