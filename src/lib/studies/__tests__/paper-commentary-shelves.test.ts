import { describe, expect, it, vi } from 'vitest';

const loadShelves = vi.hoisted(() =>
	vi.fn(async (_supabase: unknown, books: string[]) => ({
		error: null,
		shelves: books.map((bibleBook) => ({ bibleBook, commentaries: [] }))
	}))
);
const loadSystematics = vi.hoisted(() => vi.fn(async (..._args: unknown[]) => []));
vi.mock('#lib/sermons/server/commentary-shelf.ts', () => ({ loadCommentaryShelves: loadShelves }));
vi.mock('#lib/library/server/systematics-loaders.ts', () => ({
	loadSystematicsForPassages: loadSystematics
}));

import { loadStudyWorkspace } from '../server/study-workspace';

/** Every query resolves to the rows for its table; filters are ignored. */
function fakeSupabase(tables: Record<string, unknown[]>) {
	const builder = (table: string) => {
		const rows = tables[table] ?? [];
		const self: unknown = new Proxy(
			{},
			{
				get(_t, prop) {
					if (prop === 'then') return (res: (v: unknown) => void) => res({ data: rows, error: null });
					if (prop === 'maybeSingle') return async () => ({ data: rows[0] ?? null, error: null });
					return () => self;
				}
			}
		);
		return self;
	};
	return { from: builder, rpc: async () => ({ data: [], error: null }) } as never;
}

const passages = [
	{ bible_book: '1 Timothy', chapter_start: 2, verse_start: 9, chapter_end: 2, verse_end: 10 },
	{ bible_book: '1 Peter', chapter_start: 3, verse_start: 3, chapter_end: 3, verse_end: 5 },
	{ bible_book: 'Revelation', chapter_start: 17, verse_start: 4, chapter_end: 17, verse_end: 4 },
	{ bible_book: 'Revelation', chapter_start: 21, verse_start: 18, chapter_end: 21, verse_end: 21 }
];

describe('commentary shelves on a paper', () => {
	it('loads one shelf per Bible book across every passage, not only the first', async () => {
		loadShelves.mockClear();
		const workspace = await loadStudyWorkspace(
			fakeSupabase({ paper_passages: passages }),
			{ kind: 'paper', id: 'p1' },
			{ topical: false, passageDisplay: null, topic: null },
			null,
			''
		);
		const shelves = await workspace.commentaryShelves;
		expect(shelves.shelves.map((s) => s.bibleBook)).toEqual(['1 Timothy', '1 Peter', 'Revelation']);
		expect(loadShelves).toHaveBeenCalledTimes(1);
	});

	it('looks up systematics for every passage, not only the first', async () => {
		loadSystematics.mockClear();
		const workspace = await loadStudyWorkspace(
			fakeSupabase({ paper_passages: passages }),
			{ kind: 'paper', id: 'p1' },
			{ topical: false, passageDisplay: null, topic: null },
			null,
			''
		);
		await workspace.systematics;
		expect(workspace.systematicsQueries.map((q) => `${q.bibleBook} ${q.chapter}`)).toEqual([
			'1 Timothy 2',
			'1 Peter 3',
			'Revelation 17',
			'Revelation 21'
		]);
		expect(loadSystematics.mock.calls[0]?.[1]).toEqual(workspace.systematicsQueries);
	});

	it('skips the lookup when a paper has no passage', async () => {
		loadShelves.mockClear();
		const workspace = await loadStudyWorkspace(
			fakeSupabase({}),
			{ kind: 'paper', id: 'p1' },
			{ topical: true, passageDisplay: null, topic: 'Counseling' },
			null,
			''
		);
		expect((await workspace.commentaryShelves).shelves).toEqual([]);
		expect(loadShelves).not.toHaveBeenCalled();
	});
});
