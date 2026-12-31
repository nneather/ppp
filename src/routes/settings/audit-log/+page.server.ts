import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

// SvelteKit reserves non-prefixed exports from +page.server.ts. Underscore-prefix
// constants and types so they can still be imported by the component layer.
export const _PAGE_SIZE = 50;

export const _INVOICING_TABLES = [
	'clients',
	'client_rates',
	'time_entries',
	'invoices',
	'invoice_line_items'
] as const;

export const _PROJECTS_TABLES = [
	'projects',
	'project_updates',
	'project_links',
	'project_tasks',
	'project_task_series'
] as const;

export const _SERMONS_TABLES = ['sermon_venues', 'sermons', 'sermon_passages'] as const;

export const _SPORTS_TABLES = ['sports_teams'] as const;

export const _WEEKENDS_TABLES = ['weekends', 'weekend_items'] as const;

export const _CLASSWORK_TABLES = ['courses', 'assignments'] as const;

export const _STUDIES_TABLES = [
	'papers',
	'study_research_groups',
	'study_sources',
	'paper_research_groups',
	'paper_sources',
	'paper_passages',
	'resource_sets',
	'resource_set_sections',
	'resource_set_members',
	'journal_articles',
	'journal_article_authors',
	'study_notes'
] as const;

export const _CONTACTS_TABLES = [
	'households',
	'contacts',
	'contact_touches',
	'contact_lists',
	'contact_list_members',
	'contact_period_skips',
	'household_grade_changes',
	'household_children'
] as const;

export const _LIBRARY_TABLES = [
	'ancient_texts',
	'people',
	'publishers',
	'series',
	'books',
	'book_authors',
	'book_bible_coverage',
	'book_ancient_coverage',
	'book_metadata_proposals',
	'essays',
	'essay_authors',
	'scripture_references',
	'book_passage_sections',
	'book_outline_sections',
	'book_topics',
	'book_loans',
	'book_loan_messages',
	'email_template_folders',
	'email_templates',
	'email_template_bindings',
	'user_permissions'
] as const;

// UI-revertible whitelist: UPDATE-only on these tables. INSERT/DELETE never reverted via UI.
// Library tables intentionally excluded — revert there is whole-row replace and the
// (book_id OR essay_id) CHECK + computed-column triggers make it risky.
export const _REVERTIBLE_TABLES = new Set<string>([
	'clients',
	'client_rates',
	'time_entries',
	'invoices',
	'invoice_line_items',
	'profiles'
]);

// Soft-delete revert is a single-key patch (deleted_at -> null) or its inverse,
// so it sidesteps the whole-row CHECK / computed-column risks that block library
// tables from full revert. Any table with a deleted_at column qualifies.
export const _SOFT_DELETE_REVERTIBLE_TABLES = new Set<string>([
	// invoicing
	'clients',
	'client_rates',
	'time_entries',
	'invoices',
	// library
	'books',
	'people',
	'series',
	'ancient_texts',
	'essays',
	'scripture_references',
	'book_passage_sections',
	'book_outline_sections',
	'book_topics',
	'book_loans',
	'email_template_folders',
	'email_templates',
	'email_template_bindings',
	// projects
	'projects',
	'project_updates',
	'project_tasks',
	'project_task_series',
	// sermons
	'sermon_venues',
	'sermons',
	'sermon_passages',
	// sports (follow toggles only — games/standings are sync caches, not audited)
	'sports_teams',
	// classwork
	'courses',
	'assignments',
	// studies
	'papers',
	'study_research_groups',
	'study_sources',
	'paper_passages',
	'resource_sets',
	'resource_set_sections',
	'resource_set_members',
	'journal_articles',
	'journal_article_authors',
	'study_notes',
	// contacts
	'households',
	'contacts',
	'contact_touches',
	'contact_lists',
	'contact_list_members',
	'contact_period_skips',
	'household_grade_changes',
	'household_children',
	// weekends
	'weekends',
	'weekend_items'
]);

// Fields that must not be overwritten by a revert: identity, audit metadata,
// and trigger-computed columns. Stripped from old_data before applying.
const STRIP_FIELDS = new Set<string>([
	'id',
	'created_at',
	'created_by',
	'updated_at',
	'verse_start_abs',
	'verse_end_abs'
]);

