# 364 — Database health audit (security + performance)

**Date:** 2026-12-10
**Module:** platform / database
**Tracker session:** ad-hoc (PPP bot overnight audit)

## Verdict

Healthy and locked down. RLS is on for all 65 public tables with sensible
owner/viewer policies; every function has a fixed `search_path`; no views, no
public storage buckets, `anon` cannot execute any SECURITY DEFINER function.
The one real problem is **speed**: the RLS helper calls run once per row, which
is what makes the library list, people picker and scripture search slow
(0.5–3 s average per request in `pg_stat_statements`). The fix is an RLS change,
so it is proposed here, not applied.

## Built (applied by the PPP bot)

- `20261211040205_db_health_fk_indexes.sql` (its header comment says "363"; renumbered to 364 after a numbering collision, file kept identical to prod) — 17 additive btree indexes on
  foreign keys the app filters/joins on (`books.series_id`,
  `scripture_references.essay_id`, `book_ancient_coverage.*`,
  `book_bible_coverage.bible_book`, `book_topics.essay_id`,
  `study_notes.bible_book`, contacts/postcards/email template FKs, invoicing FKs).
- Skipped on purpose: the ~54 `*_created_by` FKs. Single-user app; every value
  is the same profile and nothing queries by it. The advisor will keep listing
  them as INFO.
- Hot paths already had indexes: scripture refs by `(bible_book, verse_start_abs,
  verse_end_abs)`, essays by `parent_book_id`, study_sources by `paper_id`, etc.

## Proposed (needs independent review — NOT applied)

1. **Wrap RLS helpers in `(SELECT …)`** — `docs/proposals/364-rls-initplan-wrap.sql`
   (145 `ALTER POLICY` statements, generated from live `pg_policies`; parses clean).
   Same logic; Postgres evaluates the helper once per query instead of per row.
   Measured as the owner: counting owned books 524 ms → 2.3 ms. A full
   `scripture_references` scan spent ~13 s in helper calls. Also clears the 4
   `auth_rls_initplan` advisor warnings.
2. **Tighten function EXECUTE grants** (hygiene; low risk today, one user):
   ```sql
   -- Trigger functions: never meant to be called via /rpc
   REVOKE EXECUTE ON FUNCTION public.enforce_books_viewer_columns() FROM authenticated, anon, public;
   REVOKE EXECUTE ON FUNCTION public.library_refresh_book_list_denorm_trigger() FROM authenticated, anon, public;
   REVOKE EXECUTE ON FUNCTION public.library_books_read_access_update_guard() FROM authenticated, anon, public;
   REVOKE EXECUTE ON FUNCTION public.set_revertible_false() FROM authenticated, anon, public;
   REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM authenticated, anon, public;
   REVOKE EXECUTE ON FUNCTION public.compute_verse_abs() FROM authenticated, anon, public;
   -- SECURITY DEFINER, no owner check, not called by the app via rpc
   REVOKE EXECUTE ON FUNCTION public.library_refresh_book_list_denorm(uuid) FROM authenticated, anon, public;
   -- Invoker helpers anon has no business calling
   REVOKE EXECUTE ON FUNCTION public.generate_invoice_number() FROM anon, public;
   REVOKE EXECUTE ON FUNCTION public.library_compute_author_display(uuid) FROM anon, public;
   REVOKE EXECUTE ON FUNCTION public.normalize_publisher_text(text) FROM anon, public;
   ```
   Note: `20260709222910` deliberately granted the two denorm functions to
   `authenticated`. Revoking is still safe: triggers do not check EXECUTE at fire
   time, the trigger is SECURITY DEFINER (its inner call runs as owner), and no
   app/edge code calls `library_refresh_book_list_denorm` via rpc. Smoke-test a
   book edit after applying.
   Keep `app_*` helpers executable by `authenticated` (RLS needs them; the app
   also calls `app_has_module_read` via rpc). Keep the three `library_merge_*`
   (they check owner role internally).
3. **Leaked-password protection** (Auth → HaveIBeenPwned) is off. It is a paid
   (Pro) plan feature, so leave it unless the plan changes. Use a strong unique
   password.
4. **`library_ocr_usage`** has RLS on with no policies — intended (service-role
   counter, see `db-changes.mdc`). No action.

## Other findings

- **audit_log is 158 MB of the 204 MB database** (167k rows). 75.6k rows / 58 MB
  are `sports_teams` from the daily sports sync upserting all 825 teams. Proposal:
  make `write_audit_log()` skip UPDATEs where `OLD = NEW`, or drop the audit
  trigger on `sports_*`; pruning old sports audit rows is a data delete and needs
  the owner. Free-plan DB cap is 500 MB, so this is not urgent.
- **Redundant/unused indexes (report only, nothing dropped):**
  `papers_assignment_id_idx` (0 scans; covered by `papers_assignment_id_live_key`),
  plus 11 more with 0 scans per the advisor (e.g. `study_sources_article_id_idx`,
  `idx_book_outline_sections_parent_live`). Most are on tiny tables or new
  features; leave them.
- **Multiple permissive policies** (456 advisor rows): owner + viewer policies
  per table, by design. The wrap in proposal 1 removes most of the cost.
