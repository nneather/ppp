import { describe, expect, it, vi } from 'vitest';
import {
	essaySearchHasCriteria,
	essaySearchHref,
	formatContributors,
	formatEssayPages,
	formatResultRange,
	parseEssaySearchParams
} from '../essay-search';
import { countEssayMatches, mapEssaySearchRpcRow, searchEssays } from '../server/essay-search';

const U = '96027142-d8fc-4d27-bf0e-8df7cc48cb8e';

describe('parseEssaySearchParams', () => {
	it('parses q, filters and page', () => {
		const p = parseEssaySearchParams(
			new URL(
				`http://x/library/search?q=%20justification%20&person=Wright&series_id=${U}&kind=reference&page=3`
			)
		);
		expect(p).toMatchObject({
			q: 'justification',
			person: 'Wright',
			seriesId: U,
			kind: 'reference',
			page: 3,
			bookId: null,
			includeUnowned: false
		});
	});
	it('drops malformed uuids, unknown kinds and bad pages', () => {
		const p = parseEssaySearchParams(
			new URL('http://x/library/search?book_id=nope&series_id=1&kind=weird&page=-4')
		);
		expect(p.bookId).toBeNull();
		expect(p.seriesId).toBeNull();
		expect(p.kind).toBeNull();
		expect(p.page).toBe(1);
	});
	it('detects whether there is anything to search', () => {
		expect(essaySearchHasCriteria(parseEssaySearchParams(new URL('http://x/library/search')))).toBe(
			false
		);
		expect(
			essaySearchHasCriteria(
				parseEssaySearchParams(new URL('http://x/library/search?person=Collins'))
			)
		).toBe(true);
		expect(
			essaySearchHasCriteria(
				parseEssaySearchParams(new URL('http://x/library/search?kind=harvard'))
			)
		).toBe(true);
	});
});

describe('essaySearchHref', () => {
	it('omits defaults and round-trips', () => {
		expect(essaySearchHref({ q: 'dead sea', page: 1 })).toBe('/library/search?q=dead+sea');
		const href = essaySearchHref({ q: 'a', person: 'b', bookId: U, kind: 'harvard', page: 2 });
		const p = parseEssaySearchParams(new URL('http://x' + href));
		expect(p).toMatchObject({ q: 'a', person: 'b', bookId: U, kind: 'harvard', page: 2 });
	});
	it('is just the base path with no params', () => {
		expect(essaySearchHref({})).toBe('/library/search');
	});
});

describe('formatting', () => {
	it('formats page ranges', () => {
		expect(formatEssayPages('85', '101')).toBe('85–101');
		expect(formatEssayPages('578', null)).toBe('578');
		expect(formatEssayPages('12', '12')).toBe('12');
		expect(formatEssayPages(null, '4')).toBeNull();
		expect(formatEssayPages('xiv', 'xx')).toBe('xiv–xx');
	});
	it('lists authors, then translators', () => {
		expect(
			formatContributors([
				{ name: 'Sophie Jones', role: 'translator' },
				{ name: 'John J. Collins', role: 'author' },
				{ name: 'Jim Smith', role: 'author' }
			])
		).toBe('John J. Collins, Jim Smith · trans. Sophie Jones');
		expect(formatContributors([])).toBeNull();
		expect(formatContributors(null)).toBeNull();
	});
	it('formats result ranges', () => {
		expect(formatResultRange(0, 1, 50)).toBe('0 results');
		expect(formatResultRange(1234, 2, 50)).toBe('51–100 of 1,234');
		expect(formatResultRange(120, 3, 50)).toBe('101–120 of 120');
	});
});

describe('server wrappers', () => {
	const row = {
		essay_id: 'e1',
		essay_title: 'Dead Sea Scrolls',
		page_start: '85',
		page_end: '101',
		book_id: 'b1',
		book_title: 'The Anchor Bible Dictionary',
		book_subtitle: null,
		volume_number: '2',
		series_id: 's1',
		series_name: 'Anchor Bible Dictionary',
		kind: 'reference',
		contributors: [{ name: 'John J. Collins', role: 'author' }],
		total_count: '120'
	};
	function client(result: { data: unknown; error: unknown }) {
		const rpc = vi.fn().mockResolvedValue(result);
		return { rpc, supabase: { rpc } as never };
	}

	it('maps rows and falls back to "essay" for unknown kinds', () => {
		expect(mapEssaySearchRpcRow(row).id).toBe('e1');
		expect(mapEssaySearchRpcRow({ ...row, kind: 'zzz', contributors: null }).kind).toBe('essay');
		expect(mapEssaySearchRpcRow({ ...row, contributors: null }).contributors).toEqual([]);
	});

	it('searchEssays passes filters, computes offset, reads total', async () => {
		const { rpc, supabase } = client({ data: [row], error: null });
		const out = await searchEssays(
			supabase,
			{
				q: 'scrolls',
				person: 'Collins',
				bookId: null,
				seriesId: U,
				kind: 'reference',
				includeUnowned: false,
				page: 3
			},
			50
		);
		expect(rpc).toHaveBeenCalledWith('search_essays', {
			p_q: 'scrolls',
			p_person: 'Collins',
			p_book_id: null,
			p_series_id: U,
			p_kind: 'reference',
			p_include_unowned: false,
			p_limit: 50,
			p_offset: 100
		});
		expect(out.total).toBe(120);
		expect(out.results).toHaveLength(1);
	});

	it('searchEssays returns empty on error', async () => {
		const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
		const { supabase } = client({ data: null, error: { message: 'boom' } });
		const out = await searchEssays(supabase, {
			q: 'x',
			person: '',
			bookId: null,
			seriesId: null,
			kind: null,
			includeUnowned: false,
			page: 1
		});
		expect(out).toEqual({ results: [], total: 0 });
		spy.mockRestore();
	});

	it('countEssayMatches counts via one-row RPC and skips blank queries', async () => {
		const { rpc, supabase } = client({ data: [row], error: null });
		expect(await countEssayMatches(supabase, '  ')).toBe(0);
		expect(rpc).not.toHaveBeenCalled();
		expect(await countEssayMatches(supabase, 'scrolls')).toBe(120);
		expect(rpc).toHaveBeenCalledWith('search_essays', {
			p_q: 'scrolls',
			p_include_unowned: false,
			p_limit: 1,
			p_offset: 0
		});
	});

	it('countEssayMatches is 0 when nothing matches', async () => {
		const { supabase } = client({ data: [], error: null });
		expect(await countEssayMatches(supabase, 'zzzz')).toBe(0);
	});
});
