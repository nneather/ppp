# UI guidelines (DRAFT — proposed in [373](decisions/373-sermon-page-declutter.md), not yet adopted)

Short rules so pages stay clean and usable. Adopt by moving this out of Draft and linking it from AGENTS.md. Applies to every route under `src/routes`.

## Keep it calm

1. **One primary action per section.** Other actions are secondary (outline or link) or live in the section's ⋯ menu.
2. **First screen = what you use every visit.** Setup, import, export and cleanup tools go in ⋯.
3. **Help goes in a "?" popover**, or shows inline only until the first successful use. Nothing longer than one line sits permanently under a heading.
4. **Empty states are one line**, or absent when the control already explains itself (placeholder, label).
5. **Same section header everywhere:** title, count or one-line summary, primary action, ⋯, ?.
6. **Collapse by default** when a section is empty or purely reference. The closed header shows a count or summary (see [299](decisions/299-sermon-commentaries-collapsed.md)).
7. **Destructive actions** (delete, remove) go in ⋯ and confirm with `<ConfirmDialog>`; never beside the primary action.
8. **Page budget:** more than 8 visible controls or 3 helper sentences on first load means the page needs a review before it ships.
9. **Say where it goes:** a decision doc that adds a control names the section it sits in and how often it's used (every visit, sometimes, rare, setup).

## Keep it accessible

1. Icon-only buttons need `aria-label` (in plain words: "Delete sermon", not "Delete").
2. Touch targets: 44 px on phones, never under 24 px. Text-link buttons get padding (`min-h-9` or more), not just `text-xs`.
3. A button either changes its label or sets `aria-pressed` / `aria-expanded`, not both.
4. One `<h1>` per page, then `<h2>` sections, `<h3>` inside. Section titles are 16 px semibold or larger; helper text is never the same size as a heading.
5. Read-me text uses `text-foreground`. `text-muted-foreground` only for hints. Check contrast ≥ 4.5:1 for text under 18 px.
6. Helper text tied to a field uses `aria-describedby`.
7. Status messages go in a permanent `role="status"` region; errors use `role="alert"`.
8. Menus (⋯) open with Enter/Space, close with Esc, return focus to the trigger. Keep hotkeys (`.cursor/rules/hotkeys.mdc`) registered at page level so they work with the menu closed.
9. Respect `prefers-reduced-motion`.

## Checks

- Proposed: `src/lib/ui-guidelines.test.ts` fails on icon-only buttons with no name, multiple `<h1>`, or skipped heading levels, with a shrinking allow-list.
- Reviewer checklist: primary action, ⋯, ?, one-line empty state, 44 px targets, budget.
