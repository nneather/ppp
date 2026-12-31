import { describe, expect, it, vi } from 'vitest';

vi.mock('#lib/sermons/server/commentary-shelf.ts', () => ({
	loadCommentaryShelves: vi.fn(async (_supabase: unknown, books: string[]) => ({
		error: null,
		shelves: books.map((bibleBook) => ({
			bibleBook,
			commentaries: [
				{
					kind: 'book',
					bookId: `comm-${bibleBook}`,
					essayId: null,
					title: `Commentary on ${bibleBook}`,
					authorShort: 'Author',
					seriesLabel: 'SER',
					shelfDismissed: false
				},
				{
					kind: 'book',
					bookId: `parked-${bibleBook}`,
					essayId: null,
					title: 'Parked',
					authorShort: null,
					seriesLabel: null,
					shelfDismissed: true
				}
			]
		}))
	}))
}));

import { loadCommentaryShelves } from '#lib/sermons/server/commentary-shelf.ts';
import { loadFindSources } from '../server/find-sources';

type Rows = Record<string, unknown[]>;

/** Chainable stand-in: every filter returns itself, awaiting yields the table's rows. */
function fakeSupabase(tables: Rows, rpcRows: unknown[]) {
	const builder = (table: string) => {
		const rows = tables[table] ?? [];
		const chain: Record<string, unknown> = {};
		const self = new Proxy(chain, {
			get(_target, prop) {
				if (prop === 'then') {
					return (resolve: (v: unknown) => void) => resolve({ data: rows, error: null });
				}
				if (prop === 'maybeSingle') {
					return async () => ({ data: rows[0] ?? null, error: null });
				}
				return () => self;
			}
		});
		return self;
	};
	return {
		from: (table: string) => builder(table),
		rpc: async () => ({ data: rpcRows, error: null })
	} as never;
}

const ownedBook = (id: string, title: string, genre: string | null = null) => ({
	id,
	title,
	volume_number: null,
	genre,
	owned: true,
	deleted_at: null,
	series: null
});

const PAPER = {
	id: 'paper-1',
	title: 'Gold and Pearls',
	topic: 'Gold and dress: adornment in the New Jerusalem',
	passage_display: null
};

const baseTables = (): Rows => ({
	papers: [PAPER],
	paper_passages: [
		{ bible_book: 'Revelation', chapter_start: 21, verse_start: 18, chapter_end: 21, verse_end: 21 }
	],
	study_sources: [],
	books: [ownedBook('bavinck', 'Reformed Dogmatics'), ownedBook('turretin', 'Institutes')],
	essays: [],
	book_outline_sections: [],
	book_authors: [],
	people: []
});

const refRows = [
	{
		book_id: 'bavinck',
		essay_id: null,
		bible_book: 'Revelation',
		chapter_start: 21,
		verse_start: 18,
		chapter_end: 21,
		verse_end: 21,
		page_start: '719'
	},
	{
		book_id: 'turretin',
		essay_id: null,
		bible_book: 'Revelation',
		chapter_start: 21,
		verse_start: null,
		chapter_end: null,
		verse_end: null,
		page_start: '588'
	}
];

