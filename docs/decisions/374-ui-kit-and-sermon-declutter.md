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

## Schema changes

None.
