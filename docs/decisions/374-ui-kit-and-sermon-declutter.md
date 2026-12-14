# 374 — UI kit (section header, ⋯ menu, ? help) and sermon page declutter

**Date:** 2026-12-14
**Module:** platform UI, studies (sermon + paper detail)
**Asked by:** Parker approved Option B from [373](373-sermon-page-declutter.md): "Let's build option B." Also: hide Studies tabs on detail pages, Edit visible, Delete in ⋯.

## PR 1 — building blocks, rules, check

- `section-header.svelte`, `overflow-menu.svelte` (bits-ui DropdownMenu), `help-tip.svelte` (bits-ui Popover), `page-hotkey.svelte`, `#lib/ui/persisted-open.svelte.ts`. 44 px targets on phones, 36 px on desktop; aria names on every trigger; menu keyboard and focus return come from bits-ui.
- [`docs/ui-guidelines.md`](../ui-guidelines.md) adopted and linked from AGENTS.md; components added to `.cursor/rules/components.mdc`.
- `src/lib/ui-guidelines.test.ts`: Svelte-parser check for icon-only buttons with no name, more than one h1 per route page, skipped heading levels. First run over 211 files flagged one file: the Edit pencil on Settings → Ancient texts had no name. Fixed (`aria-label="Edit ancient text"`), so the allow-lists start empty. (373's "about a dozen" was regex noise.)

## PR 2 — shared study panels (sermon and paper pages)

The sermon and paper pages share `study-notes-panel` and `study-sources-panel`, so both get this.

- **Notes:** `<SectionHeader>` with a count, ? help (the long helper line moved there, and the note box points at it with `aria-describedby`), and ⋯ (Group by verse as a menu checkbox, Copy notes, Add a source). The "Notes land here…" empty line is gone. The copy confirmation goes in a status line that is always in the DOM.
- **Commentaries (sermon):** collapsible header, closed by default, summary "1 Timothy · 6" (active only). ? holds the old subtitle; ⋯ holds Show dismissed (n). A single Bible book opens its shelf when the section opens.
- **Systematic theologies (sermon and paper):** collapsible, closed by default, summary "Turretin, Calvin, Bavinck · 82 hits". ? holds the subtitle; ⋯ holds Show dismissed (n).
- Open or closed is remembered on this device (`ppp.studies.section.commentaries` / `.systematics`).
- **Sources:** header with count, ? (bibliography rules), ⋯ (Import sources, New research group, Copy bibliography ⌘B, Download .docx, Include candidates, Section by group, Expand/Collapse all groups). ⌘B stays live through `<PageHotkey>`. Papers keep Find sources as the header's one visible action. The dashed "No sources attached" card is one line. "Show/Hide sources" is now a fixed-label "Source list" disclosure with `aria-expanded`.
- **Accessibility:** inline Show dismissed toggles keep a fixed label with `aria-pressed` (they used to flip text too); note-row Cite/Edit/Delete, the Reading "Clear", ambiguity chips, group chevrons and the systematics sort buttons are 44 px on phones, 36 px on desktop; verse-group headings are 14 px semibold; the floating toasts are visual only and one permanent `role="status"` line speaks for them.
- Checked in a local production build with mock data and headless Chrome: ⋯ opens with focus in the menu, Esc returns focus to ⋯, the collapsible heading reports `aria-expanded`, heading order is h1 → h2.

## PR 3 — page headers, Studies tabs

- Studies tabs are hidden on detail pages (`/studies/papers/[id]`, `/studies/sermons/[id]`, `/studies/sets/[id]`); the Back link does that job.
- Sermon header: Edit stays (⌘E, full width on phones) plus ⋯ with "Delete sermon…". Paper header: Edit plus ⋯ with Mark complete / Restore to researching and "Delete paper…". The red trash icon beside Edit is gone.
- "Sermon notes" / "Paper notes" labels are real `<h2>`s.
- Screenshots (local production build, mock data from the real 1 Timothy 2:1-8 sermon): `/workspace/ppp-shots/sermon-b-desktop.png`, `sermon-b-phone.png`, `sermon-b-desktop-research-open.png`, `sermon-b-sources-menu.png`. The "Could not load tasks" in the Now rail is the mock, not the page.

**Result:** first screen of the sermon page goes from 28 tappable controls and 6 helper sentences to 14 and 0.

## Audit — next screens (not built)

Rated by clutter and gap from the guidelines, from reading the code (counts are buttons in the page file, not on screen).

| Rank | Screen | Gap | What the kit would change | Effort |
|---|---|---|---|---|
| 1 | Library book detail | High (2,600 lines, ~28 buttons, 17 helper lines) | Delete + Refresh from ISBN into the existing ⋯ (OverflowMenu on desktop); SectionHeader with counts for Used in / Bible coverage / Ancient texts / Topics, reference sections collapsed; one Copy citation + ⋯ for short form and bibliography | Medium, 2 PRs |
| 2 | Library list | High (~37 buttons) | New book as the one primary, ⋯ for Add by ISBN / Search inside books / Search passage / Needs review; filters behind "Filters (n)"; bulk bar only after selecting | Medium |
| 3 | Contacts | High (~25 buttons, three tabs) | Import CSV / Apply vCard into ⋯; row actions → Log + ⋯ (Skip, Edit, Delete); section headers with counts | Medium |
| 4 | Weekends | Medium (~13 buttons) | "Paste a year" into ⋯; per-item Edit/Delete into a row ⋯; section header for Next 8 weekends | Small |
| 5 | Library review | Medium-high (~34 buttons, work queue) | Deck tools into ⋯, help text into ?, keep the card's actions | Medium |
| 6 | Projects | Medium | Domain headers via SectionHeader with count + ⋯; filters behind a count. Wait until the in-flight projects work lands | Medium |
| 7 | Postcards | Medium (no PageHeader, 8 helper lines) | PageHeader; steps as section headers; helper lines into ? | Small-medium |
| 8 | Settings → library lists (people, publishers, series, ancient texts) | Medium (11–14 buttons each, row icons) | Row Edit/Delete → row ⋯; helper into ? | Small each |
| 9 | Sermons and Papers lists | Medium-low | Row edit/delete icons → row ⋯; Papers helper sentence into ? | Small |
| 10 | Classwork | Medium-low | Course Edit/Delete into ⋯ (shown twice today) | Small |
| 11 | Sports | Medium-low (long sync/empty sentences) | One-line empty states, sync detail into ? | Small |
| 12 | Tasks | Low | Header helper line into ?; filter toggles as a labelled group | Small |
| 13 | Dashboard | Low | Tile headers on SectionHeader (title, count, link) | Small |
| 14 | Studies overview, Sets, By book | Low | Section headers with counts | Small |
| 15 | Settings index, Invoicing | Low | PageHeader on Settings; nothing urgent on Invoicing | Tiny |

**Recommended next:** 1–4 (book detail, library list, contacts, weekends).

## Schema changes

None.
