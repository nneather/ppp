import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	addItemAction,
	previewImportAction,
	saveImportAction,
	deleteItemAction,
	saveNoteAction,
	setOverrideAction,
	toggleTentativeAction,
	updateItemAction,
	type WeekendActionKind
} from '#lib/weekends/server/actions.ts';
import { loadWeekendsPage } from '#lib/weekends/server/loaders.ts';
import { parseYearParam } from '#lib/weekends/weeks.ts';

export const load: PageServerLoad = async ({ locals, url, depends }) => {
	const { user } = await locals.safeGetSession();
	if (!user) redirect(303, '/login');
	depends('app:weekends');
	const [page, profileRes] = await Promise.all([
		loadWeekendsPage(locals.supabase, { year: parseYearParam(url.searchParams.get('year')) }),
		locals.supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
	]);
	return { ...page, isOwner: (profileRes.data?.role as string | null) === 'owner' };
};

/** Owner-only module: RLS enforces it; this gives a clear message instead of a silent no-op. */
async function requireOwner(locals: App.Locals, kind: WeekendActionKind) {
	const { user } = await locals.safeGetSession();
	if (!user) return { error: fail(401, { kind, message: 'Unauthorized' }) };
	const { data } = await locals.supabase
		.from('profiles')
		.select('role')
		.eq('id', user.id)
		.maybeSingle();
	if ((data?.role as string | null) !== 'owner')
		return { error: fail(403, { kind, message: 'Owner only.' }) };
	return { userId: user.id };
}

export const actions: Actions = {
	addItem: async ({ request, locals }) => {
		const auth = await requireOwner(locals, 'addItem');
		if ('error' in auth) return auth.error;
		return addItemAction(locals.supabase, await request.formData(), auth.userId);
	},
	updateItem: async ({ request, locals }) => {
		const auth = await requireOwner(locals, 'updateItem');
		if ('error' in auth) return auth.error;
		return updateItemAction(locals.supabase, await request.formData());
	},
	toggleTentative: async ({ request, locals }) => {
		const auth = await requireOwner(locals, 'toggleTentative');
		if ('error' in auth) return auth.error;
		return toggleTentativeAction(locals.supabase, await request.formData());
	},
	deleteItem: async ({ request, locals }) => {
		const auth = await requireOwner(locals, 'deleteItem');
		if ('error' in auth) return auth.error;
		return deleteItemAction(locals.supabase, await request.formData());
	},
	saveNote: async ({ request, locals }) => {
		const auth = await requireOwner(locals, 'saveNote');
		if ('error' in auth) return auth.error;
		return saveNoteAction(locals.supabase, await request.formData(), auth.userId);
	},
	setOverride: async ({ request, locals }) => {
		const auth = await requireOwner(locals, 'setOverride');
		if ('error' in auth) return auth.error;
		return setOverrideAction(locals.supabase, await request.formData(), auth.userId);
	},
	previewImport: async ({ request, locals }) => {
		const auth = await requireOwner(locals, 'previewImport');
		if ('error' in auth) return auth.error;
		return previewImportAction(locals.supabase, await request.formData());
	},
	saveImport: async ({ request, locals }) => {
		const auth = await requireOwner(locals, 'saveImport');
		if ('error' in auth) return auth.error;
		return saveImportAction(locals.supabase, await request.formData(), auth.userId);
	}
};