export type AuditOperation = 'INSERT' | 'UPDATE' | 'DELETE';
export type AuditDisplayOperation = AuditOperation | 'SOFT_DELETE' | 'SOFT_RESTORE';

export type AuditLogRow = {
	id: string;
	table_name: string;
	record_id: string;
	operation: AuditOperation;
	/** UI-friendly operation; UPDATE → SOFT_DELETE / SOFT_RESTORE when diff is just a deleted_at flip. */
	displayOperation: AuditDisplayOperation;
	old_data: Record<string, unknown> | null;
	new_data: Record<string, unknown> | null;
	changed_by: string | null;
	changed_at: string;
	revertible: boolean;
	changed_by_label: string;
	/** Friendly per-entity label, e.g. "Jesus and the Eyewitnesses" or "Richard Bauckham". */
	entityLabel: string | null;
	canRevert: boolean;
};

function isSoftDeleteFlip(
	old_data: Record<string, unknown> | null,
	new_data: Record<string, unknown> | null
): boolean {
	if (!old_data || !new_data) return false;
	return old_data.deleted_at == null && new_data.deleted_at != null;
}

function isSoftRestoreFlip(
	old_data: Record<string, unknown> | null,
	new_data: Record<string, unknown> | null
): boolean {
	if (!old_data || !new_data) return false;
	return old_data.deleted_at != null && new_data.deleted_at == null;
}

function deriveDisplayOperation(
	op: AuditOperation,
	old_data: Record<string, unknown> | null,
	new_data: Record<string, unknown> | null
): AuditDisplayOperation {
	if (op !== 'UPDATE') return op;
	if (isSoftDeleteFlip(old_data, new_data)) return 'SOFT_DELETE';
	if (isSoftRestoreFlip(old_data, new_data)) return 'SOFT_RESTORE';
	return 'UPDATE';
}

/**
 * Friendly label per table — surfaces title/name from the row payload so the
 * audit log doesn't read as a sea of UUIDs. Junctions get their parent UUID
 * because record_id is already the parent (post composite-PK fix migration).
 */