describe('loadFindSources', () => {
	it('returns null for a paper that does not exist', async () => {
		const tables = baseTables();
		tables.papers = [];
		expect(await loadFindSources(fakeSupabase(tables, []), 'paper-1', null)).toBeNull();
	});

	it('marks exact verses and whole chapters, adds commentaries, and skips parked ones', async () => {
		const result = await loadFindSources(fakeSupabase(baseTables(), refRows), 'paper-1', null);
		expect(result).not.toBeNull();
		const byId = new Map(result!.hits.map((hit) => [hit.id, hit]));
		expect(byId.get('bavinck')!.reasons).toEqual(['exact']);
		expect(byId.get('turretin')!.reasons).toEqual(['chapter']);
		expect(byId.get('comm-Revelation')!.reasons).toEqual(['commentary']);
		expect(byId.has('parked-Revelation')).toBe(false);
		expect(result!.hits[0]!.id).toBe('bavinck');
		expect(result!.passageLabel).toBe('Revelation 21:18–21');
		expect(result!.keywords).toEqual(expect.arrayContaining(['gold', 'dress', 'adorn', 'jerusalem']));
	});

	it('leaves out what is already attached and reports how many', async () => {
		const tables = baseTables();
		tables.study_sources = [{ book_id: 'bavinck', essay_id: null }];
		const result = await loadFindSources(fakeSupabase(tables, refRows), 'paper-1', null);
		expect(result!.hits.some((hit) => hit.id === 'bavinck')).toBe(false);
		expect(result!.attachedHidden).toBe(1);
	});

	it('ignores books that are not owned', async () => {
		const tables = baseTables();
		tables.books = [{ ...ownedBook('bavinck', 'Reformed Dogmatics'), owned: false }];
		const result = await loadFindSources(fakeSupabase(tables, [refRows[0]]), 'paper-1', null);
		expect(result!.hits.some((hit) => hit.id === 'bavinck')).toBe(false);
	});

	it('matches article titles and outline labels, but not literature or mid-word hits', async () => {
		const tables = baseTables();
		tables.essays = [
			{
				id: 'e-dress',
				essay_title: 'Dress and Ornamentation',
				page_start: '232',
				deleted_at: null,
				books: ownedBook('abd', 'The Anchor Bible Dictionary', 'Biblical Reference')
			},
			{
				id: 'e-address',
				essay_title: 'Address, Forms of',
				page_start: '5',
				deleted_at: null,
				books: ownedBook('abd', 'The Anchor Bible Dictionary', 'Biblical Reference')
			},
			{
				id: 'e-novel',
				essay_title: 'The Gold Bug',
				page_start: '1',
				deleted_at: null,
				books: ownedBook('hc', 'Tales', 'Literature')
			}
		];
		tables.book_outline_sections = [
			{
				book_id: 'turretin',
				label: 'Is the church always splendid in gold?',
				locator: 'XVIII.9',
				page_start: 54,
				books: ownedBook('turretin', 'Institutes')
			}
		];
		const result = await loadFindSources(fakeSupabase(tables, []), 'paper-1', null);
		const ids = result!.hits.map((hit) => hit.id);
		expect(ids).toContain('e-dress');
		expect(ids).not.toContain('e-address');
		expect(ids).not.toContain('e-novel');
		const outline = result!.hits.find((hit) => hit.id === 'turretin')!;
		expect(outline.reasons).toEqual(['outline']);
		expect(outline.details[0]).toContain('XVIII.9');
	});

	it('uses typed words instead of the topic', async () => {
		const result = await loadFindSources(fakeSupabase(baseTables(), []), 'paper-1', 'pearl harlot');
		expect(result!.keywords).toEqual(['pearl', 'harlot']);
	});

	it('returns an empty list when the paper has no passage and no topic', async () => {
		const tables = baseTables();
		tables.papers = [{ ...PAPER, topic: null }];
		tables.paper_passages = [];
		const result = await loadFindSources(fakeSupabase(tables, []), 'paper-1', null);
		expect(result).toEqual({
			hits: [],
			keywords: [],
			passageLabel: null,
			attachedHidden: 0,
			error: null
		});
	});
});

