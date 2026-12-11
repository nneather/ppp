import { describe, expect, it } from 'vitest';
import { parseBavinckParagraphs, parseHit } from '../bavinck-index-parse.ts';

describe('parseBavinckParagraphs', () => {
	it('splits hits into one row per volume.page and keeps footnote marks', () => {
		const r = parseBavinckParagraphs(['Genesis', '1:1–2\t2.478, 2.512n1; 4.33']);
		expect(r.failures).toEqual([]);
		expect(r.rows.map((x) => [x.volume, x.page_start, x.review_note])).toEqual([
			['2', '478', null],
			['2', '512', 'n1'],
			['4', '33', null]
		]);
		expect(r.rows[0]).toMatchObject({
			chapter_start: 1,
			verse_start: 1,
			chapter_end: 1,
			verse_end: 2
		});
	});
	it('reads bare numbers as chapters, except single-chapter books', () => {
		const r = parseBavinckParagraphs([
			'Genesis',
			'1–2\t2.473',
			'Psalms',
			'119\t3.1',
			'Jude',
			'5\t1.9'
		]);
		expect(r.rows[0]).toMatchObject({ chapter_start: 1, chapter_end: 2, verse_start: null });
		expect(r.rows[1]).toMatchObject({ chapter_start: 119, verse_start: null });
		expect(r.rows[2]).toMatchObject({ chapter_start: 1, verse_start: 5 });
	});
	it('tags MT / LXX and aliases Song of Solomon', () => {
		const r = parseBavinckParagraphs(['Psalms', '9:12 MT\t1.336', 'Song of Solomon', '1:1\t1.1']);
		expect(r.rows[0]!.review_note).toBe('MT');
		expect(r.rows[1]!.bible_book).toBe('Song of Songs');
	});
	it('fails loudly on junk', () => {
		expect(parseBavinckParagraphs(['Genesis', 'x\t2.1']).failures).toHaveLength(1);
		expect(parseHit('9.12').ok).toBe(false);
	});
});

describe('cross-book ranges', () => {
	it('splits 1 Kings 17–2 Kings 13 into two flagged rows on the same page', () => {
		const r = parseBavinckParagraphs(['1 Kings', '17–2 Kings 13\t1.338']);
		expect(r.failures).toEqual([]);
		expect(r.rows).toHaveLength(2);
		expect(r.rows[0]).toMatchObject({
			bible_book: '1 Kings',
			chapter_start: 17,
			chapter_end: 22,
			page_start: '338',
			needs_review: true
		});
		expect(r.rows[1]).toMatchObject({
			bible_book: '2 Kings',
			chapter_start: 1,
			chapter_end: 13,
			page_start: '338',
			needs_review: true
		});
	});
});
