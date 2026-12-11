# 368 — Sports team history cleanup (one-time delete)

**Date:** 2026-12-11
**Module:** sports / platform
**Follows:** [366](366-sports-skip-noop-writes.md) (no-op team writes now skipped)
**Owner approval:** explicit, 2026-12-11 ("Yes, you can permanently delete the sports history" … "Go").

## What was deleted

Only `audit_log` rows for `sports_teams` that were UPDATEs identical apart from `updated_at`
(the daily sync's no-op rewrites):

```sql
DELETE FROM public.audit_log
WHERE table_name = 'sports_teams'
  AND operation = 'UPDATE'
  AND (old_data - 'updated_at') = (new_data - 'updated_at');
```

- Rows deleted: **75,563**. Kept: the 857 meaningful `sports_teams` history rows (inserts and the 32 real
  updates, e.g. follow toggles).
- No other table's history touched. Live `sports_teams` (825 rows), `sports_games`, `sports_standings` untouched.
- Then `VACUUM (FULL, ANALYZE) public.audit_log` to give the space back.

## Before / after (prod, 2026-12-11 ~08:15 CT)

| | Before | After |
|---|---|---|
| `audit_log` rows (all tables) | 168,190 | 92,627 |
| `audit_log` `sports_teams` rows | 76,420 | 857 |
| `audit_log` total size | 160 MB | 81 MB |
| Database size | 206 MB | 127 MB |

Run as SQL via the Supabase connector (data-only, no migration). Not reversible.
