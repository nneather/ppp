# 373 — Sermon page declutter: proposal and standing UI rules

**Date:** 2026-12-14
**Module:** studies (sermon detail `/studies/sermons/[id]`), platform UI rules
**Status:** APPROVED 2026-12-14 — Parker picked Option B, hide Studies tabs on detail pages, Edit visible, Delete in ⋯. Built in 374 and follow-ups. Corrected count: B shows 14 tappable controls on first load (not ~8; ~8 was main controls only), vs 28 today.
**Asked by:** Parker — "This screen on ppp still feels way too cluttered. Come up with a comprehensive way to make it clean and accessible going forward."

## The answer

- The page is cluttered because it shows **every control and every helper sentence all the time**, and because **nothing says which part matters most**. Roughly 25 controls and 6 helper sentences sit on one screen. About 3 of those controls get used on a normal visit.
- **Recommendation: Option B.** Give every section the same shape (title, count, one main action, a ⋯ menu for the rest, a "?" for help), collapse the research sections behind counts, and turn the rare tools into menu items. Then lock the pattern in with a short rules file and a small automatic check so new features can't undo it.
- Cost: **medium**, about 3 small PRs. Nothing in the database changes.

## 1. Audit — what is on the page, and how often it earns its place

Frequency: **Every** = most visits, **Sometimes**, **Rare** = a few times per sermon, **Setup** = once per sermon or less.

Code: `src/routes/studies/sermons/[id]/+page.svelte`, `study-notes-panel.svelte`, `study-sources-panel.svelte`, `sermon-commentaries.svelte`, `systematics-on-passage.svelte`, `studies-nav.svelte`, `page-header.svelte`.

