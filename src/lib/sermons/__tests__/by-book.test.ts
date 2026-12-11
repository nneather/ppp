import { describe, expect, it } from 'vitest';
import {
	byBookFiltersToSearchParams,
	collapseCommentaryHits,
	compareCommentaryHits,
	defaultSortDir,
	emptyByBookRows,
	filterByBookRows,
	OT_BOOK_COUNT,
	parseByBookListFilters,
	sortByBookRows,
	summarizeByBookRows,
	testamentForCanonIndex
} from '#lib/sermons/by-book.ts';
import type { ByBookListFilters, ByBookRow, ByBookShelfHit } from '#lib/types/sermons.ts';

function hit(partial: Partial<ByBookShelfHit> & { title: string }): ByBookShelfHit {
	return {
		kind: partial.kind ?? 'book',
		bookId: partial.bookId ?? 'b1',
		essayId: partial.essayId ?? null,
		title: partial.title,
		authorShort: partial.authorShort ?? null,
		seriesLabel: partial.seriesLabel ?? null,
		seriesId: partial.seriesId ?? null,
		authorKey: partial.authorKey ?? null,
		rating: partial.rating ?? null,
		genre: partial.genre ?? 'Commentary',
		href:
			partial.href ??
			(partial.kind === 'essay' && partial.essayId
				? `/library/books/${partial.bookId ?? 'b1'}#essay-${partial.essayId}`
				: `/library/books/${partial.bookId ?? 'b1'}`),
		shelfDismissed: partial.shelfDismissed ?? false,
		memberBookIds: partial.memberBookIds ?? [partial.bookId ?? 'b1'],
		memberEssayIds:
			partial.memberEssayIds ??
			(partial.kind === 'essay' && partial.essayId ? [partial.essayId] : [])
	};
}

function baseFilters(over: Partial<ByBookListFilters> = {}): ByBookListFilters {
	return {
		sort: 'canon',
		sortDir: 'asc',
		testament: null,
		hasSermons: false,
		hasFourStar: false,
		...over
	};
}

describe('by-book canon spine', () => {
	it('builds 66 rows with OT/NT split', () => {
		const rows = emptyByBookRows();
		expect(rows).toHaveLength(66);
		expect(rows[0]?.bibleBook).toBe('Genesis');
		expect(rows[0]?.latestSermonOn).toBeNull();
		expect(rows[OT_BOOK_COUNT - 1]?.testament).toBe('ot');
		expect(rows[OT_BOOK_COUNT]?.bibleBook).toBe('Matthew');
		expect(rows[OT_BOOK_COUNT]?.testament).toBe('nt');
		expect(testamentForCanonIndex(0)).toBe('ot');
		expect(testamentForCanonIndex(65)).toBe('nt');
	});
});

describe('compareCommentaryHits', () => {
	it('orders rated high→low, unrated last, then title', () => {
		const a = hit({ title: 'Zebra', rating: 3, bookId: 'a' });
		const b = hit({ title: 'Alpha', rating: 5, bookId: 'b' });
		const c = hit({ title: 'Beta', rating: null, bookId: 'c' });
		const d = hit({ title: 'Gamma', rating: 5, bookId: 'd' });
		const sorted = [a, b, c, d].sort(compareCommentaryHits);
		expect(sorted.map((h) => h.title)).toEqual(['Alpha', 'Gamma', 'Zebra', 'Beta']);
	});

	it('ignores leading articles when ranking equal-rated titles', () => {
		const a = hit({ title: 'The Odyssey', rating: 5, bookId: 'a' });
		const b = hit({ title: 'A Greek Grammar', rating: 5, bookId: 'b' });
		const sorted = [a, b].sort(compareCommentaryHits);
		expect(sorted.map((h) => h.title)).toEqual(['A Greek Grammar', 'The Odyssey']);
	});
});

