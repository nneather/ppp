# RLS initplan speedup — tooling

Wraps every policy helper call (`app_is_owner()`, `app_has_module_read(..)`,
`app_is_viewer_writer(..)`, `app_module_access_level(..)`, `auth.uid()`, `auth.jwt()`,
`current_setting(..)`) in `(SELECT ...)` so Postgres runs it once per query instead of once per row.

| File | What |
|---|---|
| `policies-before.json` | Snapshot of live `pg_policies` (public + storage) taken 2026-12-11 |
| `rls-initplan.mjs generate` | Snapshot → migration (`ALTER POLICY` only) |
| `rls-initplan.mjs verify` | **Equivalence check.** For every policy: strip the wrappers from the new expression and require an exact match with the old one; require the migration to contain nothing but `ALTER POLICY … USING/WITH CHECK` (no TO/roles change, no GRANT/REVOKE/CREATE/DROP) and cover each policy once |
| `verify-template.sql` + `rls-initplan.mjs verify-sql` | Build `verify-in-transaction.sql` (migration embedded) |
| `verify-in-transaction.sql` | Applies the migration **inside a transaction that always rolls back** and compares row counts (every public table + `storage.objects`) and policies before/after, as Parker (authenticated, real user id), a stranger (authenticated, random id) and anon |

```bash
node scripts/rls-initplan/rls-initplan.mjs verify scripts/rls-initplan/policies-before.json supabase/migrations/*_rls_initplan_wrap.sql
```

`verify-in-transaction.sql` ends with `RAISE EXCEPTION 'RLS_VERIFY_REPORT {...}'` — that error *is* the
rollback and carries the JSON report (`"result":"PASS"` expected). Run it as the project owner (`postgres`)
via the SQL editor or MCP `execute_sql`.

If policies change before the migration is applied, take a fresh snapshot of `pg_policies`
(columns: schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check), then
re-run `generate`, `verify`, `verify-sql`.
