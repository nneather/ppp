# 374 — UI kit (section header, ⋯ menu, ? help) and sermon page declutter

**Date:** 2026-12-14
**Module:** platform UI, studies (sermon + paper detail)
**Asked by:** Parker approved Option B from [373](373-sermon-page-declutter.md): "Let's build option B." Also: hide Studies tabs on detail pages, Edit visible, Delete in ⋯.

## PR 1 — building blocks, rules, check

- `section-header.svelte`, `overflow-menu.svelte` (bits-ui DropdownMenu), `help-tip.svelte` (bits-ui Popover), `page-hotkey.svelte`, `#lib/ui/persisted-open.svelte.ts`. 44 px targets on phones, 36 px on desktop; aria names on every trigger; menu keyboard and focus return come from bits-ui.
- [`docs/ui-guidelines.md`](../ui-guidelines.md) adopted and linked from AGENTS.md; components added to `.cursor/rules/components.mdc`.
- `src/lib/ui-guidelines.test.ts`: Svelte-parser check for icon-only buttons with no name, more than one h1 per route page, skipped heading levels. First run over 211 files flagged one file: the Edit pencil on Settings → Ancient texts had no name. Fixed (`aria-label="Edit ancient text"`), so the allow-lists start empty. (373's "about a dozen" was regex noise.)

## Schema changes

None.