describe('collapseCommentaryHits', () => {
	const wenhamId = 'person-wenham';
	const sklarId = 'person-sklar';
	const wbc = 'series-wbc';
	const totc = 'series-totc';
	const zecot = 'series-zecot';
	const nicnt = 'series-nicnt';
	const esvec = 'series-esvec';

	it('drops parent volume when a signed essay covers the same book', () => {
		const volumeId = 'esvec-vol-8';
		const collapsed = collapseCommentaryHits([
			hit({
				kind: 'book',
				title: 'Matthew–Luke',
				bookId: volumeId,
				seriesId: esvec,
				seriesLabel: 'ESVEC',
				authorKey: 'ed1|ed2',
				authorShort: 'Duguid; Hamilton; Sklar',
				rating: 5
			}),
			hit({
				kind: 'essay',
				title: 'Matthew',
				bookId: volumeId,
				essayId: 'essay-matthew',
				seriesId: esvec,
				seriesLabel: 'ESVEC',
				authorKey: 'doriani',
				authorShort: 'Doriani',
				rating: 5
			})
		]);
		expect(collapsed).toHaveLength(1);
		expect(collapsed[0]?.kind).toBe('essay');
		expect(collapsed[0]?.title).toBe('Matthew');
		expect(collapsed[0]?.authorShort).toBe('Doriani');
	});

	it('merges same-series same-author multi-part vols (Wenham WBC Genesis)', () => {
		const collapsed = collapseCommentaryHits([
			hit({
				title: 'Genesis 1-15',
				bookId: 'w1',
				seriesId: wbc,
				seriesLabel: 'WBC',
				authorKey: wenhamId,
				authorShort: 'Wenham',
				rating: 5
			}),
			hit({
				title: 'Genesis 16-50',
				bookId: 'w2',
				seriesId: wbc,
				seriesLabel: 'WBC',
				authorKey: wenhamId,
				authorShort: 'Wenham',
				rating: 4
			})
		]);
		expect(collapsed).toHaveLength(1);
		expect(collapsed[0]?.title).toBe('Genesis 1-15; Genesis 16-50');
		expect(collapsed[0]?.rating).toBe(5);
		expect(collapsed[0]?.bookId).toBe('w1');
		expect(collapsed[0]?.seriesLabel).toBe('WBC');
	});

	it('keeps different series by same author separate (Sklar Leviticus)', () => {
		const collapsed = collapseCommentaryHits([
			hit({
				title: 'Leviticus',
				bookId: 's1',
				seriesId: totc,
				seriesLabel: 'TOTC',
				authorKey: sklarId,
				authorShort: 'Sklar',
				rating: 5
			}),
			hit({
				title: 'Leviticus',
				bookId: 's2',
				seriesId: zecot,
				seriesLabel: 'ZECOT',
				authorKey: sklarId,
				authorShort: 'Sklar',
				rating: 5
			})
		]);
		expect(collapsed).toHaveLength(2);
		expect(collapsed.map((h) => h.seriesLabel).sort()).toEqual(['TOTC', 'ZECOT']);
	});

	it('merges same-series editions (Fee NICNT)', () => {
		const feeId = 'person-fee';
		const collapsed = collapseCommentaryHits([
			hit({
				title: 'The First Epistle to the Corinthians',
				bookId: 'f1',
				seriesId: nicnt,
				seriesLabel: 'NICNT',
				authorKey: feeId,
				authorShort: 'Fee',
				rating: null
			}),
			hit({
				title: 'The First Epistle to the Corinthians',
				bookId: 'f2',
				seriesId: nicnt,
				seriesLabel: 'NICNT',
				authorKey: feeId,
				authorShort: 'Fee',
				rating: 5
			})
		]);
		expect(collapsed).toHaveLength(1);
		expect(collapsed[0]?.title).toBe('The First Epistle to the Corinthians');
		expect(collapsed[0]?.rating).toBe(5);
		expect(collapsed[0]?.bookId).toBe('f2');
	});

	it('does not collapse standalone books without series', () => {
		const collapsed = collapseCommentaryHits([
			hit({ title: 'A', bookId: 'a1', authorKey: 'p1', seriesId: null }),
			hit({ title: 'B', bookId: 'a2', authorKey: 'p1', seriesId: null })
		]);
		expect(collapsed).toHaveLength(2);
	});

	it('merges a series-less set that shares a title and author (Treasury of David)', () => {
		const collapsed = collapseCommentaryHits([
			hit({
				title: 'The Treasury of David',
				bookId: 't1',
				authorKey: 'spurgeon',
				authorShort: 'Spurgeon',
				seriesId: null
			}),
			hit({
				title: 'The Treasury of David',
				bookId: 't2',
				authorKey: 'spurgeon',
				authorShort: 'Spurgeon',
				seriesId: null
			}),
			hit({
				title: 'The Treasury of David',
				bookId: 't3',
				authorKey: 'spurgeon',
				authorShort: 'Spurgeon',
				seriesId: null,
				rating: 4
			})
		]);
		expect(collapsed).toHaveLength(1);
		expect(collapsed[0]?.title).toBe('The Treasury of David');
		expect(collapsed[0]?.rating).toBe(4);
		expect(collapsed[0]?.bookId).toBe('t3');
		expect(collapsed[0]?.memberBookIds).toEqual(['t1', 't2', 't3']);
	});

	it('keeps same-title standalones by different authors, and authorless copies, separate', () => {
		const collapsed = collapseCommentaryHits([
			hit({ title: 'Romans', bookId: 'r1', authorKey: 'a', seriesId: null }),
			hit({ title: 'Romans', bookId: 'r2', authorKey: 'b', seriesId: null }),
			hit({ title: 'Commentary', bookId: 'c1', authorKey: null, seriesId: null }),
			hit({ title: 'Commentary', bookId: 'c2', authorKey: null, seriesId: null })
		]);
		expect(collapsed).toHaveLength(4);
	});

	it('keeps every volume id and stays active until all members are parked', () => {
		const mixed = collapseCommentaryHits([
			hit({
				title: 'Genesis 1-15',
				bookId: 'w1',
				seriesId: wbc,
				authorKey: wenhamId,
				shelfDismissed: true
			}),
			hit({
				title: 'Genesis 16-50',
				bookId: 'w2',
				seriesId: wbc,
				authorKey: wenhamId,
				shelfDismissed: false
			})
		]);
		expect(mixed).toHaveLength(1);
		expect(mixed[0]?.shelfDismissed).toBe(false);
		expect(mixed[0]?.memberBookIds).toEqual(['w1', 'w2']);

		const parked = collapseCommentaryHits([
			hit({
				title: 'Genesis 1-15',
				bookId: 'w1',
				seriesId: wbc,
				authorKey: wenhamId,
				shelfDismissed: true
			}),
			hit({
				title: 'Genesis 16-50',
				bookId: 'w2',
				seriesId: wbc,
				authorKey: wenhamId,
				shelfDismissed: true
			})
		]);
		expect(parked[0]?.shelfDismissed).toBe(true);
		expect(parked[0]?.memberBookIds).toEqual(['w1', 'w2']);
	});
});

