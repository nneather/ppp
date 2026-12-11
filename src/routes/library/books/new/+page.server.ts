import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { loadBookFormPageData, loadPeople } from '#lib/library/server/loaders.ts';
import {
	createBookAction,
	createPersonAction
} from '#lib/library/server/book-actions.ts';
import { updatePersonSettingsAction } from '#lib/library/server/people-settings-actions.ts';
import { createSeriesSettingsAction } from '#lib/library/server/series-settings-actions.ts';

export const load: PageServerLoad = async ({ locals, depends, parent }) => {
	const { user } = await locals.safeGetSession();
	if (!user) redirect(303, '/login');

	depends('app:library:people');
	depends('app:library:series');

	const supabase = locals.supabase;
	const { series } = await parent();
	const people = await loadPeople(supabase);
	return loadBookFormPageData(supabase, { people, series });
};

export const actions: Actions = {
	createBook: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'createBook' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return createBookAction(locals.supabase, user.id, fd);
	},
	createPerson: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'createPerson' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return createPersonAction(locals.supabase, user.id, fd);
	},
	updatePerson: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'updatePerson' as const, personId: '', message: 'Unauthorized' });
		return updatePersonSettingsAction(locals.supabase, user.id, await request.formData());
	},
	createSeries: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'createSeries' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return createSeriesSettingsAction(locals.supabase, user.id, fd);
	}
};
