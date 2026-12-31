# UI guidelines

Short rules so pages stay clean and usable. Adopted 2026-12-14 ([373](decisions/373-sermon-page-declutter.md), built in [374](decisions/374-ui-kit-and-sermon-declutter.md)). Applies to every route under `src/routes`. The sermon detail page is the reference example.

## Building blocks — use these, don't hand-roll

| Need | Component |
|---|---|
| Page section as a card: `<SectionHeader>` + summary line + header-right slot (primary action, ?, ⋯) + optional always-visible `lead` row + `toolbar` row + body, open state remembered via `storageKey` ([414](decisions/414-studies-in-place-taps-unified-sections.md)) | [`section-card.svelte`](../src/lib/components/section-card.svelte) |
| Section header: title, count or summary, one primary action, ⋯, ? (optionally collapsible, toggle inside the heading); used inside `<SectionCard>` and for sub-sections | [`section-header.svelte`](../src/lib/components/section-header.svelte) |
| View switch in a section toolbar (By verse, Gut feel) | [`segmented-control.svelte`](../src/lib/components/segmented-control.svelte) |
| ⋯ menu for rare actions (items, checkbox items, destructive items, chord hints) | [`overflow-menu.svelte`](../src/lib/components/overflow-menu.svelte) |
| ? help popover; its text is also in the DOM for `aria-describedby` | [`help-tip.svelte`](../src/lib/components/help-tip.svelte) |
| A hotkey whose button lives in a closed menu | [`page-hotkey.svelte`](../src/lib/components/page-hotkey.svelte) |
| Remember a section open or closed on this device | [`persisted-open.svelte.ts`](../src/lib/ui/persisted-open.svelte.ts) |

## Keep it calm

1. **One primary action per section.** Other actions are secondary (outline or link) or live in the section's ⋯ menu.
2. **First screen = what you use every visit.** Setup, import, export and cleanup tools go in ⋯.
3. **Help goes in a ? popover** (`<HelpTip>`). Nothing longer than one line sits permanently under a heading.
4. **Empty states are one line**, or absent when the control already explains itself (placeholder, label).
5. **Same section header everywhere** (`<SectionHeader>`, inside a `<SectionCard>` for page sections): title, count or one-line summary, primary action, ⋯, ?. A tool's own controls go in fixed places: its primary action in the header-right slot, view switches in the toolbar row, quick entry in the lead row.6. **Collapse reference sections by default.** The closed header shows a count or summary; its ⋯ and ? appear once it opens.
7. **Destructive actions** (delete, remove) go in ⋯ and confirm with `<ConfirmDialog>`; never beside the primary action.
8. **Page budget:** count every tappable thing on first load (buttons, links, fields, ⋯ and ?). Over about 15, or any always-on helper sentence, means the page gets a review before it ships. Reference: the sermon page went from 28 controls and 6 helper sentences to 14 and 0.
9. **Say where it goes:** a decision doc that adds a control names the section it sits in and how often it's used (every visit, sometimes, rare, setup).
10. **Taps save in place.** A row or card action (rating, toggle, select) patches the page and never reloads or re-runs the page load; only structural changes (add, import, regroup) refresh, and they keep the reader's scroll place ([414](decisions/414-studies-in-place-taps-unified-sections.md)).

## Keep it accessible

1. Icon-only buttons need `aria-label` in plain words ("Delete sermon", not "Delete"). Checked by the test.
2. Touch targets: 44 px on phones (`min-h-11` / `size-11`), never under 24 px; 36 px (`md:min-h-9`) is fine on desktop. Text-link buttons get padding, not just `text-xs`.
3. A toggle either keeps a fixed label and sets `aria-pressed` / `aria-expanded` / a menu checkbox, or changes its label with no state attribute. Never both.
4. One `<h1>` per page (`<PageHeader>` renders it), then `<h2>` sections, `<h3>` inside. No skipped levels. Section titles are 16 px semibold. Checked by the test.
5. Read-me text uses `text-foreground`; `text-muted-foreground` only for hints. Contrast ≥ 4.5:1 for text under 18 px.
6. Helper text tied to a field uses `aria-describedby` (point it at `<HelpTip id>`).
7. Status messages (copied, saved) go in a `role="status"` region that is always in the DOM; errors use `role="alert"`.
8. Menus (⋯) open with Enter/Space/↓, move with arrows, close with Esc and return focus to the trigger (bits-ui does this). Hotkeys (`.cursor/rules/hotkeys.mdc`) whose button is in a menu are registered with `<PageHotkey>` and shown as a chord hint on the item.
9. Respect `prefers-reduced-motion` (`motion-reduce:transition-none`).

## Checks

- `src/lib/ui-guidelines.test.ts` (runs in `npm run test` / CI) parses every `.svelte` file and fails on an icon-only button with no name, more than one `<h1>` on a route page, or a skipped heading level. Existing offenders go in its allow-lists with a TODO; the lists only shrink.
- Reviewer checklist for any screen change: one primary action per section, rare tools in ⋯, help in ?, one-line empty states, 44 px targets, control budget.
