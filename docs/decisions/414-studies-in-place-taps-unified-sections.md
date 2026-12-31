# 414 — Studies: source taps save in place, and one section card on paper and sermon pages

**Date:** 2026-12-31
**Module:** studies
**Tracker session:** ad-hoc fix from Parker's iPhone report after [411](411-studies-mobile-scroll-compact-notes.md) (renumbered from 412: 412 and 413 were taken by library PRs #138 and #139 while this was in progress)

Parker (iPhone 15 Pro Max) reported two things on `/studies/papers/[id]`: "When I record a chip, it refreshes the page and I have to rescroll," and the sections all look different. This change fixes both on the paper and sermon detail pages. No schema change.

## Built

### 1. Taps save in place

- **Root cause.** Tapping Key / Maybe / Skip posted `?/setPaperSourceTriage`. On success, `<PaperSourceRow>` called `onSaved()`, which was the panel's `refresh()` → `invalidate('app:classwork:paper:<id>')` (sermons: `app:sermons:sermon:<id>`). That re-runs the **whole** server load. The document never reloads, and the keyed source cards stay mounted. But the load returns **new** streamed promises for `systematics` and `commentaryShelves`, and the page rendered them with `{#await}`. A new promise drops an `{#await}` block back to its pending branch. So Commentaries and Systematic theologies collapsed to a one-line "Loading…" header, unmounted their bodies, and then rebuilt them. Those sections sit **above** the source list, so the page got shorter for a moment. `<main>` (the scroll container since [411](411-studies-mobile-scroll-compact-notes.md)) clamped its `scrollTop` and did not restore it, which is why Parker had to scroll again. iOS Safari has no CSS scroll anchoring to hide this. More state was lost on top:
  - `SystematicsOnPassage` reset By verse and its loaded pointers whenever `blocks` was a new array.
  - The paper Commentaries `<details>` closed again.
  - With Gut feel active, the list re-sorted from fresh data, so the card moved away.
  - Other handlers had the same problem, sometimes twice. In Kit 3, `update({ navigate: false, reset: false })` defaults to `refreshAll: true` ([371](371-sveltekit-3-upgrade.md)). The usage chip, group select, research-group create / rename / delete / reorder, and add source called `update()` (a full `invalidateAll`), and then `onSaved()`, which invalidated again.
- **Fix.**
  1. **`createStudyLive`** (`src/lib/studies/study-live.svelte.ts`). The page creates one live object from `data.sources` / `data.notes` and passes it to `<StudyNotesPanel>` and `<StudySourcesPanel>`. It has three routes:
     - `patchSource(sourceId, patch)` overlays local changes: gut feel, usage, research group, notes text.
     - `markSourceUsed` mirrors the server's usage rules: a note or quote moves candidate → consulted; Cite, Footnote, and Short mark the source cited.
     - `refreshNotes()` refetches only the notes from a new read-only `GET /studies/study-notes.json?parent_kind=&parent_id=`. It uses `loadStudyNotes` under the user's RLS client, and returns 401 without a session and 400 on bad ids.
     - `refreshPage()` is kept for structural changes (add or import a source, research groups, paper / sermon edit). It still invalidates, but inside `keepScrollAnchored`.

     Patches that the loaded data already shows are pruned (`pruneSourcePatches`), and a notes refetch is dropped once newer loaded notes arrive.

  2. **Card actions** handle their own results. None calls `update()` or invalidates, so focus is not moved or reset and `form` is not re-applied. These cover gut feel, the usage chip, Cite / Footnote / Short, the group select, the notes sheet on close, excerpt add / edit / move / delete, note edit / delete / attach / Cite, and the top Notes capture. Gut feel and usage are optimistic and revert with a toast on failure; a sequence counter drops stale responses. The group select shows the new group at once and toasts "Moved to …". The capture line keeps an inline error. **No-JS forms still post** and render the `form` result as before.
  3. **Stable layout** (`reconcileSourceLayout` / `layoutSources` in `src/lib/studies/source-live.ts`). The list remembers its order, the group each card sits under, and which cards Hide Skip hid, so **a tap never moves a card**. A Key under Gut feel, a Skip under Hide Skip, and a group change all stay where they are. The list re-sorts on page load, on a sort or Hide Skip change, or when the **active sort is tapped again** (the ? help says so). Sources that are added or removed in between are slotted in or dropped without moving the others.
  4. **`streamed()`** (`src/lib/ui/streamed.svelte.ts`) replaces the two `{#await}` blocks. It keeps the last resolved value on screen until the new promise settles, then swaps it in place, so the components below get new props instead of being remounted. It is keyed by study id, so moving from one paper to another never shows the previous paper's data.
  5. **`keepScrollAnchored`** (`src/lib/ui/scroll-anchor.ts`). Before a refresh, it records the top of the topmost visible `[data-scroll-anchor]` (source cards and section cards carry it) relative to the scroll container, which is `<main>` in the app shell, found by walking up the DOM. Afterwards it scrolls `<main>` by the difference, once after `tick()` and again a frame later. It never focuses anything, so the browser has no reason to scroll a focused button into view.
  6. `SystematicsOnPassage` resets By verse and loaded pointers only when the hits themselves change (another passage), not when an equal array arrives. Its sort can now be bound from outside.
  7. Research-group and add-source handlers call `update({ …, refreshAll: false })`, then one anchored `refresh()`, instead of invalidating twice.

