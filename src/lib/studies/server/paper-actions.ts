import { fail } from '@sveltejs/kit';
import type { SupabaseClient } from '@supabase/supabase-js';
import { normalizeIsbnDigits } from '#lib/library/isbn.ts';
import { loadCitationGuidanceByRef } from '#lib/library/server/citation-guidance.ts';
import { splitAuthorString } from '#lib/library/match.ts';
import { normalizeTitleKey } from '#lib/library/not-owned-queue.ts';
import { findOrCreatePerson, parseTypedName } from '#lib/library/server/people-actions.ts';
import { PAPER_STATUSES, type PaperStatus } from '#lib/types/classwork.ts';
import { dropAvoidedDefaultAttach, sourcesForDefaultAttach } from '#lib/studies/default-attach.ts';
import { findLivePaperDuplicate } from '#lib/studies/server/paper-duplicate.ts';
import { parseStudyUsage, type StudyUsage } from '#lib/studies/source-usage.ts';
import { readStudyTriageInput } from '#lib/studies/source-triage.ts';
import { SOURCE_NOTES_MAX, sourceNotesValue } from '#lib/studies/source-notes.ts';
import type { StudyParent } from '#lib/studies/study-parent.ts';
import { loadResourceSetDetail } from '#lib/studies/server/resource-set-loaders.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function trimOrNull(v: FormDataEntryValue | null): string | null {
	if (v === null || v === undefined) return null;
	const t = String(v).trim();
	return t.length > 0 ? t : null;
}

function parseTopical(fd: FormData): boolean {
	const raw = fd.get('topical');
	if (raw === null) return true;
	const v = String(raw).trim().toLowerCase();
	return v !== 'false' && v !== '0' && v !== 'off';
}

function readStudyParent(fd: FormData): StudyParent | null {
	const paperId = trimOrNull(fd.get('paper_id'));
	const sermonId = trimOrNull(fd.get('sermon_id'));
	if (paperId && UUID_RE.test(paperId)) return { kind: 'paper', id: paperId };
	if (sermonId && UUID_RE.test(sermonId)) return { kind: 'sermon', id: sermonId };
	return null;
}

function parentIds(parent: StudyParent): { paperId?: string; sermonId?: string } {
	return parent.kind === 'paper' ? { paperId: parent.id } : { sermonId: parent.id };
}

function parsePaperStatus(raw: string | null): PaperStatus | null {
	if (!raw) return null;
	return (PAPER_STATUSES as readonly string[]).includes(raw) ? (raw as PaperStatus) : null;
}

type AssignmentStamp = { course_id: string | null; due_date: string; title: string };

/**
 * P1 stamp + lock: while a paper is linked to an assignment, the assignment's
 * `course_id` / `due_date` are re-stamped on every save; submitted values are
 * ignored. Also enforces the 1:1 (one live paper per assignment).
 */
async function resolveAssignmentStamp(
	supabase: SupabaseClient,
	assignmentId: string,
	excludePaperId: string | null
): Promise<{ ok: true; stamp: AssignmentStamp } | { ok: false; message: string }> {
	if (!UUID_RE.test(assignmentId)) {
		return { ok: false, message: 'Invalid assignment.' };
	}

	const { data: assignment, error } = await supabase
		.from('assignments')
		.select('id, course_id, due_date, title')
		.eq('id', assignmentId)
		.is('deleted_at', null)
		.maybeSingle();

	if (error) {
		console.error('[papers] resolveAssignmentStamp', error);
		return { ok: false, message: error.message };
	}
	if (!assignment) {
		return { ok: false, message: 'Assignment not found.' };
	}

	let linkedQuery = supabase
		.from('papers')
		.select('id')
		.eq('assignment_id', assignmentId)
		.is('deleted_at', null);
	if (excludePaperId) linkedQuery = linkedQuery.neq('id', excludePaperId);
	const { data: linked, error: linkedErr } = await linkedQuery.limit(1);

	if (linkedErr) {
		console.error('[papers] assignment link check', linkedErr);
		return { ok: false, message: linkedErr.message };
	}
	if ((linked ?? []).length > 0) {
		return { ok: false, message: 'That assignment already has a research paper.' };
	}

	const a = assignment as { course_id: string; due_date: string; title: string };
	return {
		ok: true,
		stamp: { course_id: a.course_id, due_date: a.due_date, title: a.title }
	};
}

// ─── Papers ────────────────────────────────────────────────────────────────

export async function createPaperAction(supabase: SupabaseClient, userId: string, fd: FormData) {
	const title = trimOrNull(fd.get('title'));
	if (!title) {
		return fail(400, { kind: 'createPaper' as const, message: 'Title is required.' });
	}

	const statusRaw = trimOrNull(fd.get('status')) ?? 'researching';
	const status = parsePaperStatus(statusRaw);
	if (!status) {
		return fail(400, { kind: 'createPaper' as const, message: 'Invalid status.' });
	}

	const passageDisplay = trimOrNull(fd.get('passage_display'));
	if (trimOrNull(fd.get('confirm_duplicate')) !== 'yes') {
		const dup = await findLivePaperDuplicate(supabase, { title, passageDisplay });
		if (dup.error) {
			return fail(500, { kind: 'createPaper' as const, message: dup.error });
		}
		if (dup.duplicate) {
			const message =
				dup.duplicate.reason === 'title'
					? `A paper already uses this title: “${dup.duplicate.title}”.`
					: `A paper already covers this passage: “${dup.duplicate.title}”.`;
			return fail(409, {
				kind: 'createPaper' as const,
				needsConfirm: true,
				duplicateOf: dup.duplicate.id,
				message
			});
		}
	}

	const assignment_id = trimOrNull(fd.get('assignment_id'));
	let course_id = trimOrNull(fd.get('course_id'));
	let due_date = trimOrNull(fd.get('due_date'));

	if (course_id && !UUID_RE.test(course_id)) {
		return fail(400, { kind: 'createPaper' as const, message: 'Invalid course.' });
	}
	if (due_date && !DATE_RE.test(due_date)) {
		return fail(400, { kind: 'createPaper' as const, message: 'Invalid due date.' });
	}

	if (assignment_id) {
		const stamp = await resolveAssignmentStamp(supabase, assignment_id, null);
		if (!stamp.ok) {
			return fail(400, { kind: 'createPaper' as const, message: stamp.message });
		}
		course_id = stamp.stamp.course_id;
		due_date = stamp.stamp.due_date;
	}

	const { data: inserted, error: insErr } = await supabase
		.from('papers')
		.insert({
			title,
			status,
			course_id,
			assignment_id,
			due_date,
			topic: trimOrNull(fd.get('topic')),
			passage_display: passageDisplay,
			topical: parseTopical(fd),
			notes: trimOrNull(fd.get('notes')),
			created_by: userId
		} as never)
		.select('id')
		.single();

	if (insErr || !inserted) {
		console.error('[papers] createPaper', insErr);
		return fail(500, {
			kind: 'createPaper' as const,
			message: insErr?.message ?? 'Could not create paper.'
		});
	}

	return {
		kind: 'createPaper' as const,
		success: true as const,
		paperId: (inserted as { id: string }).id
	};
}