function entityLabelFor(
	table_name: string,
	record_id: string,
	old_data: Record<string, unknown> | null,
	new_data: Record<string, unknown> | null
): string | null {
	const data = new_data ?? old_data;
	if (!data) return null;
	const get = (k: string): string | null => {
		const v = data[k];
		return typeof v === 'string' && v.length > 0 ? v : null;
	};
	switch (table_name) {
		case 'books': {
			const title = get('title');
			const volume = get('volume_number');
			if (title) return volume ? `${title}, vol. ${volume}` : title;
			// Untitled book — fall back to first 8 chars of the UUID so the
			// audit row is still identifiable.
			return `Untitled book #${record_id.slice(0, 8)}`;
		}
		case 'book_loans':
			return get('recipient_name') ?? get('recipient_email');
		case 'book_loan_messages':
			return get('subject');
		case 'email_templates':
		case 'email_template_folders':
			return get('name');
		case 'email_template_bindings':
			return get('binding_key');
		case 'people': {
			const first = get('first_name');
			const last = get('last_name');
			const suffix = get('suffix');
			return [first, last, suffix].filter(Boolean).join(' ') || null;
		}
		case 'series': {
			const name = get('name');
			const abbrev = get('abbreviation');
			return abbrev && name ? `${abbrev} — ${name}` : (name ?? abbrev);
		}
		case 'categories':
			return get('name');
		case 'ancient_texts':
			return get('canonical_name');
		case 'publishers':
			return get('canonical_name');
		case 'clients':
			return get('name');
		case 'invoices':
			return get('invoice_number');
		case 'profiles': {
			const fullName = get('full_name');
			const email = get('email');
			return fullName ?? email;
		}
		case 'user_permissions': {
			const mod = get('module');
			const level = get('access_level');
			if (mod && level) return `${mod} · ${level}`;
			return mod ?? level;
		}
		case 'time_entries': {
			const date = get('date');
			const hours = data.hours;
			if (date && (typeof hours === 'number' || typeof hours === 'string')) {
				return `${date} · ${hours}h`;
			}
			return date;
		}
		case 'invoice_line_items':
			return get('description');
		case 'projects':
			return get('name');
		case 'project_updates': {
			const week = get('week_of');
			const health = get('health_status');
			if (week && health) return `${week} · ${health}`;
			return week ?? health;
		}
		case 'project_links':
			return get('label') ?? get('url');
		case 'project_tasks': {
			const title = get('title');
			const pri = get('priority');
			if (title && pri) return `${title} · ${pri.replaceAll('_', ' ')}`;
			return title;
		}
		case 'project_task_series': {
			const title = get('title');
			const freq = get('freq');
			if (title && freq) return `${title} · ${freq}`;
			return title;
		}
		case 'sermon_venues':
			return get('name');
		case 'sermons': {
			const passage = get('passage_display');
			const topic = get('topic');
			const date = get('preached_on');
			if (passage && date) return `${date} · ${passage}`;
			if (passage) return passage;
			if (topic && date) return `${date} · ${topic}`;
			return topic ?? date;
		}
		case 'sermon_passages': {
			const bibleBook = get('bible_book');
			const cs = data.chapter_start;
			const vs = data.verse_start;
			if (!bibleBook) return null;
			if (cs == null) return bibleBook;
			let ref = `${bibleBook} ${cs}`;
			if (vs != null) ref += `:${vs}`;
			return ref;
		}
		case 'courses': {
			const name = get('name');
			const code = get('code');
			if (name && code) return `${code} · ${name}`;
			return name;
		}
		case 'assignments': {
			const title = get('title');
			const due = get('due_date');
			if (title && due) return `${due} · ${title}`;
			return title;
		}
		case 'papers': {
			const title = get('title');
			const status = get('status');
			if (title && status) return `${title} · ${status.replaceAll('_', ' ')}`;
			return title;
		}
		case 'paper_research_groups':
		case 'study_research_groups':
		case 'resource_sets':
		case 'resource_set_sections':
			return get('name');
		case 'study_notes': {
			// Quote-only entries store body = '' ([410]); fall back to the quote.
			const quote = get('quote')?.trim() || null;
			const body = get('body')?.trim() || (quote ? `“${quote}”` : null);
			if (!body) return null;
			return body.length > 80 ? `${body.slice(0, 77)}…` : body;
		}
		case 'paper_sources':
		case 'study_sources': {
			const bookId = get('book_id');
			const essayId = get('essay_id');
			if (bookId) return `Book source #${bookId.slice(0, 8)}`;
			if (essayId) return `Essay source #${essayId.slice(0, 8)}`;
			return null;
		}
		case 'paper_passages': {
			const bibleBook = get('bible_book');
			const cs = data.chapter_start;
			const vs = data.verse_start;
			if (!bibleBook) return null;
			if (cs == null) return bibleBook;
			let ref = `${bibleBook} ${cs}`;
			if (vs != null) ref += `:${vs}`;
			return ref;
		}
		case 'resource_set_members':
			return get('kind');
		case 'contacts': {
			const first = get('first_name');
			const last = get('last_name');
			return [first, last].filter(Boolean).join(' ') || null;
		}
		case 'households':
			return get('name');
		case 'weekends':
			return get('week_of');
		case 'weekend_items':
			return get('text');
		case 'contact_lists':
			return get('name');
		case 'contact_touches': {
			const date = get('touched_on');
			const note = get('note');
			if (date && note) return `${date} · ${note.slice(0, 40)}`;
			return date;
		}
		case 'contact_list_members':
			return null;
		case 'essays':
			return get('essay_title');
		case 'scripture_references':
		case 'book_passage_sections': {
			const bibleBook = get('bible_book');
			const label = get('label');
			const cs = data.chapter_start;
			const vs = data.verse_start;
			const ce = data.chapter_end;
			const ve = data.verse_end;
			if (!bibleBook) return null;
			let ref = bibleBook;
			if (cs != null) {
				ref = `${bibleBook} ${cs}`;
				if (vs != null) ref += `:${vs}`;
				if (ce != null && (ce !== cs || ve !== vs)) {
					ref += `–${ce}`;
					if (ve != null) ref += `:${ve}`;
				}
			}
			return label ? `${label} · ${ref}` : ref;
		}
		case 'book_outline_sections': {
			const label = get('label');
			const locator = get('locator');
			const ps = data.page_start;
			const pe = data.page_end;
			if (!label) return null;
			const pages = ps != null ? (pe != null && pe !== ps ? `pp. ${ps}–${pe}` : `p. ${ps}`) : null;
			const head = locator ? `${locator} ${label}` : label;
			return pages ? `${head} · ${pages}` : head;
		}
		case 'book_topics': {
			const topic = get('topic');
			const pageStart = get('page_start');
			return topic && pageStart ? `"${topic}" p. ${pageStart}` : topic;
		}
		case 'book_authors':
		case 'book_bible_coverage':
		case 'book_ancient_coverage':
		case 'essay_authors':
			// record_id is the parent UUID after the composite-PK fix; the audit
			// log UI surfaces it via the existing record_id row already.
			return null;
		default:
			return null;
	}
}