### 2. One section card

- **`<SectionCard>`** (`src/lib/components/section-card.svelte`) wraps `<SectionHeader>` in a bordered `rounded-xl` card. Every section uses the same layout:
  - **Header row:** chevron, 16 px semibold title, muted count, then a header-right slot holding the section's one primary action, ?, and ⋯, in that order.
  - **Summary:** a full-width line under the header row (`stackSummary`). It can wrap to two lines and is tied to the toggle with `aria-describedby`, so the header tools never squeeze it.
  - **`lead`:** a quick-entry row that stays visible whether the section is open or closed.
  - **`toolbar`:** view controls, as the first row of the open body.
  - **Body:** sits under a top border.
  - **Open state:** `storageKey` remembers it per device in the same `'1'` / `'0'` format as `persistedOpen`, so the existing Commentaries and Systematics keys carry over. `defaultOpen` sets the first visit.
- **`<SegmentedControl>`** (`src/lib/components/segmented-control.svelte`) is the shared view switch: fixed labels, `aria-pressed`, 44 px tall on a phone. It is used for By systematic | By verse and for Author A–Z | Gut feel. Hide Skip sits beside it in the same style.
- **Applied to every section on `/studies/papers/[id]` and `/studies/sermons/[id]`:**
  - **Paper / Sermon notes** (was a gray box): a card, open by default, remembered (`ppp.studies.section.study-notes-text`).
  - **Notes**: a card with the count and "N notes · M quotes" summary. The capture line plus Record is the `lead` row, and the list is the body. It **still opens collapsed on every visit** ([411](411-studies-mobile-scroll-compact-notes.md)), and that state is not remembered.
  - **Commentaries**: the same card on papers and sermons. Before, papers used a bare `<details>` and sermons a `SectionHeader`. It starts closed and is remembered (`ppp.studies.section.commentaries`). The summary is "Books · active count". The ? help and the ⋯ Show dismissed menu (`openWhenSingle`) now also appear on papers. Papers still hide the card when there are no shelves and the paper is not topical.
  - **Systematic theologies**: a card with summary, ?, and ⋯. The By systematic | By verse switch moved from inside the list to the card's toolbar row. It starts closed and is remembered.
  - **Sources**: a card with the count, the summary "Working · Cited · Not yet" (now always shown, not only when notes exist), Find sources (papers) / ? / ⋯ in the header slot, which stays visible while collapsed (`toolsWhenClosed`), and the sort switch plus Hide Skip in the toolbar row. Open state is remembered (`ppp.studies.section.sources`). On the first visit it is open when the study has no notes, as before. The separate "Source list" chevron row is gone; the card header is the toggle.
  - **Research groups and Ungrouped** inside Sources use the same `SectionHeader` at level 3: chevron, name, count. The five icon buttons on a group header (Save as set, Move up, Move down, Rename, Delete) moved into one ⋯ menu ("More actions for group …"), and Delete group still confirms. The per-paper open state is unchanged (`ppp.studies.sections.*`).