export async function updatePaperAction(supabase: SupabaseClient, fd: FormData) {
	const paperId = trimOrNull(fd.get('paper_id'));
	if (!paperId || !UUID_RE.test(paperId)) {
		return fail(400, { kind: 'updatePaper' as const, message: 'Invalid paper.' });
	}

	const title = trimOrNull(fd.get('title'));
	if (!title) {
		return fail(400, { kind: 'updatePaper' as const, paperId, message: 'Title is required.' });
	}

	const statusRaw = trimOrNull(fd.get('status')) ?? 'researching';
	const status = parsePaperStatus(statusRaw);
	if (!status) {
		return fail(400, { kind: 'updatePaper' as const, paperId, message: 'Invalid status.' });
	}

	const assignment_id = trimOrNull(fd.get('assignment_id'));
	let course_id = trimOrNull(fd.get('course_id'));
	let due_date = trimOrNull(fd.get('due_date'));

	if (course_id && !UUID_RE.test(course_id)) {
		return fail(400, { kind: 'updatePaper' as const, paperId, message: 'Invalid course.' });
	}
	if (due_date && !DATE_RE.test(due_date)) {
		return fail(400, { kind: 'updatePaper' as const, paperId, message: 'Invalid due date.' });
	}

	if (assignment_id) {
		const stamp = await resolveAssignmentStamp(supabase, assignment_id, paperId);
		if (!stamp.ok) {
			return fail(400, { kind: 'updatePaper' as const, paperId, message: stamp.message });
		}
		course_id = stamp.stamp.course_id;
		due_date = stamp.stamp.due_date;
	}

	const { error: updErr } = await supabase
		.from('papers')
		.update({
			title,
			status,
			course_id,
			assignment_id,
			due_date,
			topic: trimOrNull(fd.get('topic')),
			passage_display: trimOrNull(fd.get('passage_display')),
			topical: parseTopical(fd),
			notes: trimOrNull(fd.get('notes'))
		} as never)
		.eq('id', paperId)
		.is('deleted_at', null);

	if (updErr) {
		console.error('[papers] updatePaper', updErr);
		return fail(500, { kind: 'updatePaper' as const, paperId, message: updErr.message });
	}

	return { kind: 'updatePaper' as const, success: true as const, paperId };
}

/** Soft-delete the paper and its live sources + research groups together. */
export async function softDeletePaperAction(supabase: SupabaseClient, fd: FormData) {
	const paperId = trimOrNull(fd.get('paper_id'));
	if (!paperId || !UUID_RE.test(paperId)) {
		return fail(400, { kind: 'softDeletePaper' as const, message: 'Invalid paper.' });
	}

	const now = new Date().toISOString();

	const { error: noteErr } = await supabase
		.from('study_notes')
		.update({ deleted_at: now } as never)
		.eq('paper_id', paperId)
		.is('deleted_at', null);
	if (noteErr) {
		console.error('[papers] softDeletePaper notes', noteErr);
		return fail(500, { kind: 'softDeletePaper' as const, paperId, message: noteErr.message });
	}

	const { error: srcErr } = await supabase
		.from('study_sources')
		.update({ deleted_at: now } as never)
		.eq('paper_id', paperId)
		.is('deleted_at', null);
	if (srcErr) {
		console.error('[papers] softDeletePaper sources', srcErr);
		return fail(500, { kind: 'softDeletePaper' as const, paperId, message: srcErr.message });
	}

	const { error: grpErr } = await supabase
		.from('study_research_groups')
		.update({ deleted_at: now } as never)
		.eq('paper_id', paperId)
		.is('deleted_at', null);
	if (grpErr) {
		console.error('[papers] softDeletePaper groups', grpErr);
		return fail(500, { kind: 'softDeletePaper' as const, paperId, message: grpErr.message });
	}

	const { error: delErr } = await supabase
		.from('papers')
		.update({ deleted_at: now } as never)
		.eq('id', paperId)
		.is('deleted_at', null);
	if (delErr) {
		console.error('[papers] softDeletePaper', delErr);
		return fail(500, { kind: 'softDeletePaper' as const, paperId, message: delErr.message });
	}

	return { kind: 'softDeletePaper' as const, success: true as const, paperId };
}

/**
 * Create-or-open the 1:1 research paper for an assignment (Q14 dual entry).
 * Never auto-created elsewhere — this is the only assignment-side path.
 */
export async function openResearchPaperAction(
	supabase: SupabaseClient,
	userId: string,
	fd: FormData
) {
	const assignmentId = trimOrNull(fd.get('assignment_id'));
	if (!assignmentId || !UUID_RE.test(assignmentId)) {
		return fail(400, { kind: 'openResearchPaper' as const, message: 'Invalid assignment.' });
	}

	const { data: existing, error: existErr } = await supabase
		.from('papers')
		.select('id')
		.eq('assignment_id', assignmentId)
		.is('deleted_at', null)
		.maybeSingle();

	if (existErr) {
		console.error('[papers] openResearchPaper lookup', existErr);
		return fail(500, { kind: 'openResearchPaper' as const, message: existErr.message });
	}
	if (existing) {
		return {
			kind: 'openResearchPaper' as const,
			success: true as const,
			paperId: (existing as { id: string }).id,
			created: false as const
		};
	}

	const stamp = await resolveAssignmentStamp(supabase, assignmentId, null);
	if (!stamp.ok) {
		return fail(400, { kind: 'openResearchPaper' as const, message: stamp.message });
	}

	const { data: inserted, error: insErr } = await supabase
		.from('papers')
		.insert({
			title: stamp.stamp.title,
			status: 'researching',
			course_id: stamp.stamp.course_id,
			assignment_id: assignmentId,
			due_date: stamp.stamp.due_date,
			created_by: userId
		} as never)
		.select('id')
		.single();

	if (insErr || !inserted) {
		console.error('[papers] openResearchPaper create', insErr);
		return fail(500, {
			kind: 'openResearchPaper' as const,
			message: insErr?.message ?? 'Could not create paper.'
		});
	}

	return {
		kind: 'openResearchPaper' as const,
		success: true as const,
		paperId: (inserted as { id: string }).id,
		created: true as const
	};
}

// ─── Sources ───────────────────────────────────────────────────────────────

/**
 * Revive-or-insert per footgun NEW-D: the live partial unique on
 * `(paper_id, book_id|essay_id)` is not an upsert conflict target, so we
 * pre-load any prior row (incl. soft-deleted) and revive by PK.
 */
