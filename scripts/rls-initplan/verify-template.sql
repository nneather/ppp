-- RLS initplan speedup — in-transaction verification. NOTHING IS PERSISTED.
--
-- What it does, all in one transaction that always rolls back:
--   1. Snapshots pg_policies, then counts rows in every public table (and
--      storage.objects) as three identities: Parker (authenticated, his real user id),
--      a stranger (authenticated, random user id, no profile) and anon.
--   2. Applies the migration (the statements between the $mig$ markers below).
--   3. Counts again as the same three identities and re-reads pg_policies.
--   4. Fails the report if any count differs, or if any policy's cmd, roles or
--      permissive flag changed, or if any USING/WITH CHECK differs from the
--      original beyond "( SELECT <call> AS <alias>)" wrappers.
--   5. Ends with RAISE EXCEPTION carrying a JSON report. That error IS the rollback;
--      the error text is the result. (If you see "RLS_VERIFY_REPORT" the run completed.)
--
-- Run via the Supabase SQL editor / MCP execute_sql as the project owner (postgres).
-- Takes brief table locks (ALTER POLICY) until the rollback, a second or two.
-- Regenerate this file after changing the migration:
--   node scripts/rls-initplan/rls-initplan.mjs verify-sql scripts/rls-initplan/policies-before.json \
--        supabase/migrations/<version>_rls_initplan_wrap.sql scripts/rls-initplan/verify-in-transaction.sql
DO $verify$
DECLARE
	v_parker uuid := (SELECT id FROM public.profiles WHERE role = 'owner' AND deleted_at IS NULL LIMIT 1);
	v_stranger uuid := gen_random_uuid();
	v_identities text[] := ARRAY['parker', 'stranger', 'anon'];
	v_ident text;
	v_rel record;
	v_n bigint;
	v_t0 timestamptz;
	v_before jsonb := '{}'::jsonb;
	v_after jsonb := '{}'::jsonb;
	v_ms_before jsonb := '{}'::jsonb;
	v_ms_after jsonb := '{}'::jsonb;
	v_mismatch jsonb := '[]'::jsonb;
	v_policy_diff jsonb := '[]'::jsonb;
	v_pass int;
	v_counts jsonb;
	v_rec record;
	v_mig text := $mig$