- Spacing is one `mt-4` between cards (Notes keeps `mt-6` under the page header). Card padding is `px-3` on a phone and `px-4` from `md`.

## Decided

- **Patch locally rather than invalidate, and freeze layout rather than re-sort.** Rejected: keeping the invalidation and only restoring `scrollTop`. That would still remount the streamed sections, reset By verse, move cards under Gut feel, and send the heavy systematics and commentary queries again on every chip tap.
- **The notes refetch is a new GET endpoint, not a narrower `depends` key.** A server `load` re-runs as a whole whatever key is invalidated, so splitting it would mean a universal load. That is a larger change. The endpoint is read-only and goes through the same RLS client and session check as the page.
- **A group change does not move the card until the next layout.** That keeps "a tap never moves a card" without exceptions. The toast says where it went, and the bibliography and Section by group already use the new group.
- **Notes stays collapsed on load and is not remembered**, as decided in 411. Remembering it was not clearly better, because the capture line is visible while closed.
- **Sources' Find sources, ?, and ⋯ stay visible while collapsed.** Find sources is used every visit and was always visible before. Other sections follow guideline 6 and show their tools only when open.
- **The summary sits on its own line.** Inline, the Sources summary truncated to "Working 8 · Cit…" at 430 px beside Find sources.

## Schema changes

- None.

## New components / patterns added

- `src/lib/components/section-card.svelte` — the page-section card (header, summary line, `actions` / `lead` / `toolbar` / body, remembered open state, `hasBody`).
- `src/lib/components/segmented-control.svelte` — view switch for section toolbars.
- `src/lib/components/section-header.svelte` — new `stackSummary` and `toolsWhenClosed` props. The defaults are unchanged for other callers, though the tools now sit in one `gap-1` group.
- `src/lib/ui/persisted-open.svelte.ts` — `readPersistedOpen` / `writePersistedOpen` exported (`persistedOpen` unchanged).
- `src/lib/ui/streamed.svelte.ts` — `streamed(getPromise, getKey)` for streamed load data without the pending flash.
- `src/lib/ui/scroll-anchor.ts` — `keepScrollAnchored`, `captureScrollAnchor` / `restoreScrollAnchor`, `findScrollContainer`, the pure `chooseAnchorIndex` / `scrollCorrection`, and `SCROLL_ANCHOR_ATTR`; tests `scroll-anchor.test.ts`.
- `src/lib/studies/source-live.ts` — source patches (`applySourcePatches`, `withSourcePatch`, `withoutSourcePatchFields`, `pruneSourcePatches`, `usageAfterNote` / `usageAfterCite`) and the stable layout (`freshSourceLayout`, `reconcileSourceLayout`, `layoutSources`); tests `__tests__/source-live.test.ts` (12).
- `src/lib/studies/study-live.svelte.ts` — `createStudyLive` / `StudyLive`.
- `src/routes/studies/study-notes.json/+server.ts` — notes for one paper or sermon.
- Pattern: **an in-place card action never calls `update()`**. Patch the live object, revert and toast on failure, and keep the no-JS `form` path.

## Verification