type AttachOpts = {
	groupId?: string | null;
	notes?: string | null;
	/** Prior-paper import writes the copied note. Set import leaves an existing note. */
	writeNotes?: boolean;
	usage?: StudyUsage;
};

function catalogTarget(target: {
	book_id?: string | null;
	essay_id?: string | null;
	article_id?: string | null;
}): { col: 'book_id' | 'essay_id' | 'article_id'; val: string } | null {
	if (target.book_id) return { col: 'book_id', val: target.book_id };
	if (target.essay_id) return { col: 'essay_id', val: target.essay_id };
	if (target.article_id) return { col: 'article_id', val: target.article_id };
	return null;
}

async function attachSource(
	supabase: SupabaseClient,
	userId: string,
	parent: StudyParent,
	target: { book_id: string | null; essay_id: string | null; article_id?: string | null },
	opts: AttachOpts = {}
): Promise<{ ok: true; sourceId: string; revived: boolean } | { ok: false; message: string }> {
	const catalog = catalogTarget(target);
	if (!catalog) return { ok: false, message: 'Pick a catalog row.' };
	const { col, val } = catalog;

	let lookup = supabase
		.from('study_sources')
		.select('id, deleted_at')
		.eq(col, val)
		.order('created_at', { ascending: false });
	lookup = parent.kind === 'paper' ? lookup.eq('paper_id', parent.id) : lookup.eq('sermon_id', parent.id);
	const { data: existingRows, error: existErr } = await lookup;

	if (existErr) {
		console.error('[papers] attachSource lookup', existErr);
		return { ok: false, message: existErr.message };
	}

	const rows = (existingRows ?? []) as { id: string; deleted_at: string | null }[];
	const live = rows.find((r) => r.deleted_at === null);
	if (live) {
		return { ok: false, message: 'Already attached to this study.' };
	}

	const dead = rows[0];
	if (dead) {
		const patch: {
			deleted_at: null;
			group_id: string | null;
			notes?: string | null;
			usage?: StudyUsage;
		} = {
			deleted_at: null,
			group_id: opts.groupId !== undefined ? opts.groupId : null
		};
		if (opts.writeNotes) patch.notes = opts.notes ?? null;
		if (opts.usage) patch.usage = opts.usage;
		const { error: reviveErr } = await supabase
			.from('study_sources')
			.update(patch as never)
			.eq('id', dead.id);
		if (reviveErr) {
			console.error('[papers] attachSource revive', reviveErr);
			return { ok: false, message: reviveErr.message };
		}
		return { ok: true, sourceId: dead.id, revived: true };
	}

	const { data: inserted, error: insErr } = await supabase
		.from('study_sources')
		.insert({
			paper_id: parent.kind === 'paper' ? parent.id : null,
			sermon_id: parent.kind === 'sermon' ? parent.id : null,
			book_id: target.book_id,
			essay_id: target.essay_id,
			article_id: target.article_id ?? null,
			group_id: opts.groupId ?? null,
			notes: opts.writeNotes ? (opts.notes ?? null) : null,
			usage: opts.usage ?? 'candidate',
			created_by: userId
		} as never)
		.select('id')
		.single();

	if (insErr || !inserted) {
		console.error('[papers] attachSource insert', insErr);
		return { ok: false, message: insErr?.message ?? 'Could not attach source.' };
	}
	return { ok: true, sourceId: (inserted as { id: string }).id, revived: false };
}

async function assertStudyLive(
	supabase: SupabaseClient,
	parent: StudyParent
): Promise<{ ok: true } | { ok: false; message: string }> {
	const table = parent.kind === 'paper' ? 'papers' : 'sermons';
	const { data, error } = await supabase
		.from(table)
		.select('id')
		.eq('id', parent.id)
		.is('deleted_at', null)
		.maybeSingle();
	if (error) {
		console.error('[studies] assertStudyLive', error);
		return { ok: false, message: error.message };
	}
	if (!data) {
		return { ok: false, message: parent.kind === 'paper' ? 'Paper not found.' : 'Sermon not found.' };
	}
	return { ok: true };
}

export async function addPaperSourceAction(
	supabase: SupabaseClient,
	userId: string,
	fd: FormData
) {
	const parent = readStudyParent(fd);
	if (!parent) {
		return fail(400, { kind: 'addPaperSource' as const, message: 'Invalid study.' });
	}
	const ids = parentIds(parent);

	const book_id = trimOrNull(fd.get('book_id'));
	const essay_id = trimOrNull(fd.get('essay_id'));
	const article_id = trimOrNull(fd.get('article_id'));
	const provided = [book_id, essay_id, article_id].filter((v) => v !== null);
	if (provided.length !== 1 || !UUID_RE.test(provided[0]!)) {
		return fail(400, {
			kind: 'addPaperSource' as const,
			...ids,
			message: 'Pick exactly one book, essay, or article.'
		});
	}

	const parentOk = await assertStudyLive(supabase, parent);
	if (!parentOk.ok) {
		return fail(400, { kind: 'addPaperSource' as const, ...ids, message: parentOk.message });
	}

	const table = book_id ? 'books' : essay_id ? 'essays' : 'journal_articles';
	const targetId = book_id ?? essay_id ?? article_id!;
	const { data: target, error: targetErr } = await supabase
		.from(table)
		.select('id')
		.eq('id', targetId)
		.is('deleted_at', null)
		.maybeSingle();
	if (targetErr) {
		console.error('[papers] addPaperSource target', targetErr);
		return fail(500, { kind: 'addPaperSource' as const, ...ids, message: targetErr.message });
	}
	if (!target) {
		return fail(404, {
			kind: 'addPaperSource' as const,
			...ids,
			message: book_id ? 'Book not found.' : essay_id ? 'Essay not found.' : 'Article not found.'
		});
	}

	const attached = await attachSource(supabase, userId, parent, {
		book_id,
		essay_id,
		article_id
	});
	if (!attached.ok) {
		return fail(400, { kind: 'addPaperSource' as const, ...ids, message: attached.message });
	}

	return {
		kind: 'addPaperSource' as const,
		success: true as const,
		...ids,
		sourceId: attached.sourceId
	};
}

