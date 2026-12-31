import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	loadAncientCoverageForBook,
	loadBibleCoverageForBook,
	loadBookDetail,
	loadBookTopicsForBook,
	loadEssaysForBook,
	loadPassageSectionsForBook,
	loadSeriesSiblingBooks,
	loadAlsoByAuthorBooks
} from '#lib/library/server/loaders.ts';
import {
	loadScriptureIndexCounts
} from '#lib/library/server/scripture-index-loaders.ts';
import { primaryAuthorPersonIds } from '#lib/library/book-detail-related.ts';
import { loadBookStudyUse } from '#lib/studies/server/hit-rate-loaders.ts';
import {
	createPersonAction,
	softDeleteBookAction,
	undoSoftDeleteBookAction,
	updateBookPersonalFieldsAction,
	updateReadingStatusAction
} from '#lib/library/server/book-actions.ts';
import {
	createScriptureRefAction,
	createScriptureRefsBatchAction,
	softDeleteScriptureRefAction,
	updateScriptureRefAction
} from '#lib/library/server/scripture-actions.ts';
import {
	createPassageSectionAction,
	softDeletePassageSectionAction,
	updatePassageSectionAction
} from '#lib/library/server/passage-section-actions.ts';
import {
	createOutlineSectionAction,
	pasteOutlineSectionsAction,
	softDeleteOutlineSectionAction,
	updateOutlineSectionAction
} from '#lib/library/server/outline-actions.ts';
import {
	loadOutlineBookSpans,
	loadOutlineSectionsForBook,
	loadSetVolumeBooks
} from '#lib/library/server/systematics-loaders.ts';
import { invokeOcrScriptureRefs } from '#lib/library/ocr-invoke-client.ts';
import {
	createBookTopicsBatchAction,
	softDeleteBookTopicAction,
	updateBookTopicAction
} from '#lib/library/server/topic-actions.ts';
import {
	createAncientCoverageAction,
	createAncientTextAction,
	createBibleCoverageAction,
	softDeleteAncientCoverageAction,
	softDeleteBibleCoverageAction
} from '#lib/library/server/coverage-actions.ts';
import {
	createEssayAction,
	createEssaysBatchAction,
	softDeleteEssayAction,
	updateEssayAction
} from '#lib/library/server/essay-actions.ts';
import { updateCitationGuidanceAction } from '#lib/library/server/citation-guidance-actions.ts';
import { loadOpenLoans } from '#lib/library/server/loan-loaders.ts';
import { updatePersonSettingsAction } from '#lib/library/server/people-settings-actions.ts';
import {
	checkoutBookAction,
	retryLoanMessageAction,
	returnBookAction,
	updateLoanDueAction,
	updateLoanEmailAction,
	updateLoanReminderAction
} from '#lib/library/server/loan-actions.ts';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Extended duration when the server-action OCR path is used (browser invoke is preferred). */
export const config = { maxDuration: 300 };

export const load: PageServerLoad = async ({ params, locals, depends, parent }) => {
	const { user } = await locals.safeGetSession();
	if (!user) redirect(303, '/login');

	const { id } = params;
	if (!UUID_RE.test(id)) error(404, 'Book not found.');

	depends(`app:library:book:${id}`);
	depends('app:library:ancient_texts');
	depends('app:library:people');

	const supabase = locals.supabase;
	const { series, bibleBookNames, allBibleBookNames } = await parent();

	const [book, profileRow] = await Promise.all([
		loadBookDetail(supabase, id),
		supabase.from('profiles').select('role').eq('id', user.id).maybeSingle()
	]);

	if (!book) error(404, 'Book not found.');

	const isOwner =
		((profileRow.data as { role?: string | null } | null)?.role ?? null) === 'owner';

	const alsoByPersonIds = primaryAuthorPersonIds(book.authors);
	const setVolumeBooksPromise = book.series_id
		? loadSetVolumeBooks(supabase, book.series_id)
		: Promise.resolve([]);

	const loans = await loadOpenLoans(supabase, { bookId: id, includePrivate: isOwner });

	return {
		book,
		loans,
		series,
		bibleBookNames,
		allBibleBookNames,
		setVolumeBooksPromise,
		scriptureCountsPromise: setVolumeBooksPromise.then((volumes) => {
			const ids = volumes.length > 0 ? volumes.map((v) => v.bookId) : [id];
			return loadScriptureIndexCounts(supabase, ids);
		}),
		passageSectionsPromise: loadPassageSectionsForBook(supabase, id),
		outlineSectionsPromise: loadOutlineSectionsForBook(supabase, id),
		outlineBookSpansPromise: loadOutlineBookSpans(supabase, id, book.series_id),
		seriesSiblingsPromise: loadSeriesSiblingBooks(supabase, book.series_id, id),
		alsoByAuthorPromise: loadAlsoByAuthorBooks(supabase, alsoByPersonIds, id),
		isOwner,
		userId: user.id,
		bookTopicsPromise: loadBookTopicsForBook(supabase, id),
		bibleCoveragePromise: loadBibleCoverageForBook(supabase, id),
		ancientCoveragePromise: loadAncientCoverageForBook(supabase, id),
		essaysPromise:
			book.work_type === 'reference_work' ||
			book.work_type === 'edited_volume' ||
			(book.work_type === 'monograph' && book.genre === 'Commentary' && book.series_id != null)
				? loadEssaysForBook(supabase, id)
				: Promise.resolve([]),
		studyUsePromise: loadBookStudyUse(supabase, id)
	};
};

