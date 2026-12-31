/**
 * Owner-only quote entries on a study source (decision 410), stored as
 * `study_notes` rows with `quote` set and `body` = the comment ('' allowed).
 * Shared by the paper and sermon detail routes. RLS also limits writes to the
 * owner; the explicit role check gives a clear message instead of a silent no-op.
 */
import { fail } from '@sveltejs/kit';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
	EXCERPT_PAGE_MAX,
	EXCERPT_TEXT_MAX,
	compareExcerpts,
	moveExcerptIds,
	nextExcerptSortOrder
} from '#lib/studies/source-excerpt.ts';
import { promoteCandidate } from '#lib/studies/server/note-actions.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const EXCERPT_ACTIONS = [
	'createStudySourceExcerpt',
	'updateStudySourceExcerpt',
	'softDeleteStudySourceExcerpt',
	'moveStudySourceExcerpt'
] as const;

export type StudyExcerptActionName = (typeof EXCERPT_ACTIONS)[number];

type ExcerptEvent = {
	request: Request;
	locals: {
		safeGetSession: () => Promise<{ user: { id: string } | null }>;
		supabase: SupabaseClient;
	};
};

function trimOrNull(v: FormDataEntryValue | null): string | null {
	if (v === null || typeof v !== 'string') return null;
	const t = v.trim();
	return t.length > 0 ? t : null;
}

function readUuid(fd: FormData, key: string): string | null {
	const v = trimOrNull(fd.get(key));
	return v && UUID_RE.test(v) ? v : null;
}

/** Columns written by create and update. `body` is the comment; '' when blank. */
type ExcerptFields = { page: string | null; quote: string; body: string };

function readFields(
	fd: FormData
): { ok: true; fields: ExcerptFields } | { ok: false; message: string } {
	const page = trimOrNull(fd.get('page'));
	const quote = trimOrNull(fd.get('quote'));
	const comment = trimOrNull(fd.get('comment'));
	if (!quote) return { ok: false, message: 'Paste or type the quote.' };
	if (page && page.length > EXCERPT_PAGE_MAX) {
		return { ok: false, message: `Page is limited to ${EXCERPT_PAGE_MAX} characters.` };
	}
	if (quote.length > EXCERPT_TEXT_MAX || (comment?.length ?? 0) > EXCERPT_TEXT_MAX) {
		return {
			ok: false,
			message: `Quote and comment are limited to ${EXCERPT_TEXT_MAX.toLocaleString('en-US')} characters each.`
		};
	}
	return { ok: true, fields: { page, quote, body: comment ?? '' } };
}

async function isOwner(supabase: SupabaseClient, userId: string): Promise<boolean> {
	const { data, error } = await supabase
		.from('profiles')
		.select('role')
		.eq('id', userId)
		.maybeSingle();
	if (error) {
		console.error('[studies] excerpt owner check', error);
		return false;
	}
	return (data?.role as string | null) === 'owner';
}

type EntryRow = {
	id: string;
	source_id: string | null;
	quote: string | null;
	sort_order: number | null;
	created_at: string;
};

const ENTRY_COLUMNS = 'id, source_id, quote, sort_order, created_at';

/** Live quote entries on one source, in display order. */
async function loadEntries(
	supabase: SupabaseClient,
	sourceId: string
): Promise<{ rows: EntryRow[]; error: string | null }> {
	const { data, error } = await supabase
		.from('study_notes')
		.select(ENTRY_COLUMNS)
		.eq('source_id', sourceId)
		.not('quote', 'is', null)
		.is('deleted_at', null)
		.order('sort_order', { ascending: true, nullsFirst: false })
		.order('created_at', { ascending: true });
	if (error) return { rows: [], error: error.message };
	const rows = ((data ?? []) as EntryRow[]).filter((row) => (row.quote ?? '').trim().length > 0);
	rows.sort((a, b) =>
		compareExcerpts(
			{ id: a.id, sortOrder: a.sort_order, createdAt: a.created_at },
			{ id: b.id, sortOrder: b.sort_order, createdAt: b.created_at }
		)
	);
	return { rows, error: null };
}

export async function createStudySourceExcerptAction(
	supabase: SupabaseClient,
	userId: string,
	fd: FormData
) {
	const kind = 'createStudySourceExcerpt' as const;
	const sourceId = readUuid(fd, 'source_id');
	if (!sourceId) return fail(400, { kind, message: 'Invalid source.' });
	const parsed = readFields(fd);
	if (!parsed.ok) return fail(400, { kind, sourceId, message: parsed.message });

	const { data: source, error: sourceErr } = await supabase
		.from('study_sources')
		.select('id, paper_id, sermon_id')
		.eq('id', sourceId)
		.is('deleted_at', null)
		.maybeSingle();
	if (sourceErr) {
		console.error('[studies] createStudySourceExcerpt source', sourceErr);
		return fail(500, { kind, sourceId, message: sourceErr.message });
	}
	const sourceRow = source as { id: string; paper_id: string | null; sermon_id: string | null } | null;
	if (!sourceRow) return fail(404, { kind, sourceId, message: 'Source not found.' });
	// Parent xor: the note takes the source's paper or sermon, never both.
	const parent = sourceRow.paper_id
		? { paper_id: sourceRow.paper_id, sermon_id: null }
		: sourceRow.sermon_id
			? { paper_id: null, sermon_id: sourceRow.sermon_id }
			: null;
	if (!parent) return fail(400, { kind, sourceId, message: 'Source has no study.' });

	const siblings = await loadEntries(supabase, sourceId);
	if (siblings.error) return fail(500, { kind, sourceId, message: siblings.error });
	const sortOrder = nextExcerptSortOrder(siblings.rows.map((row) => ({ sortOrder: row.sort_order })));

	const { data: inserted, error } = await supabase
		.from('study_notes')
		.insert({
			...parent,
			source_id: sourceId,
			...parsed.fields,
			sort_order: sortOrder,
			created_by: userId
		} as never)
		.select('id')
		.single();
	if (error || !inserted) {
		console.error('[studies] createStudySourceExcerpt', error);
		return fail(500, { kind, sourceId, message: error?.message ?? 'Could not add the excerpt.' });
	}

	// Same rule as a reading note: taking a quote means the source was consulted.
	const promoteError = await promoteCandidate(supabase, sourceId);
	if (promoteError) return fail(500, { kind, sourceId, message: promoteError });

	return {
		kind,
		success: true as const,
		sourceId,
		excerptId: (inserted as { id: string }).id
	};
}