export async function updatePaperSourceNotesAction(supabase: SupabaseClient, fd: FormData) {
	const sourceId = trimOrNull(fd.get('source_id'));
	if (!sourceId || !UUID_RE.test(sourceId)) {
		return fail(400, { kind: 'updatePaperSourceNotes' as const, message: 'Invalid source.' });
	}

	// Verbatim (decision 410): the notes editor autosaves what was typed. Only a
	// blank box clears the column. The editor sends nothing when the text is unchanged.
	const notes = sourceNotesValue(fd.get('notes'));
	if (notes !== null && notes.length > SOURCE_NOTES_MAX) {
		return fail(400, {
			kind: 'updatePaperSourceNotes' as const,
			sourceId,
			message: `Notes are limited to ${SOURCE_NOTES_MAX.toLocaleString('en-US')} characters.`
		});
	}

	const { data, error } = await supabase
		.from('study_sources')
		.update({ notes } as never)
		.eq('id', sourceId)
		.is('deleted_at', null)
		.select('id');

	if (error) {
		console.error('[papers] updatePaperSourceNotes', error);
		return fail(500, {
			kind: 'updatePaperSourceNotes' as const,
			sourceId,
			message: error.message
		});
	}
	// RLS (owner-only write) or a removed source updates nothing without an error.
	if (!data || data.length === 0) {
		return fail(404, {
			kind: 'updatePaperSourceNotes' as const,
			sourceId,
			message: 'Source not found, or you cannot edit it.'
		});
	}

	return { kind: 'updatePaperSourceNotes' as const, success: true as const, sourceId, notes };
}

export async function removePaperSourceAction(supabase: SupabaseClient, fd: FormData) {
	const sourceId = trimOrNull(fd.get('source_id'));
	if (!sourceId || !UUID_RE.test(sourceId)) {
		return fail(400, { kind: 'removePaperSource' as const, message: 'Invalid source.' });
	}

	const { error } = await supabase
		.from('study_sources')
		.update({ deleted_at: new Date().toISOString() } as never)
		.eq('id', sourceId)
		.is('deleted_at', null);

	if (error) {
		console.error('[papers] removePaperSource', error);
		return fail(500, { kind: 'removePaperSource' as const, sourceId, message: error.message });
	}

	return { kind: 'removePaperSource' as const, success: true as const, sourceId };
}

// ─── Research groups ───────────────────────────────────────────────────────

export async function createPaperGroupAction(
	supabase: SupabaseClient,
	userId: string,
	fd: FormData
) {
	const parent = readStudyParent(fd);
	if (!parent) {
		return fail(400, { kind: 'createPaperGroup' as const, message: 'Invalid study.' });
	}
	const ids = parentIds(parent);

	const name = trimOrNull(fd.get('name'));
	if (!name) {
		return fail(400, {
			kind: 'createPaperGroup' as const,
			...ids,
			message: 'Group name is required.'
		});
	}

	const parentOk = await assertStudyLive(supabase, parent);
	if (!parentOk.ok) {
		return fail(400, { kind: 'createPaperGroup' as const, ...ids, message: parentOk.message });
	}

	let countQuery = supabase
		.from('study_research_groups')
		.select('id', { count: 'exact', head: true })
		.is('deleted_at', null);
	countQuery =
		parent.kind === 'paper'
			? countQuery.eq('paper_id', parent.id)
			: countQuery.eq('sermon_id', parent.id);
	const { count, error: countErr } = await countQuery;
	if (countErr) console.error('[papers] createPaperGroup count', countErr);

	const { data: inserted, error: insErr } = await supabase
		.from('study_research_groups')
		.insert({
			paper_id: parent.kind === 'paper' ? parent.id : null,
			sermon_id: parent.kind === 'sermon' ? parent.id : null,
			name,
			sort_order: count ?? 0,
			created_by: userId
		} as never)
		.select('id')
		.single();

	if (insErr || !inserted) {
		console.error('[papers] createPaperGroup', insErr);
		return fail(500, {
			kind: 'createPaperGroup' as const,
			...ids,
			message: insErr?.message ?? 'Could not create group.'
		});
	}

	return {
		kind: 'createPaperGroup' as const,
		success: true as const,
		...ids,
		groupId: (inserted as { id: string }).id
	};
}

export async function renamePaperGroupAction(supabase: SupabaseClient, fd: FormData) {
	const groupId = trimOrNull(fd.get('group_id'));
	if (!groupId || !UUID_RE.test(groupId)) {
		return fail(400, { kind: 'renamePaperGroup' as const, message: 'Invalid group.' });
	}

	const name = trimOrNull(fd.get('name'));
	if (!name) {
		return fail(400, {
			kind: 'renamePaperGroup' as const,
			groupId,
			message: 'Group name is required.'
		});
	}

	const { error } = await supabase
		.from('study_research_groups')
		.update({ name } as never)
		.eq('id', groupId)
		.is('deleted_at', null);

	if (error) {
		console.error('[papers] renamePaperGroup', error);
		return fail(500, { kind: 'renamePaperGroup' as const, groupId, message: error.message });
	}

	return { kind: 'renamePaperGroup' as const, success: true as const, groupId };
}

/** Rewrite sort_order from an ordered id array (project_links precedent). */
export async function reorderPaperGroupsAction(supabase: SupabaseClient, fd: FormData) {
	const parent = readStudyParent(fd);
	if (!parent) {
		return fail(400, { kind: 'reorderPaperGroups' as const, message: 'Invalid study.' });
	}
	const ids = parentIds(parent);

	let orderIds: string[] = [];
	try {
		const parsed = JSON.parse(String(fd.get('order') ?? '[]')) as unknown;
		if (!Array.isArray(parsed)) throw new Error('not array');
		orderIds = parsed.filter((x): x is string => typeof x === 'string' && UUID_RE.test(x));
	} catch {
		return fail(400, {
			kind: 'reorderPaperGroups' as const,
			...ids,
			message: 'Invalid order payload.'
		});
	}

	for (let i = 0; i < orderIds.length; i++) {
		let update = supabase
			.from('study_research_groups')
			.update({ sort_order: i } as never)
			.eq('id', orderIds[i])
			.is('deleted_at', null);
		update = parent.kind === 'paper' ? update.eq('paper_id', parent.id) : update.eq('sermon_id', parent.id);
		const { error } = await update;
		if (error) {
			console.error('[papers] reorderPaperGroups', error);
			return fail(500, {
				kind: 'reorderPaperGroups' as const,
				...ids,
				message: error.message
			});
		}
	}

	return { kind: 'reorderPaperGroups' as const, success: true as const, ...ids };
}

/**
 * G1 (decision 190): soft-deleting a group nulls `study_sources.group_id`
 * first — sources survive ungrouped, never blocked and never deleted with
 * the group. Null-out runs before the group delete so a partial failure
 * leaves sources ungrouped with the group still live (retryable).
 */