__MIGRATION__
$mig$;
BEGIN
	IF v_parker IS NULL THEN
		RAISE EXCEPTION 'RLS_VERIFY_REPORT %', '{"error":"no owner profile found"}';
	END IF;

	CREATE TEMP TABLE pol_before ON COMMIT DROP AS
		SELECT * FROM pg_policies WHERE schemaname IN ('public', 'storage');

	FOR v_pass IN 1..2 LOOP
		FOREACH v_ident IN ARRAY v_identities LOOP
			v_counts := '{}'::jsonb;
			v_t0 := clock_timestamp();
			PERFORM set_config('request.jwt.claims', CASE v_ident
				WHEN 'parker' THEN json_build_object('sub', v_parker::text, 'role', 'authenticated')::text
				WHEN 'stranger' THEN json_build_object('sub', v_stranger::text, 'role', 'authenticated')::text
				ELSE json_build_object('role', 'anon')::text END, true);
			PERFORM set_config('request.jwt.claim.sub', CASE v_ident WHEN 'parker' THEN v_parker::text WHEN 'stranger' THEN v_stranger::text ELSE '' END, true);
			EXECUTE CASE WHEN v_ident = 'anon' THEN 'SET LOCAL ROLE anon' ELSE 'SET LOCAL ROLE authenticated' END;
			FOR v_rel IN
				SELECT schemaname, tablename FROM pg_tables
				WHERE schemaname = 'public' OR (schemaname = 'storage' AND tablename = 'objects')
				ORDER BY 1, 2
			LOOP
				BEGIN
					EXECUTE format('SELECT count(*) FROM %I.%I', v_rel.schemaname, v_rel.tablename) INTO v_n;
				EXCEPTION WHEN insufficient_privilege THEN
					v_n := -1; -- role has no table privilege at all (same before and after)
				END;
				v_counts := v_counts || jsonb_build_object(v_rel.schemaname || '.' || v_rel.tablename, v_n);
			END LOOP;
			RESET ROLE;
			IF v_pass = 1 THEN
				v_before := v_before || jsonb_build_object(v_ident, v_counts);
				v_ms_before := v_ms_before || jsonb_build_object(v_ident, round(extract(epoch FROM clock_timestamp() - v_t0) * 1000));
			ELSE
				v_after := v_after || jsonb_build_object(v_ident, v_counts);
				v_ms_after := v_ms_after || jsonb_build_object(v_ident, round(extract(epoch FROM clock_timestamp() - v_t0) * 1000));
			END IF;
		END LOOP;
		IF v_pass = 1 THEN
			EXECUTE v_mig; -- apply the migration (rolled back below)
		END IF;
	END LOOP;

	-- Row-count comparison
	FOREACH v_ident IN ARRAY v_identities LOOP
		FOR v_rec IN
			SELECT b.key, b.value AS b, a.value AS a
			FROM jsonb_each(v_before -> v_ident) b
			FULL JOIN jsonb_each(v_after -> v_ident) a USING (key)
			WHERE b.value IS DISTINCT FROM a.value
		LOOP
			v_mismatch := v_mismatch || jsonb_build_object('identity', v_ident, 'table', v_rec.key, 'before', v_rec.b, 'after', v_rec.a);
		END LOOP;
	END LOOP;

	-- Policy comparison. Only wrappers around the known helper calls are unwrapped (so a
	-- genuine sub-select such as EXISTS (SELECT ...) is never mistaken for a wrapper):
	-- same set, same cmd/roles/permissive, expressions equal after unwrapping
	FOR v_rec IN
		SELECT coalesce(b.schemaname, a.schemaname) s, coalesce(b.tablename, a.tablename) t, coalesce(b.policyname, a.policyname) p,
			(b.policyname IS NULL OR a.policyname IS NULL) AS missing,
			(b.cmd, b.roles::text, b.permissive) IS DISTINCT FROM (a.cmd, a.roles::text, a.permissive) AS meta_changed,
			regexp_replace(regexp_replace(coalesce(a.qual, ''), '\( SELECT ((?:app_is_owner|app_has_module_read|app_is_viewer_writer|app_module_access_level|auth\.uid|auth\.jwt|current_setting)\([^()]*\)) AS [a-z_]+\)', '\1', 'g'), '\s+', '', 'g')
				IS DISTINCT FROM regexp_replace(coalesce(b.qual, ''), '\s+', '', 'g') AS qual_changed,
			regexp_replace(regexp_replace(coalesce(a.with_check, ''), '\( SELECT ((?:app_is_owner|app_has_module_read|app_is_viewer_writer|app_module_access_level|auth\.uid|auth\.jwt|current_setting)\([^()]*\)) AS [a-z_]+\)', '\1', 'g'), '\s+', '', 'g')
				IS DISTINCT FROM regexp_replace(coalesce(b.with_check, ''), '\s+', '', 'g') AS check_changed,
			(a.qual IS NOT DISTINCT FROM b.qual AND a.with_check IS NOT DISTINCT FROM b.with_check) AS untouched
		FROM pol_before b
		FULL JOIN (SELECT * FROM pg_policies WHERE schemaname IN ('public', 'storage')) a
			ON a.schemaname = b.schemaname AND a.tablename = b.tablename AND a.policyname = b.policyname
	LOOP
		IF v_rec.missing OR v_rec.meta_changed OR v_rec.qual_changed OR v_rec.check_changed THEN
			v_policy_diff := v_policy_diff || jsonb_build_object('policy', v_rec.s || '.' || v_rec.t || '.' || v_rec.p,
				'missing', v_rec.missing, 'meta_changed', v_rec.meta_changed, 'using_changed', v_rec.qual_changed, 'check_changed', v_rec.check_changed);
		END IF;
	END LOOP;

	RAISE EXCEPTION 'RLS_VERIFY_REPORT %', jsonb_build_object(
		'result', CASE WHEN jsonb_array_length(v_mismatch) = 0 AND jsonb_array_length(v_policy_diff) = 0 THEN 'PASS' ELSE 'FAIL' END,
		'tables_compared', (SELECT count(*) FROM jsonb_object_keys(v_before -> 'parker')),
		'policies_before', (SELECT count(*) FROM pol_before),
		'policies_changed_only_by_wrappers', (SELECT count(*) FROM pg_policies a JOIN pol_before b USING (schemaname, tablename, policyname) WHERE a.qual IS DISTINCT FROM b.qual OR a.with_check IS DISTINCT FROM b.with_check),
		'row_count_mismatches', v_mismatch,
		'policy_differences', v_policy_diff,
		'parker_row_counts', v_before -> 'parker',
		'stranger_total_rows', (SELECT sum(value::bigint) FROM jsonb_each_text(v_before -> 'stranger') WHERE value::bigint > 0),
		'anon_total_rows', (SELECT sum(value::bigint) FROM jsonb_each_text(v_before -> 'anon') WHERE value::bigint > 0),
		'elapsed_ms_all_tables_before', v_ms_before,
		'elapsed_ms_all_tables_after', v_ms_after,
		'note', 'transaction rolled back; nothing persisted');
END
$verify$;