describe('filter + sort', () => {
	const rows: ByBookRow[] = emptyByBookRows().map((r) => {
		if (r.bibleBook === 'Genesis') {
			return {
				...r,
				sermonCount: 2,
				latestSermonOn: '2026-07-01',
				commentaryCount: 1,
				fourStarCount: 1,
				commentaries: [hit({ title: 'Wenham', rating: 5, bookId: 'w' })],
				alsoOnShelf: []
			};
		}
		if (r.bibleBook === 'Matthew') {
			return {
				...r,
				sermonCount: 0,
				commentaryCount: 0,
				fourStarCount: 0,
				commentaries: [],
				alsoOnShelf: []
			};
		}
		if (r.bibleBook === 'Romans') {
			return {
				...r,
				sermonCount: 5,
				latestSermonOn: '2025-12-25',
				commentaryCount: 3,
				fourStarCount: 0,
				commentaries: [
					hit({ title: 'Moo', rating: 3, bookId: 'm' }),
					hit({ title: 'Cranfield', rating: 2, bookId: 'c' }),
					hit({ title: 'Dunn', rating: null, bookId: 'd' })
				],
				alsoOnShelf: []
			};
		}
		return r;
	});

	it('filters OT / has sermons / has 4★+', () => {
		expect(
			filterByBookRows(rows, baseFilters({ testament: 'ot' })).every((r) => r.testament === 'ot')
		).toBe(true);
		expect(
			filterByBookRows(rows, baseFilters({ hasSermons: true })).map((r) => r.bibleBook)
		).toEqual(['Genesis', 'Romans']);
		expect(
			filterByBookRows(rows, baseFilters({ hasFourStar: true })).map((r) => r.bibleBook)
		).toEqual(['Genesis']);
	});

	it('sorts metrics bidirectionally with canon tiebreak', () => {
		const subset = rows.filter((r) => ['Genesis', 'Matthew', 'Romans'].includes(r.bibleBook));
		const most = sortByBookRows(subset, 'sermons', 'desc');
		expect(most.map((r) => r.bibleBook)).toEqual(['Romans', 'Genesis', 'Matthew']);
		const least = sortByBookRows(subset, 'sermons', 'asc');
		expect(least.map((r) => r.bibleBook)).toEqual(['Matthew', 'Genesis', 'Romans']);
		const canon = sortByBookRows(subset, 'canon', 'asc');
		expect(canon.map((r) => r.bibleBook)).toEqual(['Genesis', 'Matthew', 'Romans']);
	});
});