export async function softDeletePaperGroupAction(supabase: SupabaseClient, fd: FormData) {
	const groupId = trimOrNull(fd.get('group_id'));
	if (!groupId || !UUID_RE.test(groupId)) {
		return fail(400, { kind: 'softDeletePaperGroup' as const, message: 'Invalid group.' });
	}

	const { error: srcErr } = await supabase
		.from('study_sources')
		.update({ group_id: null } as never)
		.eq('group_id', groupId)
		.is('deleted_at', null);
	if (srcErr) {
		console.error('[papers] softDeletePaperGroup ungroup', srcErr);
		return fail(500, {
			kind: 'softDeletePaperGroup' as const,
			groupId,
			message: srcErr.message
		});
	}

	const { error: delErr } = await supabase
		.from('study_research_groups')
		.update({ deleted_at: new Date().toISOString() } as never)
		.eq('id', groupId)
		.is('deleted_at', null);
	if (delErr) {
		console.error('[papers] softDeletePaperGroup', delErr);
		return fail(500, {
			kind: 'softDeletePaperGroup' as const,
			groupId,
			message: delErr.message
		});
	}

	return { kind: 'softDeletePaperGroup' as const, success: true as const, groupId };
}

/** Move a source into a group (or ungroup with empty group_id). Group must belong to the source's paper. */
export async function setPaperSourceGroupAction(supabase: SupabaseClient, fd: FormData) {
	const sourceId = trimOrNull(fd.get('source_id'));
	if (!sourceId || !UUID_RE.test(sourceId)) {
		return fail(400, { kind: 'setPaperSourceGroup' as const, message: 'Invalid source.' });
	}

	const groupId = trimOrNull(fd.get('group_id'));
	if (groupId && !UUID_RE.test(groupId)) {
		return fail(400, {
			kind: 'setPaperSourceGroup' as const,
			sourceId,
			message: 'Invalid group.'
		});
	}

	if (groupId) {
		const [sourceRes, groupRes] = await Promise.all([
			supabase
				.from('study_sources')
				.select('paper_id, sermon_id')
				.eq('id', sourceId)
				.is('deleted_at', null)
				.maybeSingle(),
			supabase
				.from('study_research_groups')
				.select('paper_id, sermon_id')
				.eq('id', groupId)
				.is('deleted_at', null)
				.maybeSingle()
		]);

		if (sourceRes.error || groupRes.error) {
			const err = sourceRes.error ?? groupRes.error;
			console.error('[papers] setPaperSourceGroup lookup', err);
			return fail(500, {
				kind: 'setPaperSourceGroup' as const,
				sourceId,
				message: err!.message
			});
		}
		if (!sourceRes.data) {
			return fail(404, {
				kind: 'setPaperSourceGroup' as const,
				sourceId,
				message: 'Source not found.'
			});
		}
		const sourceParent = sourceRes.data as { paper_id: string | null; sermon_id: string | null };
		const groupParent = groupRes.data as { paper_id: string | null; sermon_id: string | null } | null;
		const sameParent =
			!!groupParent &&
			((sourceParent.paper_id != null && sourceParent.paper_id === groupParent.paper_id) ||
				(sourceParent.sermon_id != null && sourceParent.sermon_id === groupParent.sermon_id));
		if (!sameParent) {
			return fail(400, {
				kind: 'setPaperSourceGroup' as const,
				sourceId,
				message: 'Group not found on this study.'
			});
		}
	}

	const { error } = await supabase
		.from('study_sources')
		.update({ group_id: groupId } as never)
		.eq('id', sourceId)
		.is('deleted_at', null);

	if (error) {
		console.error('[papers] setPaperSourceGroup', error);
		return fail(500, { kind: 'setPaperSourceGroup' as const, sourceId, message: error.message });
	}

	return { kind: 'setPaperSourceGroup' as const, success: true as const, sourceId };
}

/**
 * Free-form not-owned stub ([103] pattern, free-text instead of the curated
 * queue): create `books` row with `owned=false`, `needs_review=false`,
 * optional author + year, then attach to the paper. If a live book already
 * matches the normalized title, attach that instead of duplicating.
 */
export async function createNotOwnedSourceAction(
	supabase: SupabaseClient,
	userId: string,
	fd: FormData
) {
	const parent = readStudyParent(fd);
	if (!parent) {
		return fail(400, { kind: 'createNotOwnedSource' as const, message: 'Invalid study.' });
	}
	const ids = parentIds(parent);

	const title = trimOrNull(fd.get('title'));
	if (!title) {
		return fail(400, {
			kind: 'createNotOwnedSource' as const,
			...ids,
			message: 'Title is required.'
		});
	}

	const yearRaw = trimOrNull(fd.get('year'));
	let year: number | null = null;
	if (yearRaw) {
		const parsed = Number.parseInt(yearRaw, 10);
		if (!Number.isFinite(parsed) || parsed < 1000 || parsed > 2100) {
			return fail(400, {
				kind: 'createNotOwnedSource' as const,
				...ids,
				message: 'Invalid year.'
			});
		}
		year = parsed;
	}
	const isbn = normalizeIsbnDigits(trimOrNull(fd.get('isbn')) ?? '');

	const parentOk = await assertStudyLive(supabase, parent);
	if (!parentOk.ok) {
		return fail(400, {
			kind: 'createNotOwnedSource' as const,
			...ids,
			message: parentOk.message
		});
	}

	// Dedupe against live catalog by normalized title (queue-stub precedent).
	const titleNorm = normalizeTitleKey(title);
	const { data: existingBooks, error: existErr } = await supabase
		.from('books')
		.select('id, title')
		.is('deleted_at', null)
		.limit(5000);
	if (existErr) {
		console.error('[papers] createNotOwnedSource existing', existErr);
		return fail(500, {
			kind: 'createNotOwnedSource' as const,
			...ids,
			message: existErr.message
		});
	}
	const already = (existingBooks ?? []).find(
		(r) => normalizeTitleKey(String((r as { title: string | null }).title ?? '')) === titleNorm
	);

	let bookId: string;
	let alreadyExisted = false;

	if (already) {
		bookId = (already as { id: string }).id;
		alreadyExisted = true;
	} else {
		const { data: bookRow, error: insErr } = await supabase
			.from('books')
			.insert({
				title,
				owned: false,
				needs_review: false,
				needs_review_note: null,
				language: 'english',
				reading_status: 'unread',
				work_type: 'monograph',
				copy_count: 1,
				year,
				isbn,
				created_by: userId
			} as never)
			.select('id')
			.single();

		if (insErr || !bookRow) {
			console.error('[papers] createNotOwnedSource insert', insErr);
			return fail(500, {
				kind: 'createNotOwnedSource' as const,
				...ids,
				message: insErr?.message ?? 'Could not create stub.'
			});
		}
		bookId = (bookRow as { id: string }).id;

		const author = trimOrNull(fd.get('author'));
		if (author) {
			const parsed = parseTypedName(author);
			if (parsed) {
				try {
					const { personId } = await findOrCreatePerson(supabase, parsed, userId);
					const { error: authErr } = await supabase.from('book_authors').insert({
						book_id: bookId,
						person_id: personId,
						role: 'author',
						sort_order: 0
					} as never);
					if (authErr) console.error('[papers] createNotOwnedSource author', authErr);
				} catch (e) {
					console.error('[papers] createNotOwnedSource person', e);
				}
			}
		}
	}

	const attached = await attachSource(supabase, userId, parent, {
		book_id: bookId,
		essay_id: null
	});
	if (!attached.ok) {
		return fail(400, {
			kind: 'createNotOwnedSource' as const,
			...ids,
			message: alreadyExisted
				? `“${title}” is already in the catalog and ${attached.message.toLowerCase()}`
				: attached.message
		});
	}

	return {
		kind: 'createNotOwnedSource' as const,
		success: true as const,
		...ids,
		bookId,
		sourceId: attached.sourceId,
		alreadyExisted
	};
}

