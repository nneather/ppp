#!/usr/bin/env node
// RLS "initplan" speedup tooling. Pure Node, no dependencies.
//
//   node scripts/rls-initplan/rls-initplan.mjs generate <policies.json> <out.sql>
//   node scripts/rls-initplan/rls-initplan.mjs verify   <policies.json> <migration.sql>
//   node scripts/rls-initplan/rls-initplan.mjs verify-sql <policies.json> <migration.sql> <out.sql>
//       builds one self-contained SQL file (verify-template.sql + the migration) that
//       applies the migration INSIDE a transaction as Parker's authenticated role context,
//       compares row counts and policies before/after, then always rolls back.
//
// <policies.json> is a snapshot of pg_policies (schemaname, tablename, policyname,
// permissive, roles, cmd, qual, with_check).
//
// generate: wraps every auth.uid()/auth.jwt()/current_setting()/app_* helper call
//           in (SELECT ...) so Postgres evaluates it once per query, not per row.
// verify:   proves the migration changes NOTHING but those wrappers. For every
//           policy it removes the wrappers from the new expression and requires an
//           exact match with the old one; it also requires the migration to contain
//           only ALTER POLICY ... USING/WITH CHECK (no roles/cmd changes, no
//           CREATE/DROP/GRANT/REVOKE) and to cover each changed policy exactly once.
import { readFileSync, writeFileSync } from 'node:fs';

const HELPERS = ['app_is_owner', 'app_has_module_read', 'app_is_viewer_writer', 'app_module_access_level'];
const CALL_SRC = String.raw`(?:(?:public\.)?(?:${HELPERS.join('|')})|auth\.uid|auth\.jwt|current_setting)\((?:[^()]|\([^()]*\))*\)`;
const CALL_RE = new RegExp(String.raw`(?<![\w.])${CALL_SRC}`, 'g');

/** Wrap each helper call in (SELECT ...), skipping calls that are already wrapped. */
export function wrap(expr) {
	if (expr == null) return expr;
	return expr.replace(CALL_RE, (m, offset, whole) => {
		const before = whole.slice(0, offset);
		if (/\bSELECT\s+$/i.test(before)) return m; // already wrapped
		const unqualified = /^(app_)/.test(m) ? `public.${m}` : m;
		return `(SELECT ${unqualified})`;
	});
}

/** Inverse of wrap(): strip (SELECT <call>) back to <call>, drop the public. prefix. */
export function unwrap(expr) {
	if (expr == null) return expr;
	const re = new RegExp(String.raw`\(\s*SELECT\s+(${CALL_SRC})\s*\)`, 'g');
	return norm(expr.replace(re, '$1'));
}

export function norm(expr) {
	if (expr == null) return expr;
	return expr
		.replace(/\bpublic\.(?=app_)/g, '')
		.replace(/\s+/g, ' ')
		.replace(/\(\s+/g, '(')
		.replace(/\s+\)/g, ')')
		.trim();
}

function ident(s) {
	return `"${s.replace(/"/g, '""')}"`;
}

function alterStatement(p, q, w) {
	let s = `ALTER POLICY ${ident(p.policyname)} ON ${p.schemaname}.${ident(p.tablename)}`;
	if (p.qual != null) s += `\n  USING (${q})`;
	if (p.with_check != null) s += `\n  WITH CHECK (${w})`;
	return s + ';';
}

function generate(rows) {
	const out = [];
	let changed = 0;
	for (const p of rows) {
		const q = wrap(p.qual);
		const w = wrap(p.with_check);
		if (q === p.qual && w === p.with_check) continue;
		changed++;
		out.push(alterStatement(p, q, w));
	}
	const header = `-- RLS initplan speedup. Performance only: same rules, same results.
--
-- Every policy helper (app_is_owner, app_has_module_read, app_is_viewer_writer,
-- app_module_access_level, auth.uid, auth.jwt, current_setting) is wrapped in
-- (SELECT ...) so Postgres evaluates it once per query instead of once per row
-- (Supabase advisor 0003 auth_rls_initplan). Policy names, commands, roles and
-- PERMISSIVE/RESTRICTIVE are untouched: ALTER POLICY without TO keeps them.
--
-- Generated from live pg_policies by scripts/rls-initplan/rls-initplan.mjs and
-- proven equivalent by its \`verify\` mode. ${changed} policies (public + storage).
-- NEEDS INDEPENDENT REVIEW BEFORE APPLYING (RLS change). See
-- docs/decisions/367-rls-initplan-wrap.md.

`;
	return { sql: header + out.join('\n\n') + '\n', changed };
}

