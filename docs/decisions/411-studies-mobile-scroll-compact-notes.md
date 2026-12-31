# 411 — Studies: iPhone shell cutoff after the notes sheet, and compact notes

**Date:** 2026-12-31
**Module:** studies (plus the app shell)
**Tracker session:** ad-hoc fix for regressions from [410](410-studies-source-notes-quotes.md) (number provisional — renumber if another 411 lands first)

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

## Decided

- **Fixed shell plus a drift reset, not only a blur.** Blurring before close fixes the main path. But iOS can also drift the document on focus, on rotation, or when returning from the app switcher. The fixed shell makes drift harmless to layout, and the guard clears it for anything still reading `window.scrollY`. Rejected: tracking `visualViewport` to resize the sheet above the keyboard. Without a device to test on, it was too speculative.
- The fixed shell keeps the tab bar a flex footer inside the shell. The rule from 045/061 still holds: the tab bar is not `position: fixed` on a document-scrolling page.
- Quote entries stay in the top panel, folded by source rather than removed. Their copy and search behavior is unchanged, and they still list under each source's Excerpts.
- The panel opens collapsed on every visit; the state is not remembered. The brief asked for it collapsed on load.
- The More/Less toggle is 32 px tall (`min-h-8`), not 44 px. The clamped text itself is also a tap target, and 44 px per note would undo the compaction.

## Schema changes

- None.

## New components / patterns added

- `src/lib/ui/viewport-drift.ts` — `isKeyboardEditable`, `shouldResetDocumentScroll`, `resetDocumentScrollDrift`, `blurFocusedWithin`, `installViewportDriftGuard`; unit tests `viewport-drift.test.ts`.
- `src/lib/components/expandable-text.svelte` — clamp + tap to expand.
- `splitStudyNotesForPanel` / `studyNotesSummary` in `src/lib/studies/study-note.ts`; unit tests `__tests__/study-note-panel.test.ts`.
- Pattern: mount a per-row sheet only while it is open, then unmount it after the exit animation.

## Verification

- `npm run check`: 0 errors. Warnings are the existing repo-wide `use:` / `{@const}` deprecations; this change adds none.
- Unit tests: all 132 files / 1219 tests pass, run with a temporary vitest config that skips the SvelteKit env plugin because no `.env` was available in the agent sandbox. `npm run test` and `npm run build` both stop on missing `PUBLIC_SUPABASE_URL` / `PUBLIC_SUPABASE_ANON_KEY` there and need a normal checkout to run.
- Not tested in a browser. The paper page needs a signed-in Supabase session, and no mobile emulator or iPhone was available. **Parker to confirm on the iPhone 15 Pro Max**, in Safari and the installed PWA:
  1. Open a source's notes, type, then tap Done with the keyboard up.
  2. Do the same with Escape (hardware keyboard) and with a tap outside.
  3. Add an excerpt, then Save, and also Cancel, with the keyboard up.
  4. In each case, the tab bar should sit at the bottom and `<main>` should scroll.

## Open questions surfaced

- Should the top Notes panel remember its open state per study, like Excerpts?

## Carry-forward updates

- [x] components.mdc updated (`ExpandableText`, `StudyNoteRow` clamp)
- [x] AGENTS.md mobile app shell note updated
- [x] new env vars documented (none)
- [x] migrations: none