function parseYear(raw: string | null): number | null | 'invalid' {
	if (!raw) return null;
	const parsed = Number.parseInt(raw, 10);
	if (!Number.isFinite(parsed) || parsed < 1000 || parsed > 2100) return 'invalid';
	return parsed;
}

/**
 * Create a journal article (or attach one that already has this DOI) as a
 * candidate source. The sheet always shows the prefill before this runs.
 */
export async function createJournalArticleSourceAction(
	supabase: SupabaseClient,
	userId: string,
	fd: FormData
) {
	const parent = readStudyParent(fd);
	if (!parent) {
		return fail(400, { kind: 'createJournalArticleSource' as const, message: 'Invalid study.' });
	}
	const ids = parentIds(parent);
	const title = trimOrNull(fd.get('title'));
	const journalTitle = trimOrNull(fd.get('journal_title'));
	if (!title || !journalTitle) {
		return fail(400, {
			kind: 'createJournalArticleSource' as const,
			...ids,
			message: 'Title and journal are required.'
		});
	}
	const year = parseYear(trimOrNull(fd.get('year')));
	if (year === 'invalid') {
		return fail(400, {
			kind: 'createJournalArticleSource' as const,
			...ids,
			message: 'Invalid year.'
		});
	}
	const doi = trimOrNull(fd.get('doi'))?.toLowerCase() ?? null;
	const parentOk = await assertStudyLive(supabase, parent);
	if (!parentOk.ok) {
		return fail(400, {
			kind: 'createJournalArticleSource' as const,
			...ids,
			message: parentOk.message
		});
	}

	let articleId: string | null = null;
	let alreadyExisted = false;
	if (doi) {
		const { data, error } = await supabase
			.from('journal_articles')
			.select('id, doi')
			.ilike('doi', doi)
			.is('deleted_at', null)
			.limit(1);
		if (error) {
			console.error('[papers] createJournalArticleSource doi', error);
			return fail(500, {
				kind: 'createJournalArticleSource' as const,
				...ids,
				message: error.message
			});
		}
		const row = (data ?? [])[0] as { id: string } | undefined;
		if (row) {
			articleId = row.id;
			alreadyExisted = true;
		}
	}
	if (!articleId) {
		const { data: existing, error: existErr } = await supabase
			.from('journal_articles')
			.select('id, title, journal_title')
			.is('deleted_at', null)
			.limit(2000);
		if (existErr) {
			console.error('[papers] createJournalArticleSource existing', existErr);
			return fail(500, {
				kind: 'createJournalArticleSource' as const,
				...ids,
				message: existErr.message
			});
		}
		const titleKey = normalizeTitleKey(title);
		const journalKey = normalizeTitleKey(journalTitle);
		const match = (existing ?? []).find((row) => {
			const item = row as { id: string; title: string; journal_title: string };
			return (
				normalizeTitleKey(item.title) === titleKey &&
				normalizeTitleKey(item.journal_title) === journalKey
			);
		}) as { id: string } | undefined;
		if (match) {
			articleId = match.id;
			alreadyExisted = true;
		}
	}

	if (!articleId) {
		const { data: inserted, error: insErr } = await supabase
			.from('journal_articles')
			.insert({
				title,
				journal_title: journalTitle,
				volume: trimOrNull(fd.get('volume')),
				issue: trimOrNull(fd.get('issue')),
				year,
				page_start: trimOrNull(fd.get('page_start')),
				page_end: trimOrNull(fd.get('page_end')),
				doi,
				created_by: userId
			} as never)
			.select('id')
			.single();
		if (insErr || !inserted) {
			console.error('[papers] createJournalArticleSource insert', insErr);
			return fail(500, {
				kind: 'createJournalArticleSource' as const,
				...ids,
				message: insErr?.message ?? 'Could not create the article.'
			});
		}
		articleId = (inserted as { id: string }).id;
		const authors = splitAuthorString(trimOrNull(fd.get('authors')) ?? '');
		let sort = 0;
		for (const author of authors) {
			const parsed = parseTypedName(author);
			if (!parsed) continue;
			try {
				const { personId } = await findOrCreatePerson(supabase, parsed, userId);
				const { error: authErr } = await supabase.from('journal_article_authors').insert({
					article_id: articleId,
					person_id: personId,
					role: 'author',
					sort_order: sort,
					created_by: userId
				} as never);
				if (authErr) console.error('[papers] createJournalArticleSource author', authErr);
				else sort += 1;
			} catch (e) {
				console.error('[papers] createJournalArticleSource person', e);
			}
		}
	}

	const attached = await attachSource(supabase, userId, parent, {
		book_id: null,
		essay_id: null,
		article_id: articleId
	});
	if (!attached.ok) {
		return fail(400, {
			kind: 'createJournalArticleSource' as const,
			...ids,
			message: alreadyExisted
				? `That article is already in the catalog and ${attached.message.toLowerCase()}`
				: attached.message
		});
	}
	return {
		kind: 'createJournalArticleSource' as const,
		success: true as const,
		...ids,
		articleId,
		sourceId: attached.sourceId,
		alreadyExisted
	};
}

const IMPORT_ITEM_CAP = 200;

type ImportItem = {
	book_id: string | null;
	essay_id: string | null;
	article_id: string | null;
	notes: string | null;
	writeNotes: boolean;
};