| Section | Item | Use | Verdict |
|---|---|---|---|
| Top | Studies tabs (Overview, Papers, Sermons, Sets, By book) | Sometimes | Redundant on a detail page: the Back link already returns to the list. Hide on detail pages. |
| Top | Back link | Sometimes | Keep |
| Header | Title, date, church, topic | Every | Keep (this is the page's identity) |
| Header | Edit | Rare | Keep visible, it is the single header action (hotkey ⌘E stays) |
| Header | Delete (red icon) | Rare | Move into ⋯. A destructive icon one tap from Edit is a mis-tap risk |
| Notes | "Add source" link | Sometimes | Duplicates "Add a not-owned book" in Sources. One entry point only |
| Notes | Textarea | **Every** | Keep. This is the page's main job |
| Notes | Helper line ("Enter saves. Record fills…") | Setup | Move to a "?" popover; show inline only until the first note is saved |
| Notes | Save note | Every | Keep (primary) |
| Notes | Record | Sometimes | Keep, secondary style |
| Notes | "Reading X · Clear" | Sometimes | Keep (only appears when relevant) |
| Notes | Newest / By verse, Copy notes | Rare | Into the Notes ⋯ menu (and only when notes exist) |
| Notes | Empty-state sentence | Setup | Remove. The textarea placeholder already says what to do |
| Commentaries | Subtitle line | Setup | Remove (the "?" covers it) |
| Commentaries | Show dismissed (n) | Rare | Into ⋯ |
| Commentaries | Book group of 6 | Every while researching | Keep, closed by default, count in the header |
| Systematics | Subtitle line | Setup | Into "?" |
| Systematics | By systematic / By verse | Sometimes | Keep as a small segmented control, shown only when a section is open |
| Systematics | Cards with hit counts, Attach | Every while researching | Keep |
| Sources | Count in heading | Every | Keep |
| Sources | Import sources, Import a group | Setup | Into ⋯ ("Import…") |
| Sources | Include candidates, Section by group | Rare | Into the Copy/Export submenu as options |
| Sources | Copy bibliography, Download .docx | Setup (end of the sermon) | Into ⋯ → "Bibliography" items; ⌘B keeps working |
| Sources | Long bibliography paragraph | Setup | Into "?" |
| Sources | Collapse all / Expand all | Rare | Into ⋯ |
| Sources | Library search | Every while researching | Keep, this is the Sources primary action |
| Sources | Add a not-owned book | Sometimes | Keep next to search as the one secondary link |
| Sources | New research group | Rare | Into ⋯ |
| Sources | "No sources attached" dashed card with Import button | Setup | One line: "No sources yet. Search the library above." |

Net effect on first screen: from ~25 controls and 6 helper sentences to about 8 controls and 0 sentences.

Earlier decisions to respect: [299](299-sermon-commentaries-collapsed.md) (collapsed cards with the heading always visible), [321](321-library-loans-email-templates.md) (the empty state stays off the page; rare actions live in a more-actions menu), [156](156-book-detail-densify.md) (peeks only when counts > 0), [273](273-outline-topic-dropdowns.md) (collapsed dropdowns), `.cursor/rules/hotkeys.mdc` (every primary action has a ⌘-letter hotkey). Book detail already has a "More book actions" ⋯ sheet (`bookActionsSheetOpen` in `library/books/[id]/+page.svelte`). We reuse that idea instead of inventing a new one.

## 2. Options

### A. Quiet pass (trim only)
Same single column. Move the rare actions into ⋯ menus, hide empty states and helper lines, make the section titles bigger.
- **Good:** fast, low risk, no layout change.
- **Not so good:** sections still all open at once, so the page stays long. Doesn't give a rule for future pages.
- **Effort:** small, 1 PR.

### B. Same-shape sections plus collapse (recommended)
Everything in A, plus one shared section component (`<StudySection>`) used by Notes, Research (Commentaries and Systematics) and Sources:
- Header row: title, count or one-line summary, **one** primary action, **⋯** menu, **?** help.
- Notes open by default. Commentaries, Systematics and Sources closed when empty or when there are no hits, open when there is something to act on. Open or closed is remembered per section.
- Closed header shows what's inside: "Commentaries · 6", "Systematic theologies · Turretin, Calvin, Bavinck".
- Studies tabs hidden on detail pages.
- **Good:** short page on load, nothing hidden that you can't see a count for, and the same pattern works for papers and sets (they share the same panels).
- **Not so good:** one extra tap to open a research section. The ⋯ menu hides things, so they need a search-friendly label (menu items read in plain words, not icons).
- **Effort:** medium, about 3 PRs: (1) `<StudySection>`, `<MoreMenu>` and `<HelpTip>` components plus the rules file and check; (2) sermon page on them; (3) papers and sets reuse.

### C. Write / Research tabs
Split the page into tabs (Notes | Research | Sources), or two panes on a wide screen.
- **Good:** the cleanest first view.
- **Not so good:** the content column is only about 48 rem wide after the sidebar and the Now rail, so two panes won't fit. Tabs hide Notes while you read commentaries, which is the main workflow (read, jot, read). Two tab bars on one page also confuse.
- **Effort:** large, 4+ PRs and a new navigation habit.

**Recommendation: B.** It fixes the clutter you can see, keeps the read-and-jot workflow on one screen, and gives every later page the same recipe.

## 3. Recommended layout (Option B)

~~~text
← Sermons
1 Timothy 2:1-8                                   [ Edit ]  [ ⋯ ]
Nov 15, 2026 · Grandcote Presbyterian                 (⋯ = Delete)

Notes                                                          ⋯ ?
┌───────────────────────────────────────────────┐
│ Towner 215 — or a loose note                  │
└───────────────────────────────────────────────┘
[ Save note ]  [ 🎤 Record ]      (⋯ = By verse, Copy notes)

▸ Commentaries · 6                                   ⋯ ?   (closed)
▸ Systematic theologies · Turretin, Calvin, Bavinck  ⋯ ?   (closed)

Sources (0)                       [ Search the library… ]  ⋯ ?
  No sources yet. Search the library above.   Add a not-owned book
  (⋯ = Import sources, Import a group, New research group, Copy bibliography,
       Download .docx, Include candidates, Section by group, Expand/Collapse all)
~~~

~~~mermaid
flowchart TD
  H[Header: title, date, church, Edit, more] --> N[Notes - open - textarea, Save, Record]
  N --> R[Commentaries - closed with count]
  N --> S[Systematics - closed with summary]
  R --> So[Sources - search is the action, rest in more]
~~~

Design rules the layout follows: one primary action per section, rare things in ⋯, help in "?", empty states one line, same header shape everywhere.

## 4. Accessibility findings (cited)

What is already good: Delete has `aria-label="Delete sermon"` (`+page.svelte:102`); the note textarea has a screen-reader label (`study-notes-panel.svelte`, `sr-only` "Note"); the Studies nav has `aria-label` and `aria-current`; the Sources group chevrons have names and `aria-expanded`; hotkeys use ⌘/Ctrl chords, so typing is never hijacked.

Fix list, most important first:

1. **Tiny tap targets.** Many controls are about 16–24 px tall: the text-xs link buttons "Newest/By verse", "Copy notes", "Add source", "Clear" (`study-notes-panel.svelte`), the note row Cite/Edit/Delete (`study-note-row.svelte:105–125`, `py-1 text-xs`), "New research group" (`study-sources-panel.svelte:~752`), the two checkboxes at `size-3.5` = 14 px (`~679–690`), `size="sm"` buttons at 28 px, and `size="icon"` at 32 px (`button.svelte`). WCAG 2.2 AA needs at least 24 px; phones should get 44 px. Rule: 44 px on touch, never under 24 px.
2. **Section titles are the same size as helper text.** Every `<h2>` is `text-sm font-semibold` (14 px), so the page has no visual outline and the headings don't read as headings. Use one section-title style (16 px semibold).
3. **Toggle buttons that rename themselves *and* announce state.** "Show dismissed (n)" / "Hide dismissed" has `aria-pressed` too (`sermon-commentaries.svelte:191–194`); a screen reader says "Hide dismissed, pressed", which reads backwards. Same for "Show/Hide sources" with `aria-expanded` (`study-sources-panel.svelte:726–729`). Rule: fixed label plus the state attribute, or a changing label with no state attribute, never both. "Newest / By verse" shows no state at all: make it a labelled two-option group.
4. **Helper text isn't tied to its field.** The line under the note box isn't linked with `aria-describedby`, so screen readers skip it. When it moves into the "?" popover, link the popover to the textarea.
5. **Status messages appear and disappear.** The copy confirmation (`role="status"`) is rendered only when it fires; many screen readers miss live regions added to the page at the same moment. Keep one permanent empty `role="status"` region and fill it.
6. **Gray helper text.** `--muted-foreground` is about 4.8:1 on white by my estimate (passes AA's 4.5), but it is used at 12 px and on tinted backgrounds (`bg-muted/30`), where it gets closer to the line. Add a contrast check to the review step and use full `foreground` for anything someone must read.
7. **Heading order is correct** (one `<h1>`, then `<h2>` sections, `<h3>` verse groups) but "Sermon notes" is a styled `<p>` (`+page.svelte:121`), not a heading. Make it a real heading or put it under the header as plain text.
8. **Focus order and keyboard.** DOM order matches the visual order. Two things to keep in the redesign: a ⋯ menu must be reachable by Tab, open with Enter/Space, close with Esc, and return focus to the ⋯ button; and **hotkeys on items inside a closed menu stop working** (a `<Button hotkey>` that isn't mounted can't listen), so ⌘B / ⌘E need to be registered at the page level, not inside the menu.
9. **After Save note**, focus should stay in the textarea so you can type the next one. Verify before changing anything.
10. **Reduced motion:** the chevron rotate is a tiny transition; wrap in `motion-reduce:transition-none`.

I couldn't run a screen reader or measure contrast: this is from reading the code. The first PR should include a pass with browser dev-tools accessibility checks.

## 5. Standing rules and an automatic check

Draft rules are in [`docs/ui-guidelines.md`](../ui-guidelines.md) (marked Draft). Summary:

1. One primary action per section. Everything else is secondary or in ⋯.
2. First screen shows only what you use every visit. Setup and export tools live in ⋯.
3. Helper text goes in a "?" popover, or shows inline only until first use. No sentence longer than one line sits permanently under a heading.
4. Empty states are one line, or absent when the control already explains itself.
5. Every section header has the same shape: title, count or summary, primary, ⋯, ?.
6. Destructive actions never sit next to the primary action; they go in ⋯ and ask for confirmation.
7. Icon-only buttons have a name; touch targets are 44 px (never under 24 px); labels don't flip text and state at once.
8. Page budget: over 8 visible controls or 3 helper sentences on first load means the page gets a review.
9. Any change to a screen that adds a control says in the decision doc where the control sits and how often it's used.

**Optional lightweight check (recommended, small):** one Vitest file, `src/lib/ui-guidelines.test.ts`, built like the page-title test in `nav-skeleton.test.ts`. It parses every `.svelte` file with Svelte's own parser (not regex) and fails when:
- an icon-only `<button>` or `<Button>` has no `aria-label`, `title` or visible text;
- a `<Button size="icon">` has no name;
- a page has more than one `<h1>`, or skips a heading level inside the page file;
- an `<input type="checkbox">` is under `size-4` with no wrapping label of a bigger tap size.
Existing offenders go on a short allow-list that only shrinks. I did not measure how many exist: a quick text scan flagged about a dozen candidates, but it was too rough to trust, so the real parser-based count comes with the PR.

Rules 1–6 and 8 are judgment calls, so they are a short checklist in the PR template rather than a test.

## 6. Decisions I need from Parker

- **Go with Option B?** (Or A if you want it quick, C if you want the big change.)
- **Hide the Studies tabs on a sermon or paper page?** The Back link does the same job. Yes or no.
- **Edit visible, Delete in ⋯.** OK?

## Schema changes

None.

## New components / patterns proposed (not built)

`<StudySection>`, `<MoreMenu>` (reusing the book-detail more-actions pattern), `<HelpTip>`, `src/lib/ui-guidelines.test.ts`.

## Open questions

- Remember open or closed per section on this device only (localStorage, like `reading-now.ts`) or per sermon? Recommendation: this device only.