describe('loadFindSources citation guidance', () => {
	const isbe = (guidance: string | null, note: string | null = null) => ({
		...ownedBook('isbe', 'The International Standard Bible Encyclopaedia', 'Biblical Reference'),
		citation_guidance: guidance,
		citation_guidance_note: note
	});
	const article = (id: string, title: string, guidance: string | null, parent: ReturnType<typeof isbe>) => ({
		id,
		essay_title: title,
		page_start: '1',
		deleted_at: null,
		citation_guidance: guidance,
		citation_guidance_note: null,
		books: parent
	});

	it('leaves out a book marked avoid and counts it', async () => {
		const tables = baseTables();
		tables.books = [
			{ ...ownedBook('bavinck', 'Reformed Dogmatics'), citation_guidance: 'avoid' },
			ownedBook('turretin', 'Institutes')
		];
		const result = await loadFindSources(fakeSupabase(tables, refRows), 'paper-1', null);
		const ids = result!.hits.map((hit) => hit.id);
		expect(ids).not.toContain('bavinck');
		expect(ids).toContain('turretin');
		expect(result!.avoidedHidden).toBe(1);
	});

	it('leaves out an article marked avoid', async () => {
		const tables = baseTables();
		tables.essays = [article('e-dress', 'Dress', 'avoid', isbe(null))];
		const result = await loadFindSources(fakeSupabase(tables, []), 'paper-1', null);
		expect(result!.hits.some((hit) => hit.id === 'e-dress')).toBe(false);
		expect(result!.avoidedHidden).toBe(1);
	});

	it('leaves out an article with no guidance when its book is marked avoid', async () => {
		const tables = baseTables();
		tables.essays = [article('e-dress', 'Dress', null, isbe('avoid'))];
		const result = await loadFindSources(fakeSupabase(tables, []), 'paper-1', null);
		expect(result!.hits.some((hit) => hit.id === 'e-dress')).toBe(false);
	});

	it('keeps an article marked recommended inside a book marked avoid', async () => {
		const tables = baseTables();
		tables.essays = [article('e-dress', 'Dress', 'recommended', isbe('avoid'))];
		const result = await loadFindSources(fakeSupabase(tables, []), 'paper-1', null);
		const hit = result!.hits.find((h) => h.id === 'e-dress');
		expect(hit?.citationGuidance).toBe('recommended');
	});

	it('keeps historic-only hits and carries the label and note', async () => {
		const tables = baseTables();
		tables.essays = [article('e-gold', 'Gold', null, isbe('historic_only', '1929; cite as a historic voice'))];
		const result = await loadFindSources(fakeSupabase(tables, []), 'paper-1', null);
		const hit = result!.hits.find((h) => h.id === 'e-gold')!;
		expect(hit.citationGuidance).toBe('historic_only');
		expect(hit.citationGuidanceNote).toBe('1929; cite as a historic voice');
	});

	it('leaves out an index hit on an article whose book is marked avoid', async () => {
		const tables = baseTables();
		tables.essays = [article('e-rev', 'Revelation, Book of', null, isbe('avoid'))];
		const rows = [{ ...refRows[0]!, book_id: null, essay_id: 'e-rev' }];
		const result = await loadFindSources(fakeSupabase(tables, rows), 'paper-1', null);
		expect(result!.hits.some((hit) => hit.id === 'e-rev')).toBe(false);
	});

	it('leaves out a commentary shelf hit marked avoid', async () => {
		vi.mocked(loadCommentaryShelves).mockResolvedValueOnce({
			error: null,
			shelves: [
				{
					bibleBook: 'Revelation',
					commentaries: [
						{
							kind: 'book',
							bookId: 'dated-comm',
							essayId: null,
							title: 'Old Commentary',
							authorShort: null,
							seriesLabel: null,
							seriesId: null,
							authorKey: null,
							rating: null,
							genre: 'Commentary',
							href: '/library/books/dated-comm',
							shelfDismissed: false,
							memberBookIds: ['dated-comm'],
							memberEssayIds: [],
							citationGuidance: 'avoid'
						}
					]
				}
			]
		});
		const result = await loadFindSources(fakeSupabase(baseTables(), []), 'paper-1', null);
		expect(result!.hits.some((hit) => hit.id === 'dated-comm')).toBe(false);
	});

	it('does not hide or recount a source already on the paper', async () => {
		const tables = baseTables();
		tables.books = [{ ...ownedBook('bavinck', 'Reformed Dogmatics'), citation_guidance: 'avoid' }];
		tables.study_sources = [{ book_id: 'bavinck', essay_id: null }];
		const result = await loadFindSources(fakeSupabase(tables, [refRows[0]]), 'paper-1', null);
		expect(result!.attachedHidden).toBe(1);
		expect(result!.avoidedHidden).toBe(0);
	});
});