function splitStatements(sql) {
	const noComments = sql
		.split('\n')
		.filter((l) => !l.trim().startsWith('--'))
		.join('\n');
	return noComments
		.split(';')
		.map((s) => s.trim())
		.filter(Boolean);
}

function verify(rows, sql) {
	const errors = [];
	const stmts = splitStatements(sql);
	const alters = new Map();
	for (const st of stmts) {
		if (/^(BEGIN|COMMIT)$/i.test(st)) continue;
		const m = st.match(
			/^ALTER POLICY "((?:[^"]|"")+)" ON ([a-z_]+)\."((?:[^"]|"")+)"\s*(?:USING \(([\s\S]*?)\))?\s*(?:WITH CHECK \(([\s\S]*)\))?$/
		);
		if (!m) {
			errors.push(`Statement is not a plain ALTER POLICY ... USING/WITH CHECK: ${st.slice(0, 120)}`);
			continue;
		}
		if (/\bTO\b\s+\w/.test(st.replace(/\([\s\S]*\)/g, ''))) errors.push(`ALTER POLICY changes roles: ${st.slice(0, 80)}`);
		const key = `${m[2]}.${m[3].replace(/""/g, '"')}.${m[1].replace(/""/g, '"')}`;
		if (alters.has(key)) errors.push(`Duplicate ALTER for ${key}`);
		alters.set(key, { using: m[4] ?? null, check: m[5] ?? null });
	}
	let compared = 0;
	let untouched = 0;
	for (const p of rows) {
		const key = `${p.schemaname}.${p.tablename}.${p.policyname}`;
		const alt = alters.get(key);
		const needs = wrap(p.qual) !== p.qual || wrap(p.with_check) !== p.with_check;
		if (!alt) {
			if (needs) errors.push(`Missing ALTER for ${key}`);
			else untouched++;
			continue;
		}
		alters.delete(key);
		if ((p.qual == null) !== (alt.using == null)) errors.push(`${key}: USING presence changed`);
		if ((p.with_check == null) !== (alt.check == null)) errors.push(`${key}: WITH CHECK presence changed`);
		if (p.qual != null && alt.using != null && unwrap(alt.using) !== norm(p.qual)) {
			errors.push(`${key}: USING differs beyond wrappers\n  old: ${norm(p.qual)}\n  new: ${unwrap(alt.using)}`);
		}
		if (p.with_check != null && alt.check != null && unwrap(alt.check) !== norm(p.with_check)) {
			errors.push(`${key}: WITH CHECK differs beyond wrappers\n  old: ${norm(p.with_check)}\n  new: ${unwrap(alt.check)}`);
		}
		// Every wrapped call must be a known helper: unwrap() only strips known calls, so any
		// other (SELECT ...) in the new text would have failed the comparison above.
		compared++;
	}
	for (const k of alters.keys()) errors.push(`ALTER for unknown policy ${k}`);
	return { errors, compared, untouched, total: rows.length };
}

const [cmd, snapshot, file, out] = process.argv.slice(2);
if (import.meta.url === `file://${process.argv[1]}`) {
	if (!['generate', 'verify', 'verify-sql'].includes(cmd) || !snapshot || !file) {
		console.error('usage: rls-initplan.mjs generate|verify <policies.json> <file.sql>');
		process.exit(2);
	}
	const rows = JSON.parse(readFileSync(snapshot, 'utf8'));
	if (cmd === 'generate') {
		const { sql, changed } = generate(rows);
		writeFileSync(file, sql);
		console.log(`wrote ${file}: ${changed} of ${rows.length} policies wrapped`);
	} else if (cmd === 'verify-sql') {
		const tpl = readFileSync(new URL('./verify-template.sql', import.meta.url), 'utf8');
		const mig = readFileSync(file, 'utf8')
			.split('\n')
			.filter((l) => !l.trim().startsWith('--'))
			.join('\n')
			.trim();
		if (mig.includes('$mig$')) throw new Error('migration contains the $mig$ delimiter');
		writeFileSync(out, tpl.replace('__MIGRATION__', mig));
		console.log(`wrote ${out}`);
	} else {
		const r = verify(rows, readFileSync(file, 'utf8'));
		console.log(`policies in snapshot: ${r.total}; verified equivalent: ${r.compared}; need no change: ${r.untouched}`);
		if (r.errors.length) {
			console.error(`FAIL (${r.errors.length}):\n- ` + r.errors.join('\n- '));
			process.exit(1);
		}
		console.log('PASS: every ALTER differs from the live policy only by (SELECT ...) wrappers.');
	}
}