describe('URL filters', () => {
	it('parses and round-trips non-default params', () => {
		const url = new URL(
			'https://example.test/sermons/by-book?sort=sermons&dir=asc&testament=nt&has_sermons=1&has_4star=1'
		);
		const f = parseByBookListFilters(url);
		expect(f).toEqual({
			sort: 'sermons',
			sortDir: 'asc',
			testament: 'nt',
			hasSermons: true,
			hasFourStar: true
		});
		expect(byBookFiltersToSearchParams(f).toString()).toBe(
			'sort=sermons&dir=asc&testament=nt&has_sermons=1&has_4star=1'
		);
	});

	it('ignores legacy no_commentaries param', () => {
		const f = parseByBookListFilters(
			new URL('https://example.test/sermons/by-book?no_commentaries=1')
		);
		expect(f).not.toHaveProperty('noCommentaries');
		expect(byBookFiltersToSearchParams(f).toString()).toBe('');
	});

	it('defaults metric sort dir to desc and canon to asc', () => {
		expect(defaultSortDir('canon')).toBe('asc');
		expect(defaultSortDir('four_star')).toBe('desc');
		expect(
			parseByBookListFilters(new URL('https://x/sermons/by-book?sort=commentaries')).sortDir
		).toBe('desc');
	});
});

describe('summarizeByBookRows', () => {
	it('counts distinct commentaries and 4★+ books', () => {
		const rows = emptyByBookRows().map((r) => {
			if (r.bibleBook === 'Genesis' || r.bibleBook === 'Exodus') {
				return {
					...r,
					commentaries: [hit({ title: 'Shared', rating: 5, bookId: 'same' })]
				};
			}
			if (r.bibleBook === 'Matthew') {
				return {
					...r,
					commentaries: [hit({ title: 'Other', rating: 3, bookId: 'other' })]
				};
			}
			return r;
		});
		const s = summarizeByBookRows(rows, 12);
		expect(s.sermonTotal).toBe(12);
		expect(s.commentaryTotal).toBe(2);
		expect(s.fourStarTotal).toBe(1);
	});

	it('leaves parked commentaries out of the active and four-star totals', () => {
		const rows = emptyByBookRows().map((r) => {
			if (r.bibleBook === 'Genesis') {
				return {
					...r,
					commentaries: [
						hit({ title: 'Wenham', rating: 5, bookId: 'w' }),
						hit({ title: 'Henry', rating: 5, bookId: 'h', shelfDismissed: true })
					]
				};
			}
			if (r.bibleBook === 'Psalms') {
				return {
					...r,
					commentaries: [hit({ title: 'Henry', rating: 5, bookId: 'h2', shelfDismissed: true })]
				};
			}
			return r;
		});
		const s = summarizeByBookRows(rows, 0);
		expect(s.commentaryTotal).toBe(1);
		expect(s.fourStarTotal).toBe(1);
	});
});