function parseImportItems(raw: FormDataEntryValue | null): { ok: true; items: ImportItem[] } | { ok: false; message: string } {
	if (typeof raw !== 'string' || !raw.trim()) {
		return { ok: false, message: 'Select at least one source.' };
	}
	let parsed: unknown;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return { ok: false, message: 'Could not read the import list.' };
	}
	if (!Array.isArray(parsed) || parsed.length === 0) {
		return { ok: false, message: 'Select at least one source.' };
	}
	if (parsed.length > IMPORT_ITEM_CAP) {
		return { ok: false, message: `Import at most ${IMPORT_ITEM_CAP} sources at a time.` };
	}
	const items: ImportItem[] = [];
	for (const row of parsed) {
		if (!row || typeof row !== 'object') {
			return { ok: false, message: 'Invalid import row.' };
		}
		const book_id = trimOrNull((row as { book_id?: unknown }).book_id as FormDataEntryValue);
		const essay_id = trimOrNull((row as { essay_id?: unknown }).essay_id as FormDataEntryValue);
		const article_id = trimOrNull((row as { article_id?: unknown }).article_id as FormDataEntryValue);
		const picked = [book_id, essay_id, article_id].filter((id) => id !== null);
		if (picked.length !== 1) {
			return { ok: false, message: 'Each import row needs a book, an essay, or an article.' };
		}
		if (book_id && !UUID_RE.test(book_id)) return { ok: false, message: 'Invalid book.' };
		if (essay_id && !UUID_RE.test(essay_id)) return { ok: false, message: 'Invalid essay.' };
		if (article_id && !UUID_RE.test(article_id)) return { ok: false, message: 'Invalid article.' };
		const notesRaw = (row as { notes?: unknown }).notes;
		const notes = typeof notesRaw === 'string' ? trimOrNull(notesRaw) : null;
		const writeFlag = (row as { write_notes?: unknown }).write_notes === true;
		items.push({
			book_id,
			essay_id,
			article_id,
			notes,
			writeNotes: writeFlag || typeof notesRaw === 'string'
		});
	}
	return { ok: true, items };
}

async function findOrCreateImportGroup(
	supabase: SupabaseClient,
	userId: string,
	parent: StudyParent,
	name: string
): Promise<{ ok: true; groupId: string } | { ok: false; message: string }> {
	let existingQuery = supabase
		.from('study_research_groups')
		.select('id')
		.eq('name', name)
		.is('deleted_at', null)
		.order('sort_order', { ascending: true })
		.limit(1);
	existingQuery =
		parent.kind === 'paper'
			? existingQuery.eq('paper_id', parent.id)
			: existingQuery.eq('sermon_id', parent.id);
	const { data: existing, error: existErr } = await existingQuery;
	if (existErr) {
		console.error('[papers] import group lookup', existErr);
		return { ok: false, message: existErr.message };
	}
	const found = (existing ?? [])[0] as { id: string } | undefined;
	if (found) return { ok: true, groupId: found.id };

	let countQuery = supabase
		.from('study_research_groups')
		.select('id', { count: 'exact', head: true })
		.is('deleted_at', null);
	countQuery =
		parent.kind === 'paper' ? countQuery.eq('paper_id', parent.id) : countQuery.eq('sermon_id', parent.id);
	const { count, error: countErr } = await countQuery;
	if (countErr) console.error('[papers] import group count', countErr);

	const { data: inserted, error: insErr } = await supabase
		.from('study_research_groups')
		.insert({
			paper_id: parent.kind === 'paper' ? parent.id : null,
			sermon_id: parent.kind === 'sermon' ? parent.id : null,
			name,
			sort_order: count ?? 0,
			created_by: userId
		} as never)
		.select('id')
		.single();
	if (insErr || !inserted) {
		console.error('[papers] import group insert', insErr);
		return { ok: false, message: insErr?.message ?? 'Could not create the research group.' };
	}
	return { ok: true, groupId: (inserted as { id: string }).id };
}

export async function importPaperSourcesAction(
	supabase: SupabaseClient,
	userId: string,
	fd: FormData
) {
	const parent = readStudyParent(fd);
	if (!parent) {
		return fail(400, { kind: 'importPaperSources' as const, message: 'Invalid study.' });
	}
	const ids = parentIds(parent);
	const groupName = trimOrNull(fd.get('group_name'));
	if (!groupName) {
		return fail(400, {
			kind: 'importPaperSources' as const,
			...ids,
			message: 'Group name is required.'
		});
	}
	const parsed = parseImportItems(fd.get('items'));
	if (!parsed.ok) {
		return fail(400, { kind: 'importPaperSources' as const, ...ids, message: parsed.message });
	}
	const parentOk = await assertStudyLive(supabase, parent);
	if (!parentOk.ok) {
		return fail(400, { kind: 'importPaperSources' as const, ...ids, message: parentOk.message });
	}
	const group = await findOrCreateImportGroup(supabase, userId, parent, groupName);
	if (!group.ok) {
		return fail(500, { kind: 'importPaperSources' as const, ...ids, message: group.message });
	}

	let imported = 0;
	for (const item of parsed.items) {
		const attached = await attachSource(
			supabase,
			userId,
			parent,
			{ book_id: item.book_id, essay_id: item.essay_id, article_id: item.article_id },
			{
				groupId: group.groupId,
				notes: item.notes,
				writeNotes: item.writeNotes,
				usage: 'candidate'
			}
		);
		if (!attached.ok) {
			if (attached.message.includes('Already attached')) continue;
			return fail(400, {
				kind: 'importPaperSources' as const,
				...ids,
				message: attached.message
			});
		}
		imported += 1;
	}

	return {
		kind: 'importPaperSources' as const,
		success: true as const,
		...ids,
		imported,
		groupName
	};
}

export async function setPaperSourceUsageAction(supabase: SupabaseClient, fd: FormData) {
	const sourceId = trimOrNull(fd.get('source_id'));
	if (!sourceId || !UUID_RE.test(sourceId)) {
		return fail(400, { kind: 'setPaperSourceUsage' as const, message: 'Invalid source.' });
	}
	const usage = parseStudyUsage(trimOrNull(fd.get('usage')));
	const requested = trimOrNull(fd.get('usage'));
	if (!requested || parseStudyUsage(requested) !== requested) {
		return fail(400, { kind: 'setPaperSourceUsage' as const, sourceId, message: 'Invalid usage.' });
	}
	const { error } = await supabase
		.from('study_sources')
		.update({ usage } as never)
		.eq('id', sourceId)
		.is('deleted_at', null);
	if (error) {
		console.error('[papers] setPaperSourceUsage', error);
		return fail(500, { kind: 'setPaperSourceUsage' as const, sourceId, message: error.message });
	}
	return { kind: 'setPaperSourceUsage' as const, success: true as const, sourceId, usage };
}

/**
 * Gut-feel triage ([411]). Blank `triage_rating` clears to unrated. Writes only
 * `study_sources.triage_rating`; `usage` and the bibliography are untouched.
 * Owner-only via the study_sources RLS write policy, like usage.
 */
