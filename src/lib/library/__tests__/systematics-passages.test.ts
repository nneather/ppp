import { describe, expect, it, vi } from 'vitest';
import { groupSystematicPointersByVerse } from '../outline';
import { loadSystematicsForPassages } from '../server/systematics-loaders';
import { appendSystematicsPassages, readSystematicsPassages } from '../systematics-passage-params';

const passage = (
	bibleBook: string,
	chapter: number,
	verse: number | null,
	verseEnd: number | null = null
) => ({
	bibleBook,
	chapter,
	verse,
	chapterEnd: null,
	verseEnd
});

const ref = (
	ref_id: string,
	bible_book: string,
	chapter: number,
	verse: number | null,
	page: string
) => ({
	ref_id,
	book_id: 'rd4',
	book_title: 'Reformed Dogmatics',
	book_genre: 'Systematic Theology',
	book_volume_number: '4',
	series_id: 'rd',
	series_name: 'Reformed Dogmatics (Bavinck)',
	bible_book,
	chapter_start: chapter,
	verse_start: verse,
	chapter_end: null,
	verse_end: null,
	page_start: page,
	page_end: null
});

const byPassage: Record<string, unknown[]> = {
	'1 Timothy 2': [ref('t', '1 Timothy', 2, 9, '235')],
	'1 Peter 3': [ref('p', '1 Peter', 3, 3, '235')],
	// The whole-chapter hit comes back for both Revelation 18 passages.
	'Revelation 18': [ref('r', 'Revelation', 18, null, '676')]
};

function fakeSupabase() {
	const table: unknown = new Proxy(
		{},
		{
			get(_t, prop) {
				if (prop === 'then') return (res: (v: unknown) => void) => res({ data: [], error: null });
				return () => table;
			}
		}
	);
	return {
		from: () => table,
		rpc: vi.fn(async (_name: string, args: { p_bible_book: string; p_chapter: number }) => ({
			data: byPassage[`${args.p_bible_book} ${args.p_chapter}`] ?? [],
			error: null
		}))
	};
}

describe('loadSystematicsForPassages', () => {
	it('merges every passage into one card, once per hit, with the book on each verse', async () => {
		const supabase = fakeSupabase();
		const blocks = await loadSystematicsForPassages(supabase as never, [
			passage('Revelation', 18, 12),
			passage('Revelation', 18, 16),
			passage('1 Peter', 3, 3, 5),
			passage('1 Timothy', 2, 9, 10)
		]);
		expect(supabase.rpc).toHaveBeenCalledTimes(4);
		expect(blocks).toHaveLength(1);
		expect(blocks[0]!.pointers.map((p) => p.verseLabel)).toEqual([
			'1 Timothy 2:9',
			'1 Peter 3:3',
			'Revelation 18'
		]);
		expect(blocks[0]!.verseSpan).toBe('1 Timothy, 1 Peter, Revelation');
		expect(groupSystematicPointersByVerse(blocks).map((g) => g.verseLabel)).toEqual([
			'1 Timothy 2:9',
			'1 Peter 3:3',
			'Revelation 18'
		]);
	});

	it('leaves the book off when every passage is in one book', async () => {
		const blocks = await loadSystematicsForPassages(fakeSupabase() as never, [
			passage('1 Timothy', 2, 9)
		]);
		expect(blocks[0]!.pointers[0]!.verseLabel).toBe('2:9');
		expect(blocks[0]!.verseSpan).toBe('2:9');
	});
});

describe('systematics passage params', () => {
	it('round-trips passages and drops a blank book', () => {
		const params = new URLSearchParams();
		const passages = [passage('1 Timothy', 2, 9, 10), passage('Song of Songs', 4, null)];
		appendSystematicsPassages(params, passages);
		params.append('passage', '|3');
		expect(readSystematicsPassages(new URLSearchParams(params.toString()))).toEqual(passages);
	});
});
