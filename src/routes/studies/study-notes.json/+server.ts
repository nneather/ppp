import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { loadStudyNotes } from '#lib/studies/server/note-loaders.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Notes (and quote entries) on one paper or sermon ([412]). Read-only; RLS on
 * `study_notes` decides what the signed-in user sees, same as the page load.
 * Lets the page refresh its notes after a note or excerpt save without
 * re-running the whole paper or sermon load.
 */
export const GET: RequestHandler = async ({ locals, url }) => {
	const { user } = await locals.safeGetSession();
	if (!user) error(401, 'Unauthorized');

	const kind = url.searchParams.get('parent_kind');
	const id = url.searchParams.get('parent_id') ?? '';
	if ((kind !== 'paper' && kind !== 'sermon') || !UUID_RE.test(id)) {
		error(400, 'parent_kind and parent_id are required');
	}

	const result = await loadStudyNotes(locals.supabase, { kind, id });
	if (result.error) error(500, result.error);
	return json({ notes: result.notes }, { headers: { 'cache-control': 'no-store' } });
};
