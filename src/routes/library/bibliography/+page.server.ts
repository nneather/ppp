import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { loadBookCitationInputs } from '#lib/library/server/loaders.ts';
import { formatCompiledBibliography, formatBibliographyEntries } from '#lib/library/turabian/index.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	const { user } = await locals.safeGetSession();
	if (!user) redirect(303, '/login');

	const idsParam = url.searchParams.get('ids') ?? '';
	const ids = idsParam
		.split(',')
		.map((s) => s.trim())
		.filter((s) => s.length > 0);

	const books = await loadBookCitationInputs(locals.supabase, ids);
	const entries = formatBibliographyEntries(books);
	const compiled = formatCompiledBibliography(books);

	return {
		ids,
		books,
		entries,
		compiled
	};
};