export const actions: Actions = {
	softDeleteBook: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'softDeleteBook' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		const id = String(fd.get('id') ?? '').trim();
		const result = await softDeleteBookAction(locals.supabase, fd);
		if (result && 'success' in result && result.success && id) {
			redirect(303, `/library?deleted=${encodeURIComponent(id)}`);
		}
		return result;
	},
	undoSoftDeleteBook: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'undoSoftDeleteBook' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return undoSoftDeleteBookAction(locals.supabase, fd);
	},
	updateReadingStatus: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'updateReadingStatus' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return updateReadingStatusAction(locals.supabase, fd);
	},
	updateBookPersonalFields: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, {
				kind: 'updateBookPersonalFields' as const,
				message: 'Unauthorized'
			});
		const fd = await request.formData();
		return updateBookPersonalFieldsAction(locals.supabase, user.id, fd);
	},
	updateCitationGuidance: async ({ request, locals, params }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'updateCitationGuidance' as const, message: 'Unauthorized' });
		return updateCitationGuidanceAction(locals.supabase, user, await request.formData(), params.id);
	},
	createScriptureRef: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'createScriptureRef' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return createScriptureRefAction(locals.supabase, user.id, fd);
	},
	createScriptureRefsBatch: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, {
				kind: 'createScriptureRefsBatch' as const,
				message: 'Unauthorized'
			});
		const fd = await request.formData();
		return createScriptureRefsBatchAction(locals.supabase, user.id, fd);
	},
	updateScriptureRef: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'updateScriptureRef' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return updateScriptureRefAction(locals.supabase, fd);
	},
	softDeleteScriptureRef: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'softDeleteScriptureRef' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return softDeleteScriptureRefAction(locals.supabase, fd);
	},
	createPassageSection: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'createPassageSection' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return createPassageSectionAction(locals.supabase, user.id, fd);
	},
	updatePassageSection: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'updatePassageSection' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return updatePassageSectionAction(locals.supabase, fd);
	},
	softDeletePassageSection: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, {
				kind: 'softDeletePassageSection' as const,
				message: 'Unauthorized'
			});
		const fd = await request.formData();
		return softDeletePassageSectionAction(locals.supabase, fd);
	},
	createOutlineSection: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'createOutlineSection' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return createOutlineSectionAction(locals.supabase, user.id, fd);
	},
	updateOutlineSection: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'updateOutlineSection' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return updateOutlineSectionAction(locals.supabase, fd);
	},
	softDeleteOutlineSection: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, {
				kind: 'softDeleteOutlineSection' as const,
				message: 'Unauthorized'
			});
		const fd = await request.formData();
		return softDeleteOutlineSectionAction(locals.supabase, fd);
	},
	pasteOutlineSections: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'pasteOutlineSections' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return pasteOutlineSectionsAction(locals.supabase, user.id, fd);
	},
	extractScriptureRefs: async ({ request, locals, params }) => {
		const { user } = await locals.safeGetSession();
		if (!user) {
			return fail(401, { kind: 'extractScriptureRefs' as const, message: 'Unauthorized' });
		}
		const bookId = params.id;
		if (!UUID_RE.test(bookId)) {
			return fail(400, { kind: 'extractScriptureRefs' as const, message: 'Invalid book.' });
		}

		const fd = await request.formData();
		const object_path = String(fd.get('object_path') ?? '').trim();
		const mime_type = String(fd.get('mime_type') ?? '').trim();
		const fdBookId = String(fd.get('book_id') ?? '').trim();
		if (fdBookId !== bookId) {
			return fail(400, {
				kind: 'extractScriptureRefs' as const,
				message: 'Book mismatch.'
			});
		}
		if (!object_path || !mime_type) {
			return fail(400, {
				kind: 'extractScriptureRefs' as const,
				message: 'Image path and MIME type are required.'
			});
		}

		const result = await invokeOcrScriptureRefs(locals.supabase, {
			object_path,
			mime_type,
			book_id: bookId
		});

		if (!result.ok) {
			console.error('[extractScriptureRefs]', result.message);
			return fail(500, {
				kind: 'extractScriptureRefs' as const,
				message: result.message
			});
		}

		return {
			kind: 'extractScriptureRefs' as const,
			success: true as const,
			rawText: result.data.rawText,
			candidates: result.data.candidates
		};
	},
	createBookTopicsBatch: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, {
				kind: 'createBookTopicsBatch' as const,
				message: 'Unauthorized'
			});
		const fd = await request.formData();
		return createBookTopicsBatchAction(locals.supabase, user.id, fd);
	},
	updateBookTopic: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'updateBookTopic' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return updateBookTopicAction(locals.supabase, fd);
	},
	softDeleteBookTopic: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'softDeleteBookTopic' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return softDeleteBookTopicAction(locals.supabase, fd);
	},
	createBibleCoverage: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'createBibleCoverage' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return createBibleCoverageAction(locals.supabase, user.id, fd);
	},
	softDeleteBibleCoverage: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, {
				kind: 'softDeleteBibleCoverage' as const,
				message: 'Unauthorized'
			});
		const fd = await request.formData();
		return softDeleteBibleCoverageAction(locals.supabase, fd);
	},
	createAncientCoverage: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'createAncientCoverage' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return createAncientCoverageAction(locals.supabase, user.id, fd);
	},
	softDeleteAncientCoverage: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, {
				kind: 'softDeleteAncientCoverage' as const,
				message: 'Unauthorized'
			});
		const fd = await request.formData();
		return softDeleteAncientCoverageAction(locals.supabase, fd);
	},
	createAncientText: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, { kind: 'createAncientText' as const, message: 'Unauthorized' });
		// Server-side owner gate (defense-in-depth alongside RLS).
		const { data: prof } = await locals.supabase
			.from('profiles')
			.select('role')
			.eq('id', user.id)
			.maybeSingle();
		const isOwner =
			((prof as { role?: string | null } | null)?.role ?? null) === 'owner';
		if (!isOwner) {
			return fail(403, {
				kind: 'createAncientText' as const,
				message: 'Owner-only.'
			});
		}
		const fd = await request.formData();
		return createAncientTextAction(locals.supabase, user.id, fd);
	},
	createEssay: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'createEssay' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return createEssayAction(locals.supabase, user.id, fd);
	},
	createEssaysBatch: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'createEssaysBatch' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return createEssaysBatchAction(locals.supabase, user.id, fd);
	},
	updateEssay: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'updateEssay' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return updateEssayAction(locals.supabase, fd);
	},
	softDeleteEssay: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'softDeleteEssay' as const, message: 'Unauthorized' });
		const fd = await request.formData();
		return softDeleteEssayAction(locals.supabase, fd);
	},
	createPerson: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'createPerson' as const, message: 'Unauthorized' });
		return createPersonAction(locals.supabase, user.id, await request.formData());
	},
	updatePerson: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user)
			return fail(401, {
				kind: 'updatePerson' as const,
				personId: '',
				message: 'Unauthorized'
			});
		return updatePersonSettingsAction(locals.supabase, user.id, await request.formData());
	},
	checkoutBook: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'checkoutBook' as const, message: 'Unauthorized' });
		return checkoutBookAction(locals.supabase, user.id, await request.formData());
	},
	returnBook: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'returnBook' as const, message: 'Unauthorized' });
		return returnBookAction(locals.supabase, user.id, await request.formData());
	},
	updateLoanReminder: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'updateLoanReminder' as const, message: 'Unauthorized' });
		return updateLoanReminderAction(locals.supabase, user.id, await request.formData());
	},
	updateLoanDue: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'updateLoanDue' as const, message: 'Unauthorized' });
		return updateLoanDueAction(locals.supabase, user.id, await request.formData());
	},
	updateLoanEmail: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'updateLoanEmail' as const, message: 'Unauthorized' });
		return updateLoanEmailAction(locals.supabase, user.id, await request.formData());
	},
	retryLoanMessage: async ({ request, locals }) => {
		const { user } = await locals.safeGetSession();
		if (!user) return fail(401, { kind: 'retryLoanMessage' as const, message: 'Unauthorized' });
		return retryLoanMessageAction(locals.supabase, user.id, await request.formData());
	}
};