export async function updateStudySourceExcerptAction(supabase: SupabaseClient, fd: FormData) {
	const kind = 'updateStudySourceExcerpt' as const;
	const excerptId = readUuid(fd, 'excerpt_id');
	if (!excerptId) return fail(400, { kind, message: 'Invalid excerpt.' });
	const parsed = readFields(fd);
	if (!parsed.ok) return fail(400, { kind, excerptId, message: parsed.message });

	const { data, error } = await supabase
		.from('study_notes')
		.update(parsed.fields as never)
		.eq('id', excerptId)
		.not('source_id', 'is', null)
		.not('quote', 'is', null)
		.is('deleted_at', null)
		.select('id, source_id');
	if (error) {
		console.error('[studies] updateStudySourceExcerpt', error);
		return fail(500, { kind, excerptId, message: error.message });
	}
	const row = (data as { id: string; source_id: string }[] | null)?.[0];
	if (!row) return fail(404, { kind, excerptId, message: 'Excerpt not found.' });
	return { kind, success: true as const, excerptId, sourceId: row.source_id };
}

export async function softDeleteStudySourceExcerptAction(supabase: SupabaseClient, fd: FormData) {
	const kind = 'softDeleteStudySourceExcerpt' as const;
	const excerptId = readUuid(fd, 'excerpt_id');
	if (!excerptId) return fail(400, { kind, message: 'Invalid excerpt.' });

	const { data, error } = await supabase
		.from('study_notes')
		.update({ deleted_at: new Date().toISOString() } as never)
		.eq('id', excerptId)
		.not('quote', 'is', null)
		.is('deleted_at', null)
		.select('id, source_id');
	if (error) {
		console.error('[studies] softDeleteStudySourceExcerpt', error);
		return fail(500, { kind, excerptId, message: error.message });
	}
	const row = (data as { id: string; source_id: string | null }[] | null)?.[0];
	if (!row) return fail(404, { kind, excerptId, message: 'Excerpt not found.' });
	return { kind, success: true as const, excerptId, sourceId: row.source_id };
}

/** Swap one entry with its neighbor, then renumber the source's entries 1..n. */
export async function moveStudySourceExcerptAction(supabase: SupabaseClient, fd: FormData) {
	const kind = 'moveStudySourceExcerpt' as const;
	const excerptId = readUuid(fd, 'excerpt_id');
	const direction = trimOrNull(fd.get('direction'));
	if (!excerptId || (direction !== 'up' && direction !== 'down')) {
		return fail(400, { kind, message: 'Invalid move.' });
	}

	const { data: current, error: currentErr } = await supabase
		.from('study_notes')
		.select(ENTRY_COLUMNS)
		.eq('id', excerptId)
		.is('deleted_at', null)
		.maybeSingle();
	if (currentErr) return fail(500, { kind, excerptId, message: currentErr.message });
	const sourceId = (current as EntryRow | null)?.source_id ?? null;
	if (!sourceId) return fail(404, { kind, excerptId, message: 'Excerpt not found.' });

	const siblings = await loadEntries(supabase, sourceId);
	if (siblings.error) return fail(500, { kind, excerptId, message: siblings.error });
	const ordered = moveExcerptIds(
		siblings.rows.map((row) => row.id),
		excerptId,
		direction
	);
	if (!ordered) return { kind, success: true as const, excerptId, sourceId };

	const currentOrder = new Map(siblings.rows.map((row) => [row.id, row.sort_order]));
	for (const [index, id] of ordered.entries()) {
		const sortOrder = index + 1;
		if (currentOrder.get(id) === sortOrder) continue;
		const { error } = await supabase
			.from('study_notes')
			.update({ sort_order: sortOrder } as never)
			.eq('id', id)
			.is('deleted_at', null);
		if (error) {
			console.error('[studies] moveStudySourceExcerpt', error);
			return fail(500, { kind, excerptId, message: error.message });
		}
	}
	return { kind, success: true as const, excerptId, sourceId };
}

export async function runStudyExcerptAction(kind: StudyExcerptActionName, event: ExcerptEvent) {
	const { user } = await event.locals.safeGetSession();
	if (!user) return fail(401, { kind, message: 'Unauthorized' });
	const supabase = event.locals.supabase;
	if (!(await isOwner(supabase, user.id))) {
		return fail(403, { kind, message: 'Only the owner can edit excerpts.' });
	}
	const fd = await event.request.formData();
	if (kind === 'createStudySourceExcerpt') return createStudySourceExcerptAction(supabase, user.id, fd);
	if (kind === 'updateStudySourceExcerpt') return updateStudySourceExcerptAction(supabase, fd);
	if (kind === 'softDeleteStudySourceExcerpt') return softDeleteStudySourceExcerptAction(supabase, fd);
	return moveStudySourceExcerptAction(supabase, fd);
}
