import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import {
	essaySearchHasCriteria,
	ESSAY_SEARCH_PAGE_SIZE,
	parseEssaySearchParams
} from '#lib/library/essay-search.ts';
import { loadEssaySeriesOptions, searchEssays } from '#lib/library/server/essay-search.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	const { user } = await locals.safeGetSession();
	if (!user) redirect(303, '/login');

	const supabase = locals.supabase;
	const params = parseEssaySearchParams(url);
	const hasCriteria = essaySearchHasCriteria(params);

	const [searched, seriesOptions, bookRes] = await Promise.all([
		hasCriteria
			? locals.perf.measure('db', () => searchEssays(supabase, params))
			: Promise.resolve({ results: [], total: 0 }),
		locals.perf.measure('db', () => loadEssaySeriesOptions(supabase)),
		params.bookId
			? supabase.from('books').select('title, volume_number').eq('id', params.bookId).maybeSingle()
			: Promise.resolve({ data: null })
	]);

	const book = bookRes.data as { title: string | null; volume_number: string | null } | null;

	return {
		params,
		hasCriteria,
		results: searched.results,
		total: searched.total,
		pageSize: ESSAY_SEARCH_PAGE_SIZE,
		seriesOptions,
		scopeBookLabel: book
			? `${book.title?.trim() || '(untitled)'}${book.volume_number ? `, vol. ${book.volume_number}` : ''}`
			: null
	};
};
