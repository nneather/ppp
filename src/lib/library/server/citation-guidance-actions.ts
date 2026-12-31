/**
 * Owner-only edit of citation guidance on a book or one of its articles
 * ([387] columns, [390] editor). Used by `/library/books/[id]?/updateCitationGuidance`.
 *
 * Runs on the caller's normal Supabase client so the existing books / essays
 * RLS still applies; the owner check here is the same `profiles.role` gate as
 * `updateBookPersonalFieldsAction` (defense in depth, not a replacement for RLS).
 */
import { fail } from '@sveltejs/kit';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
	CITATION_GUIDANCE_NOTE_MAX,
	CITATION_GUIDANCES,
	type CitationGuidance
} from '#lib/library/citation-guidance.ts';

const KIND = 'updateCitationGuidance' as const;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CitationGuidanceTarget = 'book' | 'essay';

export type ParsedCitationGuidanceForm =
	| {
			ok: true;
			target: CitationGuidanceTarget;
			id: string;
			guidance: CitationGuidance | null;
			note: string | null;
	  }
	| { ok: false; target: CitationGuidanceTarget | null; id: string; message: string };

/**
 * FormData fields:
 *   target   'book' | 'essay'
 *   id       uuid of the book or essay
 *   citation_guidance       recommended | historic_only | avoid | '' (None)
 *   citation_guidance_note  optional; ignored (cleared) when guidance is None
 */
export function parseCitationGuidanceForm(fd: FormData): ParsedCitationGuidanceForm {
	const targetRaw = String(fd.get('target') ?? '').trim();
	const target: CitationGuidanceTarget | null =
		targetRaw === 'book' || targetRaw === 'essay' ? targetRaw : null;
	const id = String(fd.get('id') ?? '').trim();

	if (!target) return { ok: false, target, id, message: 'Unknown target.' };
	if (!UUID_RE.test(id)) return { ok: false, target, id, message: 'Missing or invalid id.' };
	if (!fd.has('citation_guidance')) {
		return { ok: false, target, id, message: 'Choose a label or None.' };
	}

	const guidanceRaw = String(fd.get('citation_guidance') ?? '').trim();
	let guidance: CitationGuidance | null = null;
	if (guidanceRaw !== '' && guidanceRaw !== 'none') {
		if (!(CITATION_GUIDANCES as readonly string[]).includes(guidanceRaw)) {
			return { ok: false, target, id, message: 'Unknown citation guidance value.' };
		}
		guidance = guidanceRaw as CitationGuidance;
	}

	// None clears both fields, so a note never outlives its label.
	if (guidance === null) return { ok: true, target, id, guidance: null, note: null };

	const noteRaw = String(fd.get('citation_guidance_note') ?? '').trim();
	if (noteRaw.length > CITATION_GUIDANCE_NOTE_MAX) {
		return {
			ok: false,
			target,
			id,
			message: `Note is too long (max ${CITATION_GUIDANCE_NOTE_MAX} characters).`
		};
	}
	return { ok: true, target, id, guidance, note: noteRaw.length > 0 ? noteRaw : null };
}

/**
 * @param user      session user from `locals.safeGetSession()`; null → 401
 * @param pageBookId the `[id]` route param; a book edit must match it and an
 *                   essay edit must belong to it
 */
export async function updateCitationGuidanceAction(
	supabase: SupabaseClient,
	user: { id: string } | null,
	fd: FormData,
	pageBookId: string
) {
	if (!user) return fail(401, { kind: KIND, message: 'Unauthorized' });

	const parsed = parseCitationGuidanceForm(fd);
	const echo = { target: parsed.target, id: parsed.id };

	const { data: profileRow, error: profileError } = await supabase
		.from('profiles')
		.select('role')
		.eq('id', user.id)
		.maybeSingle();
	if (profileError) console.error(profileError);
	if (((profileRow as { role?: string | null } | null)?.role ?? null) !== 'owner') {
		return fail(403, {
			kind: KIND,
			...echo,
			message: 'Only the owner can edit citation guidance.'
		});
	}

	if (!parsed.ok) return fail(400, { kind: KIND, ...echo, message: parsed.message });

	if (!UUID_RE.test(pageBookId)) {
		return fail(400, { kind: KIND, ...echo, message: 'Invalid book.' });
	}
	if (parsed.target === 'book' && parsed.id !== pageBookId) {
		return fail(400, { kind: KIND, ...echo, message: 'Book mismatch.' });
	}

	const patch = {
		citation_guidance: parsed.guidance,
		citation_guidance_note: parsed.note
	};

	const { data, error } =
		parsed.target === 'book'
			? await supabase
					.from('books')
					.update(patch as never)
					.eq('id', parsed.id)
					.is('deleted_at', null)
					.select('id')
			: await supabase
					.from('essays')
					.update(patch as never)
					.eq('id', parsed.id)
					.eq('parent_book_id', pageBookId)
					.is('deleted_at', null)
					.select('id');
	if (error) {
		console.error(error);
		return fail(500, {
			kind: KIND,
			...echo,
			message: error.message ?? 'Could not save citation guidance.'
		});
	}
	if (!Array.isArray(data) || data.length === 0) {
		return fail(404, {
			kind: KIND,
			...echo,
			message: parsed.target === 'book' ? 'Book not found.' : 'Article not found.'
		});
	}

	return {
		kind: KIND,
		success: true as const,
		target: parsed.target,
		id: parsed.id,
		citation_guidance: parsed.guidance,
		citation_guidance_note: parsed.note
	};
}