export async function setPaperSourceTriageAction(supabase: SupabaseClient, fd: FormData) {
	const sourceId = trimOrNull(fd.get('source_id'));
	if (!sourceId || !UUID_RE.test(sourceId)) {
		return fail(400, { kind: 'setPaperSourceTriage' as const, message: 'Invalid source.' });
	}
	const parsed = readStudyTriageInput(fd.get('triage_rating'));
	if (!parsed.ok) {
		return fail(400, {
			kind: 'setPaperSourceTriage' as const,
			sourceId,
			message: 'Invalid rating.'
		});
	}
	const { data, error } = await supabase
		.from('study_sources')
		.update({ triage_rating: parsed.rating } as never)
		.eq('id', sourceId)
		.is('deleted_at', null)
		.select('id');
	if (error) {
		console.error('[papers] setPaperSourceTriage', error);
		return fail(500, { kind: 'setPaperSourceTriage' as const, sourceId, message: error.message });
	}
	if (!data || data.length === 0) {
		return fail(404, {
			kind: 'setPaperSourceTriage' as const,
			sourceId,
			message: 'Source not found.'
		});
	}
	return {
		kind: 'setPaperSourceTriage' as const,
		success: true as const,
		sourceId,
		triageRating: parsed.rating
	};
}

export async function restorePaperSourceAction(supabase: SupabaseClient, fd: FormData) {
	const sourceId = trimOrNull(fd.get('source_id'));
	if (!sourceId || !UUID_RE.test(sourceId)) {
		return fail(400, { kind: 'restorePaperSource' as const, message: 'Invalid source.' });
	}
	const { data, error } = await supabase
		.from('study_sources')
		.select('id, paper_id, sermon_id, book_id, essay_id, article_id, deleted_at')
		.eq('id', sourceId)
		.maybeSingle();
	if (error) {
		console.error('[papers] restorePaperSource', error);
		return fail(500, { kind: 'restorePaperSource' as const, sourceId, message: error.message });
	}
	const row = data as {
		id: string;
		paper_id: string | null;
		sermon_id: string | null;
		book_id: string | null;
		essay_id: string | null;
		article_id: string | null;
		deleted_at: string | null;
	} | null;
	const parentId = row?.paper_id ?? row?.sermon_id ?? null;
	if (!row || !parentId) {
		return fail(404, { kind: 'restorePaperSource' as const, sourceId, message: 'Source not found.' });
	}
	if (row.deleted_at === null) {
		return { kind: 'restorePaperSource' as const, success: true as const, sourceId };
	}
	const catalog = catalogTarget(row);
	if (!catalog) {
		return fail(400, { kind: 'restorePaperSource' as const, sourceId, message: 'Source has no catalog row.' });
	}
	let liveQuery = supabase
		.from('study_sources')
		.select('id')
		.eq(catalog.col, catalog.val)
		.is('deleted_at', null)
		.limit(1);
	liveQuery = row.paper_id ? liveQuery.eq('paper_id', row.paper_id) : liveQuery.eq('sermon_id', parentId);
	const { data: live, error: liveErr } = await liveQuery;
	if (liveErr) {
		console.error('[papers] restorePaperSource live', liveErr);
		return fail(500, { kind: 'restorePaperSource' as const, sourceId, message: liveErr.message });
	}
	if ((live ?? []).length > 0) {
		return fail(400, {
			kind: 'restorePaperSource' as const,
			sourceId,
			message: 'That source is already on this study.'
		});
	}
	const { error: updErr } = await supabase
		.from('study_sources')
		.update({ deleted_at: null } as never)
		.eq('id', sourceId);
	if (updErr) {
		console.error('[papers] restorePaperSource update', updErr);
		return fail(500, { kind: 'restorePaperSource' as const, sourceId, message: updErr.message });
	}
	return { kind: 'restorePaperSource' as const, success: true as const, sourceId };
}

export async function setPaperStatusAction(supabase: SupabaseClient, fd: FormData) {
	const paperId = trimOrNull(fd.get('paper_id'));
	if (!paperId || !UUID_RE.test(paperId)) {
		return fail(400, { kind: 'setPaperStatus' as const, message: 'Invalid paper.' });
	}
	const status = parsePaperStatus(trimOrNull(fd.get('status')));
	if (!status) {
		return fail(400, { kind: 'setPaperStatus' as const, paperId, message: 'Invalid status.' });
	}
	const { data, error } = await supabase
		.from('papers')
		.select('status')
		.eq('id', paperId)
		.is('deleted_at', null)
		.maybeSingle();
	if (error) {
		console.error('[papers] setPaperStatus read', error);
		return fail(500, { kind: 'setPaperStatus' as const, paperId, message: error.message });
	}
	if (!data) {
		return fail(404, { kind: 'setPaperStatus' as const, paperId, message: 'Paper not found.' });
	}
	const previousStatus = parsePaperStatus((data as { status: string }).status) ?? 'researching';
	const { error: updErr } = await supabase
		.from('papers')
		.update({ status } as never)
		.eq('id', paperId)
		.is('deleted_at', null);
	if (updErr) {
		console.error('[papers] setPaperStatus', updErr);
		return fail(500, { kind: 'setPaperStatus' as const, paperId, message: updErr.message });
	}
	return {
		kind: 'setPaperStatus' as const,
		success: true as const,
		paperId,
		status,
		previousStatus
	};
}

/**
 * Sets with `default_for` containing `sermon` land as candidate rows.
 * Systematic Theology is the seeded case. Excludes are already absent from
 * `included`. An empty include list attaches nothing.
 */
export async function attachDefaultSetsForSermon(
	supabase: SupabaseClient,
	userId: string,
	sermonId: string
): Promise<{ ok: true; attached: number } | { ok: false; message: string }> {
	const { data, error } = await supabase
		.from('resource_sets')
		.select('id')
		.contains('default_for', ['sermon'])
		.is('deleted_at', null);
	if (error) {
		console.error('[sermons] default sets', error);
		return { ok: false, message: error.message };
	}
	const parent: StudyParent = { kind: 'sermon', id: sermonId };
	let attached = 0;
	for (const row of (data ?? []) as { id: string }[]) {
		const detail = await loadResourceSetDetail(supabase, row.id);
		if (!detail.set) return { ok: false, message: detail.error ?? 'Set not found.' };
		const allMembers = sourcesForDefaultAttach(detail.set.included);
		// Dated (`avoid`) sources never auto-attach ([387]).
		const members = dropAvoidedDefaultAttach(
			allMembers,
			allMembers.length > 0 ? await loadCitationGuidanceByRef(supabase, allMembers) : new Map()
		);
		if (members.length === 0) continue;
		const group = await findOrCreateImportGroup(supabase, userId, parent, detail.set.name);
		if (!group.ok) return group;
		for (const member of members) {
			const result = await attachSource(
				supabase,
				userId,
				parent,
				{ book_id: member.bookId, essay_id: member.essayId },
				{ groupId: group.groupId, usage: 'candidate' }
			);
			if (!result.ok) {
				if (result.message.includes('Already attached')) continue;
				return result;
			}
			attached += 1;
		}
	}
	return { ok: true, attached };
}
