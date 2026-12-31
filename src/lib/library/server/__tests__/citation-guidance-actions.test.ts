import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
	parseCitationGuidanceForm,
	updateCitationGuidanceAction
} from '../citation-guidance-actions';
import {
	CITATION_GUIDANCE_EDITOR_OPTIONS,
	CITATION_GUIDANCE_NOTE_MAX
} from '#lib/library/citation-guidance.ts';

const BOOK_ID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const OTHER_BOOK_ID = 'bbbbbbbb-bbbb-cccc-dddd-eeeeeeeeeeee';
const ESSAY_ID = '11111111-2222-3333-4444-555555555555';
const USER = { id: '99999999-8888-7777-6666-555555555555' };

function fd(entries: Record<string, string>): FormData {
	const form = new FormData();
	for (const [k, v] of Object.entries(entries)) form.set(k, v);
	return form;
}

type Call = { table: string; op: string; args: unknown[] };

/**
 * Minimal chainable stand-in for the Supabase client: records every call and
 * resolves profile lookups to `role`, updates to `updateResult`.
 */
function fakeSupabase(opts: {
	role: string | null;
	updateResult?: { data: unknown; error: { message: string } | null };
}) {
	const calls: Call[] = [];
	const client = {
		from(table: string) {
			const chain: Record<string, unknown> = {};
			const record =
				(op: string) =>
				(...args: unknown[]) => {
					calls.push({ table, op, args });
					return chain;
				};
			for (const op of ['select', 'update', 'eq', 'is']) chain[op] = record(op);
			chain.maybeSingle = async () => {
				calls.push({ table, op: 'maybeSingle', args: [] });
				return { data: opts.role === null ? null : { role: opts.role }, error: null };
			};
			chain.then = (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
				Promise.resolve(opts.updateResult ?? { data: [{ id: 'x' }], error: null }).then(
					resolve,
					reject
				);
			return chain;
		}
	};
	return { client: client as unknown as SupabaseClient, calls };
}

function updatesOf(calls: Call[]) {
	return calls.filter((c) => c.op === 'update');
}

describe('parseCitationGuidanceForm', () => {
	it('accepts each label with a trimmed note', () => {
		for (const value of ['recommended', 'historic_only', 'avoid'] as const) {
			const parsed = parseCitationGuidanceForm(
				fd({
					target: 'book',
					id: BOOK_ID,
					citation_guidance: value,
					citation_guidance_note: '  1929; dated.  '
				})
			);
			expect(parsed).toEqual({
				ok: true,
				target: 'book',
				id: BOOK_ID,
				guidance: value,
				note: '1929; dated.'
			});
		}
	});

	it('blank note becomes null', () => {
		const parsed = parseCitationGuidanceForm(
			fd({ target: 'essay', id: ESSAY_ID, citation_guidance: 'avoid', citation_guidance_note: '   ' })
		);
		expect(parsed.ok && parsed.note).toBeNull();
	});

	it('None ("" or "none") clears both fields even when a note is sent', () => {
		for (const none of ['', 'none']) {
			const parsed = parseCitationGuidanceForm(
				fd({
					target: 'essay',
					id: ESSAY_ID,
					citation_guidance: none,
					citation_guidance_note: 'left over'
				})
			);
			expect(parsed).toEqual({ ok: true, target: 'essay', id: ESSAY_ID, guidance: null, note: null });
		}
	});

	it('rejects unknown values, including case variants', () => {
		for (const bad of ['great', 'Recommended', 'AVOID', 'historic only']) {
			const parsed = parseCitationGuidanceForm(
				fd({ target: 'book', id: BOOK_ID, citation_guidance: bad })
			);
			expect(parsed.ok).toBe(false);
			if (!parsed.ok) expect(parsed.message).toMatch(/Unknown citation guidance/);
		}
	});

	it('requires the guidance field to be present', () => {
		const parsed = parseCitationGuidanceForm(fd({ target: 'book', id: BOOK_ID }));
		expect(parsed.ok).toBe(false);
	});

	it('rejects a bad target or id', () => {
		expect(
			parseCitationGuidanceForm(fd({ target: 'series', id: BOOK_ID, citation_guidance: 'avoid' })).ok
		).toBe(false);
		expect(
			parseCitationGuidanceForm(fd({ target: 'book', id: 'nope', citation_guidance: 'avoid' })).ok
		).toBe(false);
	});

	it('allows notes up to the cap (well above the ~400-char ISBE notes) and rejects longer', () => {
		const ok = parseCitationGuidanceForm(
			fd({
				target: 'book',
				id: BOOK_ID,
				citation_guidance: 'historic_only',
				citation_guidance_note: 'x'.repeat(CITATION_GUIDANCE_NOTE_MAX)
			})
		);
		expect(ok.ok).toBe(true);
		expect(CITATION_GUIDANCE_NOTE_MAX).toBeGreaterThanOrEqual(1000);

		const tooLong = parseCitationGuidanceForm(
			fd({
				target: 'book',
				id: BOOK_ID,
				citation_guidance: 'historic_only',
				citation_guidance_note: 'x'.repeat(CITATION_GUIDANCE_NOTE_MAX + 1)
			})
		);
		expect(tooLong.ok).toBe(false);
	});

	it('editor options cover the three labels plus None', () => {
		expect(CITATION_GUIDANCE_EDITOR_OPTIONS.map((o) => o.value)).toEqual([
			'recommended',
			'historic_only',
			'avoid',
			''
		]);
		expect(CITATION_GUIDANCE_EDITOR_OPTIONS.map((o) => o.label)).toEqual([
			'Recommended',
			'Historic use only',
			'Dated: avoid',
			'None'
		]);
	});
});

describe('updateCitationGuidanceAction', () => {
	const bookForm = () =>
		fd({
			target: 'book',
			id: BOOK_ID,
			citation_guidance: 'historic_only',
			citation_guidance_note: 'Dated.'
		});

	it('401 when signed out, with no database calls', async () => {
		const { client, calls } = fakeSupabase({ role: 'owner' });
		const res = await updateCitationGuidanceAction(client, null, bookForm(), BOOK_ID);
		expect(res).toMatchObject({ status: 401 });
		expect(calls).toHaveLength(0);
	});

	it('403 for a viewer, and nothing is updated', async () => {
		const { client, calls } = fakeSupabase({ role: 'viewer' });
		const res = await updateCitationGuidanceAction(client, USER, bookForm(), BOOK_ID);
		expect(res).toMatchObject({ status: 403, data: { kind: 'updateCitationGuidance' } });
		expect(updatesOf(calls)).toHaveLength(0);
	});

	it('403 when there is no profile row', async () => {
		const { client, calls } = fakeSupabase({ role: null });
		const res = await updateCitationGuidanceAction(client, USER, bookForm(), BOOK_ID);
		expect(res).toMatchObject({ status: 403 });
		expect(updatesOf(calls)).toHaveLength(0);
	});

	it('403 before validation: a viewer with an invalid value still gets 403', async () => {
		const { client } = fakeSupabase({ role: 'viewer' });
		const res = await updateCitationGuidanceAction(
			client,
			USER,
			fd({ target: 'book', id: BOOK_ID, citation_guidance: 'bogus' }),
			BOOK_ID
		);
		expect(res).toMatchObject({ status: 403 });
	});

	it('400 for an invalid value from the owner, nothing updated', async () => {
		const { client, calls } = fakeSupabase({ role: 'owner' });
		const res = await updateCitationGuidanceAction(
			client,
			USER,
			fd({ target: 'book', id: BOOK_ID, citation_guidance: 'bogus' }),
			BOOK_ID
		);
		expect(res).toMatchObject({ status: 400, data: { message: expect.stringMatching(/Unknown/) } });
		expect(updatesOf(calls)).toHaveLength(0);
	});

	it('400 when the book id does not match the page', async () => {
		const { client, calls } = fakeSupabase({ role: 'owner' });
		const res = await updateCitationGuidanceAction(client, USER, bookForm(), OTHER_BOOK_ID);
		expect(res).toMatchObject({ status: 400, data: { message: 'Book mismatch.' } });
		expect(updatesOf(calls)).toHaveLength(0);
	});

	it('owner updates the book with the user client, scoped to live rows', async () => {
		const { client, calls } = fakeSupabase({ role: 'owner' });
		const res = await updateCitationGuidanceAction(client, USER, bookForm(), BOOK_ID);
		expect(res).toEqual({
			kind: 'updateCitationGuidance',
			success: true,
			target: 'book',
			id: BOOK_ID,
			citation_guidance: 'historic_only',
			citation_guidance_note: 'Dated.'
		});
		const bookCalls = calls.filter((c) => c.table === 'books');
		expect(bookCalls.find((c) => c.op === 'update')?.args[0]).toEqual({
			citation_guidance: 'historic_only',
			citation_guidance_note: 'Dated.'
		});
		expect(bookCalls).toContainEqual({ table: 'books', op: 'eq', args: ['id', BOOK_ID] });
		expect(bookCalls).toContainEqual({ table: 'books', op: 'is', args: ['deleted_at', null] });
	});

	it('owner sets an essay, scoped to the page book', async () => {
		const { client, calls } = fakeSupabase({ role: 'owner' });
		const res = await updateCitationGuidanceAction(
			client,
			USER,
			fd({ target: 'essay', id: ESSAY_ID, citation_guidance: 'avoid', citation_guidance_note: '' }),
			BOOK_ID
		);
		expect(res).toMatchObject({ success: true, target: 'essay', citation_guidance: 'avoid', citation_guidance_note: null });
		const essayCalls = calls.filter((c) => c.table === 'essays');
		expect(essayCalls).toContainEqual({ table: 'essays', op: 'eq', args: ['id', ESSAY_ID] });
		expect(essayCalls).toContainEqual({
			table: 'essays',
			op: 'eq',
			args: ['parent_book_id', BOOK_ID]
		});
		expect(calls.some((c) => c.table === 'books')).toBe(false);
	});

	it('None clears both columns', async () => {
		const { client, calls } = fakeSupabase({ role: 'owner' });
		const res = await updateCitationGuidanceAction(
			client,
			USER,
			fd({ target: 'essay', id: ESSAY_ID, citation_guidance: '', citation_guidance_note: 'old' }),
			BOOK_ID
		);
		expect(res).toMatchObject({ success: true, citation_guidance: null, citation_guidance_note: null });
		expect(updatesOf(calls)[0].args[0]).toEqual({
			citation_guidance: null,
			citation_guidance_note: null
		});
	});

	it('404 when no row matched (deleted, wrong book, or filtered by RLS)', async () => {
		const { client } = fakeSupabase({ role: 'owner', updateResult: { data: [], error: null } });
		const res = await updateCitationGuidanceAction(
			client,
			USER,
			fd({ target: 'essay', id: ESSAY_ID, citation_guidance: 'avoid' }),
			BOOK_ID
		);
		expect(res).toMatchObject({ status: 404, data: { message: 'Article not found.' } });
	});

	it('500 with the database message on an update error', async () => {
		const { client } = fakeSupabase({
			role: 'owner',
			updateResult: { data: null, error: { message: 'violates check constraint' } }
		});
		const res = await updateCitationGuidanceAction(client, USER, bookForm(), BOOK_ID);
		expect(res).toMatchObject({ status: 500, data: { message: 'violates check constraint' } });
	});
});
