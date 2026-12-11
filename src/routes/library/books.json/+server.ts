import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { loadBookListFiltered } from '#lib/library/server/loaders.ts';
import { countEssayMatches } from '#lib/library/server/essay-search.ts';
import { parseBookListFilters } from '#lib/library/server/url-params.ts';
import { LIBRARY_PAGE_SIZE } from '#lib/types/library.ts';

export const GET: RequestHandler = async ({ url, locals }) => {
	const { user } = await locals.safeGetSession();
	if (!user) error(401, 'Unauthorized');

	const offsetRaw = url.searchParams.get('offset');
	const offset = Math.max(0, Number.parseInt(offsetRaw ?? '0', 10) || 0);

	const supabase = locals.supabase;
	const filters = parseBookListFilters(url);
	const q = filters.q?.trim() ?? '';

	const booksPromise = loadBookListFiltered(supabase, [], filters, {
		limit: LIBRARY_PAGE_SIZE,
		offset
	});
	// Contents matches are only counted (for the "search inside books" hint), on the first page of a keyword search.
	const essayMatchPromise =
		offset === 0 && q.length > 0
			? countEssayMatches(supabase, q, { includeUnowned: filters.includeUnowned === true })
			: Promise.resolve(0);

	const [{ books, filteredCount }, essayMatchCount] = await Promise.all([
		booksPromise,
		essayMatchPromise
	]);

	return json({ books, filteredCount, essayMatchCount });
};
