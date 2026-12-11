# 366 — Sports teams: skip no-op writes (stop audit_log growth)

**Date:** 2026-12-11
**Module:** sports / platform
**Follow-up to:** [364](364-db-health-audit.md) (audit_log was 158 of 204 MB)

## Problem

The sports sync upserts every team (~825) on each standings run. When nothing
changed, the upsert still performed an UPDATE: `set_updated_at()` bumped
`updated_at` and `write_audit_log()` saved a full before/after copy.
Measured before the fix (prod, 2026-12-11 07:00 UTC):

- `audit_log` rows for `sports_teams`: 76,420, of which 75,595 are UPDATEs.
- 75,563 of those UPDATEs (99.96%) differ only by `updated_at` (~59 MB).
- Growth: ~860 no-op rows/day since 2026-09-10 (88 days).

## Decision

Database-side guard rather than a code change, because it also covers any
other writer (cron, scripts, future code):

- New trigger function `public.skip_noop_update()` (invoker, fixed `search_path`,
  EXECUTE revoked from `PUBLIC`/`anon`/`authenticated` — trigger-only).
- New `BEFORE UPDATE` trigger `trg_sports_teams_skip_noop` on `sports_teams`.
  It returns NULL (skip the write) when `to_jsonb(NEW) - 'updated_at'` equals
  `to_jsonb(OLD) - 'updated_at'`. The name sorts before `trg_sports_teams_updated_at`,
  so it fires first. A skipped row gets no new version, no `updated_at` bump and
  no audit row. Real changes (is_followed toggle, name/logo/color change,
  soft-delete) pass through unchanged.
- Not applied to `sports_games` / `sports_standings`: they have no audit trigger
  (see `20260902221000`), and their sync writes `synced_at` each run, which the UI
  shows as "last synced".

## Not done

- Existing audit history is untouched. Clearing the ~75k old no-op rows (~59 MB)
  is a delete and needs the owner's explicit OK.

## Side change

- Comment-only: `20261211040205_db_health_fk_indexes.sql` header pointed to
  decision 363; corrected to 364. Not re-run on prod.

## Verification

Applied to prod as `20261211140144_sports_teams_skip_noop_updates` (additive).
Checked on prod inside a rolled-back transaction, on one team row:

| Update | Rows written | audit_log rows added |
|---|---|---|
| No-op (same values, `updated_at` bumped) | 0 | 0 |
| Real change (`color`) | 1 | 1 |

`audit_log` had 76,420 `sports_teams` rows before and after (nothing deleted).
Expected effect: ~860 fewer audit rows (~0.7 MB) per day. Confirm after the next
daily sync (cron `0 14 * * *` UTC): `audit_log` `sports_teams` count should stay flat.
