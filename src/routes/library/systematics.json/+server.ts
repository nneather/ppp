import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { loadSystematicsForPassages } from '#lib/library/server/systematics-loaders.ts';
import { readSystematicsPassages } from '#lib/library/systematics-passage-params.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Pointers for one systematic set, or every set when `full=1`.
 * Book detail and sermon pages use this after a summary card opens.
 */
export const GET: RequestHandler = async ({ locals, url }) => {
	const { user } = await locals.safeGetSession();
	if (!user) error(401, 'Unauthorized');

	const passages = readSystematicsPassages(url.searchParams);
	if (passages.length === 0) error(400, 'passage is required');

	const seriesId = url.searchParams.get('series_id');
	const bookId = url.searchParams.get('book_id');
	if (seriesId && !UUID_RE.test(seriesId)) error(400, 'Invalid series');
	if (bookId && !UUID_RE.test(bookId)) error(400, 'Invalid book');

	const blocks = await loadSystematicsForPassages(locals.supabase, passages, {
		full: url.searchParams.get('full') === '1' || Boolean(seriesId || bookId),
		seriesId,
		bookId
	});
	return json({ blocks });
};
