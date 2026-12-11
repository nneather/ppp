# 367 — RLS initplan speedup (APPLIED 2026-12-11)

**Date:** 2026-12-11
**Module:** platform / database (RLS)
**Follows:** [364](364-db-health-audit.md) finding #1

## Problem

Every RLS policy calls `app_is_owner()` / `app_has_module_read()` / `auth.uid()` directly. Postgres
re-runs these for **every row** the query touches. On prod the library list, people picker and scripture
search spend most of their time in this per-row overhead (0.5–3 s average per request in `pg_stat_statements`).

## Change (performance only; same rules, same results)

`supabase/migrations/20261211142221_rls_initplan_wrap.sql`: 145 `ALTER POLICY` statements (public + storage)
that wrap each helper call as `(SELECT public.app_is_owner())`. Postgres then evaluates it once per query
(an "InitPlan"). No policy is added, removed or renamed; commands, roles and PERMISSIVE flags are untouched
(`ALTER POLICY` without `TO` keeps them). No GRANT/REVOKE, no auth settings, no function changes.
Regenerated from live `pg_policies` on 2026-12-11 (145 policies, same as in 364).

## Evidence (all run against prod; nothing persisted)

1. **Equivalence script** (`scripts/rls-initplan/rls-initplan.mjs verify`): 145/145 policies identical to the
   live ones apart from `(SELECT …)` wrappers; the migration contains only `ALTER POLICY … USING/WITH CHECK`.
   Negative tests: a changed module name, `AND`→`OR`, and an extra `GRANT` each make it FAIL.
2. **In-transaction dry run** (`verify-in-transaction.sql`, applies the migration, compares, rolls back):
   - Result **PASS**: all 65 public tables + `storage.objects` return the same row counts before and after
     as Parker, as a stranger (authenticated, no profile; sees only the 4 `module_registry` rows by design)
     and as anon (0 rows everywhere).
   - After applying, every policy's cmd/roles/permissive is unchanged and every USING/WITH CHECK equals the
     original once the wrappers are removed (policy differences: none).
   - Speed: counting every table as Parker took **19.6 s before → 57 ms after** (stranger 23.7 s → 53 ms;
     anon unchanged at ~6 ms). Earlier spot check: owned-books count 524 ms → 2.3 ms.
   - Afterwards prod was re-checked: 0 policies wrapped, no migration recorded, so the dry run left nothing behind.

## Review and apply

- Independent review PASSED at commit `2229b7c` (145/145 match live once wrappers are stripped; every wrapped
  function is STABLE with constant arguments; migration is ALTER POLICY only; CI green). Owner approved applying.
- Pre-apply (2026-12-11 ~08:20 CT): live `pg_policies` identical to `policies-before.json` (145, none changed);
  `verify-in-transaction.sql` re-run → PASS, including all 10 `storage.objects` policies (no "must be owner" error
  as `postgres`); app connections idle.
- Applied via `apply_migration` as `20261211142221_rls_initplan_wrap` (08:22 CT). Post-apply: 145/145 policies wrapped.
- Smoke (as Parker, read-only): owned books 1,588 in 20 ms (was 524 ms); Romans 8 scripture search 598 refs in
  127 ms; people "B…" 253 in 21 ms; Gold and Pearls paper 85 sources in 10 ms; 43 sermons; 26 scripture images
  visible in storage. Live site `/`, `/library`, `/login` return 200.

## What a reviewer should check (kept for reference)

- `node scripts/rls-initplan/rls-initplan.mjs verify scripts/rls-initplan/policies-before.json supabase/migrations/20261211142221_rls_initplan_wrap.sql` prints PASS.
- Re-run `verify-in-transaction.sql` just before applying (expects `"result":"PASS"`); if policies changed
  since the snapshot, regenerate first.
- Only helper **calls** are wrapped. The helpers are `SECURITY DEFINER` and `STABLE`, take no per-row
  arguments (only constants like `'library'`) and read `auth.uid()` (constant within a statement), so
  evaluating once per query is semantically the same.
- `ALTER POLICY` takes a brief table lock; apply when the app is idle.

## After approval (done)

1. Apply with `apply_migration` (name `rls_initplan_wrap`), rename the repo file to the version prod assigns.
2. Smoke test: library list, people picker, `/library/search`, a sermon/paper page, a storage image.
3. `npm run test:rls` (RLS smoke on staging) if available.
4. Rollback (if ever needed): re-run the generator in reverse, i.e. `ALTER POLICY` back to the unwrapped text from
   `scripts/rls-initplan/policies-before.json`.