export type AuditFilters = {
	module:
		| 'all'
		| 'invoicing'
		| 'library'
		| 'projects'
		| 'sermons'
		| 'sports'
		| 'classwork'
		| 'studies'
		| 'contacts'
		| 'weekends';
	recordId: string;
	changedBy: string;
};

function parseModule(v: string | null): AuditFilters['module'] {
	if (
		v === 'invoicing' ||
		v === 'library' ||
		v === 'projects' ||
		v === 'sermons' ||
		v === 'sports' ||
		v === 'classwork' ||
		v === 'studies' ||
		v === 'contacts' ||
		v === 'weekends'
	)
		return v;
	return 'all';
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const load: PageServerLoad = async ({ locals, url }) => {
	const { user } = await locals.safeGetSession();
	if (!user) redirect(303, '/login');

	const supabase = locals.supabase;

	const { data: profileRow, error: profileErr } = await supabase
		.from('profiles')
		.select('role')
		.eq('id', user.id)
		.maybeSingle();

	if (profileErr) console.error(profileErr);
	const role = (profileRow?.role as string | null) ?? null;
	const isOwner = role === 'owner';

	const filters: AuditFilters = {
		module: parseModule(url.searchParams.get('module')),
		recordId: (url.searchParams.get('record_id') ?? '').trim(),
		changedBy: (url.searchParams.get('changed_by') ?? '').trim()
	};

	const offsetRaw = Number(url.searchParams.get('offset') ?? 0);
	const offset = Number.isFinite(offsetRaw) && offsetRaw >= 0 ? Math.floor(offsetRaw) : 0;

	if (!isOwner) {
		return {
			rows: [] as AuditLogRow[],
			filters,
			offset,
			pageSize: _PAGE_SIZE,
			hasMore: false,
			totalKnown: 0,
			loadError: 'Audit log requires owner access.'
		};
	}

	if (filters.recordId.length > 0 && !UUID_RE.test(filters.recordId)) {
		return {
			rows: [] as AuditLogRow[],
			filters,
			offset,
			pageSize: _PAGE_SIZE,
			hasMore: false,
			totalKnown: 0,
			loadError: 'Record ID filter must be a UUID.'
		};
	}

	let q = supabase
		.from('audit_log')
		.select(
			'id, table_name, record_id, operation, old_data, new_data, changed_by, changed_at, revertible'
		)
		.order('changed_at', { ascending: false })
		.range(offset, offset + _PAGE_SIZE - 1);

	if (filters.module === 'invoicing') {
		q = q.in('table_name', _INVOICING_TABLES as unknown as string[]);
	} else if (filters.module === 'library') {
		q = q.in('table_name', _LIBRARY_TABLES as unknown as string[]);
	} else if (filters.module === 'projects') {
		q = q.in('table_name', _PROJECTS_TABLES as unknown as string[]);
	} else if (filters.module === 'sermons') {
		q = q.in('table_name', _SERMONS_TABLES as unknown as string[]);
	} else if (filters.module === 'sports') {
		q = q.in('table_name', _SPORTS_TABLES as unknown as string[]);
	} else if (filters.module === 'classwork') {
		q = q.in('table_name', _CLASSWORK_TABLES as unknown as string[]);
	} else if (filters.module === 'studies') {
		q = q.in('table_name', _STUDIES_TABLES as unknown as string[]);
	} else if (filters.module === 'contacts') {
		q = q.in('table_name', _CONTACTS_TABLES as unknown as string[]);
	} else if (filters.module === 'weekends') {
		q = q.in('table_name', _WEEKENDS_TABLES as unknown as string[]);
	}
	if (filters.recordId.length > 0) q = q.eq('record_id', filters.recordId);
	if (filters.changedBy.length > 0) q = q.eq('changed_by', filters.changedBy);

	const { data: auditData, error: auditErr } = await q;
	if (auditErr) {
		console.error(auditErr);
		return {
			rows: [] as AuditLogRow[],
			filters,
			offset,
			pageSize: _PAGE_SIZE,
			hasMore: false,
			totalKnown: 0,
			loadError: 'Could not load audit log.'
		};
	}

	const rawRows = auditData ?? [];

	const userIds = Array.from(
		new Set(
			rawRows
				.map((r) => (r as { changed_by: string | null }).changed_by)
				.filter((v): v is string => v != null)
		)
	);

	const profileMap = new Map<string, { email: string; full_name: string | null }>();
	if (userIds.length > 0) {
		const { data: profileRows, error: profilesErr } = await supabase
			.from('profiles')
			.select('id, email, full_name')
			.in('id', userIds);
		if (profilesErr) console.error(profilesErr);
		for (const p of profileRows ?? []) {
			const row = p as { id: string; email: string; full_name: string | null };
			profileMap.set(row.id, { email: row.email, full_name: row.full_name });
		}
	}

	const rows: AuditLogRow[] = rawRows.map((raw) => {
		const r = raw as {
			id: string;
			table_name: string;
			record_id: string;
			operation: string;
			old_data: unknown;
			new_data: unknown;
			changed_by: string | null;
			changed_at: string;
			revertible: boolean;
		};
		const op = r.operation as AuditOperation;
		const old_data = (r.old_data as Record<string, unknown> | null) ?? null;
		const new_data = (r.new_data as Record<string, unknown> | null) ?? null;
		const profile = r.changed_by ? profileMap.get(r.changed_by) : undefined;
		const label = profile
			? profile.full_name && profile.full_name.trim().length > 0
				? profile.full_name
				: profile.email
			: 'system';
		const displayOp = deriveDisplayOperation(op, old_data, new_data);
		const isSoftDelete = displayOp === 'SOFT_DELETE';
		const isSoftRestore = displayOp === 'SOFT_RESTORE';
		const canRevertFull =
			r.revertible &&
			op === 'UPDATE' &&
			!isSoftDelete &&
			!isSoftRestore &&
			_REVERTIBLE_TABLES.has(r.table_name);
		const canRevertSoftDelete =
			(isSoftDelete || isSoftRestore) &&
			r.revertible &&
			_SOFT_DELETE_REVERTIBLE_TABLES.has(r.table_name);
		const canRevert = canRevertFull || canRevertSoftDelete;
		return {
			id: r.id,
			table_name: r.table_name,
			record_id: r.record_id,
			operation: op,
			displayOperation: displayOp,
			old_data,
			new_data,
			changed_by: r.changed_by,
			changed_at: r.changed_at,
			revertible: r.revertible,
			changed_by_label: label,
			entityLabel: entityLabelFor(r.table_name, r.record_id, old_data, new_data),
			canRevert
		};
	});

	return {
		rows,
		filters,
		offset,
		pageSize: _PAGE_SIZE,
		hasMore: rows.length === _PAGE_SIZE,
		totalKnown: rows.length,
		loadError: null as string | null
	};
};

export const actions: Actions = {
	revert: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'revert', message: 'Unauthorized' });

		const fd = await request.formData();
		const auditLogId = String(fd.get('audit_log_id') ?? '').trim();
		if (!auditLogId || !UUID_RE.test(auditLogId)) {
			return fail(400, { kind: 'revert', message: 'Missing or invalid audit log id.' });
		}

		const supabase = locals.supabase;

		// Re-check owner role server-side; do not trust client.
		const { data: profileRow, error: profileErr } = await supabase
			.from('profiles')
			.select('role')
			.eq('id', user.id)
			.maybeSingle();
		if (profileErr || !profileRow || (profileRow.role as string | null) !== 'owner') {
			return fail(403, { kind: 'revert', auditLogId, message: 'Owner access required.' });
		}

		const { data: auditRow, error: auditErr } = await supabase
			.from('audit_log')
			.select('id, table_name, record_id, operation, old_data, new_data, revertible')
			.eq('id', auditLogId)
			.maybeSingle();

		if (auditErr || !auditRow) {
			return fail(404, { kind: 'revert', auditLogId, message: 'Audit row not found.' });
		}

		const tableName = auditRow.table_name as string;
		const recordId = auditRow.record_id as string;
		const operation = auditRow.operation as string;
		const revertible = Boolean(auditRow.revertible);
		const oldData = auditRow.old_data as Record<string, unknown> | null;
		const newData = auditRow.new_data as Record<string, unknown> | null;

		if (operation !== 'UPDATE') {
			return fail(400, {
				kind: 'revert',
				auditLogId,
				message: 'Only UPDATE operations can be reverted from the UI.'
			});
		}

		// Soft-delete revert: short-circuit to a single-key patch (deleted_at
		// flip) and skip the strip-list / whole-row replacement dance.
		const softDelete = isSoftDeleteFlip(oldData, newData);
		const softRestore = isSoftRestoreFlip(oldData, newData);
		if (softDelete || softRestore) {
			if (!revertible) {
				return fail(400, {
					kind: 'revert',
					auditLogId,
					message: 'This change is not revertible.'
				});
			}
			if (!_SOFT_DELETE_REVERTIBLE_TABLES.has(tableName)) {
				return fail(400, {
					kind: 'revert',
					auditLogId,
					message: `Soft-delete revert is not supported for table "${tableName}".`
				});
			}
			const patch = softDelete ? { deleted_at: null } : { deleted_at: new Date().toISOString() };
			const { error: updateErr } = await supabase
				.from(tableName as never)
				.update(patch as never)
				.eq('id', recordId);
			if (updateErr) {
				console.error(updateErr);
				return fail(500, {
					kind: 'revert',
					auditLogId,
					message: updateErr.message ?? 'Could not apply soft-delete revert.'
				});
			}
			return { kind: 'revert', auditLogId, success: true as const };
		}

		if (!revertible) {
			return fail(400, { kind: 'revert', auditLogId, message: 'This change is not revertible.' });
		}
		if (!_REVERTIBLE_TABLES.has(tableName)) {
			return fail(400, {
				kind: 'revert',
				auditLogId,
				message: `Revert is not supported for table "${tableName}".`
			});
		}
		if (!oldData || typeof oldData !== 'object') {
			return fail(400, {
				kind: 'revert',
				auditLogId,
				message: 'Audit row has no prior data to revert to.'
			});
		}

		// Invoice extra guard: do not revert past a status transition into sent/paid.
		if (tableName === 'invoices') {
			const { data: current, error: curErr } = await supabase
				.from('invoices')
				.select('status')
				.eq('id', recordId)
				.maybeSingle();
			if (curErr || !current) {
				return fail(404, {
					kind: 'revert',
					auditLogId,
					message: 'Current invoice not found.'
				});
			}
			const currentStatus = current.status as string;
			const oldStatus = oldData.status as string | undefined;
			if ((currentStatus === 'sent' || currentStatus === 'paid') && oldStatus !== currentStatus) {
				return fail(400, {
					kind: 'revert',
					auditLogId,
					message: 'Cannot revert past a status transition (sent/paid).'
				});
			}
		}

		const patch: Record<string, unknown> = {};
		for (const [k, v] of Object.entries(oldData)) {
			if (STRIP_FIELDS.has(k)) continue;
			patch[k] = v;
		}

		if (Object.keys(patch).length === 0) {
			return fail(400, {
				kind: 'revert',
				auditLogId,
				message: 'Nothing to revert after stripping immutable fields.'
			});
		}

		const { error: updateErr } = await supabase
			.from(tableName as never)
			.update(patch as never)
			.eq('id', recordId);

		if (updateErr) {
			console.error(updateErr);
			return fail(500, {
				kind: 'revert',
				auditLogId,
				message: updateErr.message ?? 'Could not apply revert.'
			});
		}

		return { kind: 'revert', auditLogId, success: true as const };
	}
};
