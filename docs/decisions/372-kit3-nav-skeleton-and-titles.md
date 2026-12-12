# 372 — Kit 3 follow-ups: library search reset, tab titles

**Date:** 2026-12-11
**Module:** platform (root layout), routes without titles
**Asked by:** Parker's signed-in smoke test after the SvelteKit 3 upgrade ([371](371-sveltekit-3-upgrade.md)).

## 1. Library search typed text got wiped (real Kit 3 regression)

- **Symptom:** typing in the library search box changed the URL to `?q=Owen`, but the box emptied and the list stayed unfiltered.
- **Cause:** the library writes the URL with `goto(url, { shallow: true, replace: true })` (Kit 2 used `replaceState`). In Kit 3 a shallow goto fires a navigation and briefly sets `navigating`. The root layout swaps the page for the module skeleton whenever `navigating.to` is set, so the library page was unmounted and remounted mid-search. The fresh copy started from the server's unfiltered data and an empty box. It happened on every search, early or not. `navigating` from `$app/state` doesn't expose `shallow` at runtime (3.5.2), so the layout couldn't tell.
- **Fix:** `#lib/nav-skeleton.ts` `skeletonNavTarget(navigating, pathname)` shows the skeleton only when the path changes. Same-path navigations (shallow URL updates, query-string filters such as `/tasks?project=`) keep the page mounted. This also covers every other shallow goto (status changes, filter chips).
- **Verified:** local production build + mock Supabase + headless Chrome: before, the page logged destroy/mount on the shallow goto and the box reset; after, the box keeps "Owen" and the list filters, both typing right after load and after waiting.

## 2. Stale tab title (not Kit 3: pre-existing)

- Pages without `<svelte:head><title>` keep the previous page's title after client-side navigation. Dashboard, Tasks and Projects had none (also the root redirect, Scripture index, Settings → Projects & tasks, Settings → Not owned, the contact-lists redirect), so they showed whatever page came before. Kit 2 behaved the same.
- **Fix:** titles added to all eight. A test now fails if any `+page.svelte` lacks a `<title>`.

## 3. /tasks "No open tasks" (not a bug)

- /tasks lists every MYN zone. Critical Now is empty in prod (0 tasks), so the first section reads "No open tasks in this zone." The 5 Opportunity Now tasks the dashboard rail shows are in the next section. Same query family as the rail (`loadTasks` is a superset of `loadDashboardNowTasks`); verified 5 rendered in the local harness.
