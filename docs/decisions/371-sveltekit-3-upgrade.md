# 371 — SvelteKit 3 upgrade

**Date:** 2026-12-11
**Module:** platform (all routes)
**Asked by:** Parker — "Go ahead and do the upgrade" (closes Dependabot alerts #116 high, #117 moderate, #96 / #98 low, all fixed only in kit 3.x). Supersedes Dependabot PR #57.

## Versions

| Package | Before | After |
| --- | --- | --- |
| `@sveltejs/kit` | 2.70.4 | 3.5.2 |
| `vite` | 7.3 | 8.4 (rolldown) |
| `@sveltejs/vite-plugin-svelte` | 6.2 | 7.3 |
| `@sveltejs/adapter-auto` | 7.0 | 10.0 (picks adapter-vercel on Vercel) |
| `typescript` | 5.9 | 6.0 |
| `@vite-pwa/sveltekit` | 1.1 | 2.0.6 (`withPwa`) |
| `svelte` | 5.60 | 5.60 (unchanged) |

## What changed

- **Config:** `svelte.config.js` is gone; Kit options live in `vite.config.ts` (passed through `withPwa(...)`, which wraps `sveltekit()`). `tsconfig.json` extends `$app/tsconfig`; `rewriteRelativeImportExtensions` removed.
- **`$lib` → `#lib`** (Node subpath imports in `package.json` `imports`), with explicit `.ts`/`.js` extensions — mechanical, via `npx sv migrate sveltekit-3 --tasks lib-alias`. Other `sv migrate` tasks that reprint `.svelte` files (they moved comments and dropped parentheses) were **not** used; those changes were made by hand.
- **Env:** `$env/*` → `$app/env/public` / `$app/env/private`, declared in `src/env.ts` (public Supabase URL + anon key: required, inlined at build; server secrets: runtime, may be unset — same as before). `$app/environment` → `$app/env`.
- **Types moved:** `SubmitFunction` / `ActionResult` → `$app/forms`; `Handle` / `HandleClientError` → `@sveltejs/kit/hooks`.
- **Navigation:** `goto(..., { keepFocus, noScroll })` → `{ reset: false }` (Kit 3 throws on the old options at runtime); `replaceState:` → `replace:`; `replaceState(url, {})` → `goto(url, { shallow: true, replace: true })`. Shallow navigations now fire nav hooks, so the book editors' unsaved-changes guards and the dashboard status strip skip `shallow` navs.
- **Read-only `page.url`:** copies via `new URL(page.url.href)` / `new URLSearchParams(page.url.search)`; helpers take narrow read-only shapes.
- **Forms stay on the page:** Kit 3 `use:enhance` navigates to the action's URL when it differs from the current URL — which includes any `?/action` on a page with filters in the query string (the action location drops the query), and cross-page actions (dashboard → `/contacts?/…`, `/invoicing/invoices?/generate`). Every enhance callback now calls `update({ navigate: false, … })`, bare `use:enhance` uses `stayOnPage` (`#lib/forms/stay-on-page.ts`). Behaviour matches Kit 2. `update({ invalidateAll })` → `refreshAll`.
- **Server-only dirs:** any `server/` directory is now server-only. `#lib/library/server/url-params.ts` (pure) moved to `#lib/library/url-params.ts`; `project-form-sheet` imports `collectDescendantIds` from `task-views.ts` instead of `projects/server/loaders.ts`.
- **Client `handleError`:** Kit 3 passes every error (incl. `error(404, …)`) to the hook; it now only masks `kind: 'unknown'` errors, so expected messages and statuses still show.
- **Speed Insights:** `@vercel/speed-insights/sveltekit` imports the removed `$app/stores` and crashed hydration at runtime (not caught by check/test/build). Switched to `@vercel/speed-insights/sveltekit-next` (Kit 3 entry).
- **PWA:** `@vite-pwa/sveltekit` 2 builds the service worker itself (`buildSW`) from `src/sw.ts` (renamed from `src/service-worker.ts` so Kit doesn't bundle a second one) to the same `/service-worker.js` URL. Custom `manifestTransforms` keeps `offline.html` as `offline.html` (the default rewrites it to `offline`, breaking the offline fallback). `globStrict: false` (plugin adds prerendered/webmanifest globs PPP doesn't have). `updateServiceWorker()` takes no argument. The Vite 7 closeBundle patch is deleted (v2 runs the SW build in the adapter step).
- **Removed** `build.rollupOptions.output.manualChunks` (supabase / lucide): Kit 3 + rolldown own code splitting and ignored it.

## Security notes

- Auth/session code (`hooks.server.ts` `safeGetSession`, `auth-session.ts`, `supabase/server.ts` cookie handling with explicit `path: '/'`) is unchanged apart from the env import and the `Handle` type import. RLS untouched; no migrations.
- Advisory #98 (`//` paths + enhanced forms → open redirect) is fixed inside Kit 3.0 (`get_action_location` rewrites `//` to `/./`), so no app-side workaround was added. Checked: `//evil.example/` → 303 to `/login`; cross-origin form POST → 403.
- Enhanced action failures now return the `fail(...)` status (e.g. 401) instead of 200; no client code reads `result.status`.

## Verification

- `npm run check` 0 errors, 1090/1090 tests, `npm run build` clean.
- Local preview against prod Supabase (anon key): every route redirects to `/login` when signed out; `/library/books.json` and `/api/sports/sync` 401; login page hydrates; wrong password shows "Invalid login credentials"; service worker registers and precaches 206 files incl. `offline.html`.
- Local-only fake-session build (never committed) compared side by side with `main`: 20 routes hydrate with no page errors, client nav, library search URL updates, `/library/search-passage?book=Romans&chapter=8&verse=28`, and an enhanced form submit on `/projects?smoke=1` (same refused result as `main`, URL keeps its query).
- Signed-in owner smoke still needs Parker (no test login on the box).