- **Type check: 0 errors.** In this agent worktree, `npm run check` reports about 993 errors on unchanged `main`. They are all `Cannot find module './$types'`, because `node_modules` is a symlink to the main checkout, so the generated `rootDirs` point at `../ppp`. A temporary `tsconfig.agent.json` with `rootDirs: [".", "./.svelte-kit/types"]` (not committed) gives **0 errors** and 332 warnings, below the 333 baseline. The warnings are the existing `use:` / `{@const}` deprecations, and this change adds none.
- **Unit tests: 136 files / 1262 tests pass**, including `ui-guidelines.test.ts`, with a temporary vitest config that skips the SvelteKit env plugin (no `.env` in the sandbox; same approach as 411). 15 tests are new.
- **Build passes** (`vite build`, with dummy non-secret `PUBLIC_SUPABASE_*` set on `process.env` by a temporary config; no `.env` was written).
- **Headless Chrome at 430×932 with an iPhone UA.** This ran against a **temporary preview route** (not committed) that renders the real `<StudyNotesPanel>` and `<StudySourcesPanel>` inside the real app shell, with 25 fake sources, streamed fake systematics and commentaries, and stub actions that return success after 250 ms. The real pages need a signed-in Supabase session, and nothing touched the database. The dev server needed a temporary `cookie` alias because of the symlinked `node_modules`. Results:
  - Gut feel on, the 15th card scrolled to y = 300 with Cite open. Tapping **Key**: no document reload (window marker kept), **no load re-run** (load counter unchanged), `<main>.scrollTop` unchanged (2761 → 2761), card top unchanged (300 → 300), order unchanged, Cite still open, chip pressed. Usage chip: Consulted → Cited in place. Tapping Gut feel again moved the card to the top, and Cite was still open.
  - Group change on a card with Cite open: card top and scroll unchanged, select shows the new group, toast "Moved to Secondary literature".
  - Full refresh (structural path, `invalidate` + anchor): the load ran once, **no "Loading…" text appeared** (polled every 20 ms), scroll and card position unchanged, By verse and the Gut feel order kept.
  - Note capture: the line cleared and the page stayed put. In the preview the notes endpoint answers 401 (no session), so this exercised the fallback to an anchored full refresh.
  - Page reload: remembered open states restored (Systematic theologies and Sources open, Commentaries closed); Notes collapsed.
  - No horizontal overflow at 430 px (`scrollWidth` 430 = `clientWidth`). Screenshots were checked for the unified headers, summaries, the toolbar row, and the group ⋯ menus.
- **Not tested:** the real pages with real data, the real notes endpoint with a session, a real iPhone or Safari (WebKit), the installed PWA, VoiceOver, and the no-JS form fallback. **Parker to check on the iPhone 15 Pro Max**, in Safari and the PWA:
  1. Scroll deep into Sources and tap Key / Maybe / Skip, the usage chip, and Footnote. Nothing should jump, and an open Cite stays open.
  2. With Gut feel on, a newly Key card stays put; tap Gut feel again to re-sort.
  3. Add, edit, move, and delete an excerpt, and edit a note. The list updates without a jump.
  4. Close the notes sheet after typing.
  5. Open Systematic theologies, choose By verse, then add a source with Find sources. By verse stays, and nothing flashes "Loading…".
  6. Check that every section looks like one family, and that open/closed is remembered after reopening the page.

## Open questions surfaced

- Should a group change file the card under its new group right away? Today it waits for the next layout.
- Paper Commentaries now has the ? help and the ⋯ Show dismissed toggle, like sermons. Keep it there?

## Surprises (read these before the next session)

- Kit 3 `update()` defaults to `refreshAll: true`. Any enhance callback that calls `update({ navigate: false, reset: false })` and then invalidates runs the load twice.
- `{#await data.promise}` shows its pending branch again on every invalidation. For streamed sections that should stay put, use `streamed()`.
- In a worktree with `node_modules` symlinked to the main checkout, svelte-check's `./$types` resolution and the dev server's `cookie` import (Kit's nested 0.7.2 instead of the hoisted 1.1.1) break. Neither is a code problem.

## Carry-forward updates

- [x] components.mdc updated (`SectionCard`, `SegmentedControl`, `SectionHeader` props, `streamed`, `scroll-anchor`, studies live helpers)
- [x] AGENTS.md studies helpers and in-place pattern updated
- [x] docs/ui-guidelines.md building blocks table updated
- [x] new env vars documented (none)
- [ ] high-risk review: not required (no migrations, send paths, or auth changes); the new GET endpoint is read-only behind the session check and RLS. The commit is over 400 lines, so a read-only review pass is due before merge.
