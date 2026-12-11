import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { loadFindSources } from '#lib/studies/server/find-sources.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Ranked "Find sources" hits for one paper. Fetched when the drawer opens, so
 * the paper page does not wait on it. Read-only; attaching goes through the
 * paper page's `?/addPaperSource` action.
 */
export const GET: RequestHandler = async ({ locals, url }) => {
	const { user } = await locals.safeGetSession();
	if (!user) error(401, 'Unauthorized');

	const paperId = url.searchParams.get('paper_id');
	if (!paperId || !UUID_RE.test(paperId)) error(400, 'Invalid paper');

	const words = url.searchParams.get('q');
	const result = await loadFindSources(locals.supabase, paperId, words ? words.slice(0, 300) : null);
	if (!result) error(404, 'Paper not found');
	return json(result);
};
