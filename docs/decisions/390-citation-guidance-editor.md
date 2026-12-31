# 390 — Citation guidance editor on the book page

**Date:** 2026-12-31
**Module:** library
**Tracker session:** ad-hoc (Parker, Dec 31, 2026: "It might be good to add a small out of the way switch to do it manually in the app too.")

## Built

- Owner-only bottom sheet `citation-guidance-sheet.svelte` to set or clear `citation_guidance` and edit `citation_guidance_note` on a book or one article ([387](387-citation-guidance-isbe.md) columns). Choices: Recommended, Historic use only, Dated: avoid, None. None clears the label and the note. Opens prefilled with the saved values.
- **Book page, three ways in (owner only):**
  - ⋯ (**More book actions**) → **Citation guidance…**. Works on books with no label. The ⋯ button is next to Edit on phones and at the end of the header buttons on desktop.
  - **Edit** link at the right end of the "For new papers:" line, shown when the book already has a label.
  - Same sheet on both.
- **Article list:** a small tag icon button ("Citation guidance for <title>") on each article row, before Edit. One sheet is shared by every row, so long lists (ISBE volumes have about 1,400 articles) add one button per row and no menu per row.
- Server: `?/updateCitationGuidance` on `/library/books/[id]` → `updateCitationGuidanceAction` in `src/lib/library/server/citation-guidance-actions.ts`. 401 signed out; 403 unless `profiles.role = 'owner'` (same gate as `updateBookPersonalFieldsAction`); 400 for an unknown value, bad id, or a note over 2,000 characters; a book edit must be the page's book, an essay edit is filtered by `parent_book_id` = the page's book; live rows only; 0 rows updated → 404. Uses `locals.supabase` (user client), so books/essays RLS still applies.
- After a save the page updates in place (book label from a local override, article row patched in the `essays` list). No `invalidate`, so the article list stays where it was and is not refetched. A later normal reload of the book replaces the local override with the database values.
- Tests: `src/lib/library/server/__tests__/citation-guidance-actions.test.ts` (parse + action: signed out, viewer, no profile, viewer sending a bad value, invalid values, book mismatch, book and essay updates and their filters, None clears both, 404, 500).

## Decided

- **Where it goes:** the ⋯ Book actions sheet (rare, per [ui-guidelines](../ui-guidelines.md)) plus a text **Edit** on the existing guidance line. Not a new card: a book with no label shows nothing new on the page. Used rarely.
- **Per-row icon button and one shared sheet, not an `<OverflowMenu>` on every row:** a dropdown per row on 1,400 rows is heavy, and the row already has Edit/Delete as plain buttons. The icon is 44 px on phones (`max-md:size-11`) and 28 px on desktop. Rows have no row-level click or expand, so the button can't open the row by mistake.
- **Bottom sheet at all widths** (centered, `md:max-w-lg`), the same as the Book actions sheet it opens from. Footer pads for `env(safe-area-inset-bottom)` and the sheet height is capped below `safe-area-inset-top` (household sheet pattern from PR #103). The note is a 16 px (`text-base`) textarea so iOS does not zoom. The first thing focused is a radio button, not the textarea, so the keyboard does not pop up when the sheet opens.
- **Note cap 2,000 characters**, app-side only. The column has no length CHECK; the longest existing note (ISBE, 387) is about 400 characters, so every existing note still saves.
- **None clears both fields** (the server ignores any note sent with None). On an article, None means "follow the book" again; the sheet says so.
- **Owner check runs before validation,** so a viewer gets 403 whatever they send.
- No schema change, no RLS change, no auth change.

## Schema changes

- None.

## New components / patterns added

- `src/lib/components/citation-guidance-sheet.svelte` — owner sheet; exports `CitationGuidanceSaved`.
- `src/lib/library/server/citation-guidance-actions.ts` — `parseCitationGuidanceForm`, `updateCitationGuidanceAction`.
- `src/lib/library/citation-guidance.ts` — `CITATION_GUIDANCE_EDITOR_OPTIONS`, `CITATION_GUIDANCE_NOTE_MAX`.

## Open questions surfaced

- An article with no label of its own does not show the book's label in the row (unchanged from 387). The sheet prefill shows only the article's own value.
- No component test: the repo has no Svelte component test setup (no testing-library or jsdom). The UI was not tried on a phone in this session.

## Surprises (read these before the next session)

- In a fresh worktree with no `.env.local`, `npm run test`, `npm run build`, and the `svelte-kit sync` part of `npm run check` stop on `env_invalid` (`PUBLIC_SUPABASE_URL` / `PUBLIC_SUPABASE_ANON_KEY`). CI sets placeholders in `.github/workflows/ci.yml`.

## Carry-forward updates

- [x] components.mdc updated
- [x] AGENTS.md inventory updated
- [ ] new env vars documented (none)
- [x] PLAN.md
