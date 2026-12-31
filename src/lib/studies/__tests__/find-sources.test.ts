import { describe, expect, it } from 'vitest';
import {
	FIND_PAGE_SIZE,
	classifyScriptureRow,
	formatScriptureRow,
	matchedKeywords,
	rankFindHits,
	targetKey,
	topicKeywords,
	visibleHits,
	type FindEvidence,
	type FindTarget
} from '../find-sources';
import type { StudyPassageRange } from '../passage-ranges';

const range = (over: Partial<StudyPassageRange> = {}): StudyPassageRange => ({
	bibleBook: 'Revelation',
	chapter: 21,
	verse: 18,
	chapterEnd: 21,
	verseEnd: 21,
	...over
});

const book = (id: string, title = id): FindTarget => ({ kind: 'book', id, title, subtitle: null });
const essay = (id: string, title = id): FindTarget => ({ kind: 'essay', id, title, subtitle: null });
const ev = (
	target: FindTarget,
	reason: FindEvidence['reason'],
	distinct: string,
	detail = ''
): FindEvidence => ({ target, reason, distinct, detail });

describe('topicKeywords', () => {
	it('keeps topic words, stems them, and drops Bible book names and filler', () => {
		const words = topicKeywords(
			"Gold, pearls, and costly dress: adornment and luxury imagery (women's adornment, Babylon the harlot, the New Jerusalem) in 1 Timothy and Revelation"
		);
		expect(words).toEqual(
			expect.arrayContaining(['gold', 'pearl', 'dress', 'adorn', 'luxu', 'wom', 'babylon', 'harlot', 'jerusalem'])
		);
		expect(words).not.toContain('timothy');
		expect(words).not.toContain('revelation');
		expect(words).not.toContain('imagery');
		expect(words).not.toContain('new');
		expect(new Set(words).size).toBe(words.length);
	});

	it('returns nothing for empty or null text', () => {
		expect(topicKeywords(null)).toEqual([]);
		expect(topicKeywords('  ')).toEqual([]);
	});

	it('caps the number of words', () => {
		const many = 'alpha bravo charlie delta echoes foxtrot golfer hotel india juliet kilo lima';
		expect(topicKeywords(many, 4)).toHaveLength(4);
	});

	it('does not strip the s from a word ending in ss', () => {
		expect(topicKeywords('dress')).toEqual(['dress']);
		expect(topicKeywords('dresses')).toEqual(['dress']);
	});
});

describe('matchedKeywords', () => {
	it('matches the start of a word, not the middle', () => {
		expect(matchedKeywords('Dress and Ornamentation', ['dress', 'adorn'])).toEqual(['dress']);
		expect(matchedKeywords('Address, Forms of', ['dress'])).toEqual([]);
		expect(matchedKeywords('Women: New Testament', ['wom'])).toEqual(['wom']);
	});
});

describe('classifyScriptureRow', () => {
	const row = (over = {}) => ({
		chapter_start: 21,
		verse_start: null as number | null,
		chapter_end: null as number | null,
		verse_end: null as number | null,
		...over
	});

	it('is exact when the index row names a verse', () => {
		expect(classifyScriptureRow(row({ verse_start: 18 }), range())).toBe('exact');
	});

	it('is whole chapter when the row names no verse and the passage is narrower', () => {
		expect(classifyScriptureRow(row(), range())).toBe('chapter');
		expect(classifyScriptureRow(row({ chapter_end: 22 }), range())).toBe('chapter');
	});

	it('is exact when the paper passage is itself a whole chapter', () => {
		expect(
			classifyScriptureRow(row(), range({ verse: null, verseEnd: null, chapterEnd: null }))
		).toBe('exact');
	});
});

describe('formatScriptureRow', () => {
	it('writes verses, chapters, and spans', () => {
		const base = { chapter_start: 21, verse_start: 18, chapter_end: null, verse_end: null };
		expect(formatScriptureRow('Revelation', base)).toBe('Revelation 21:18');
		expect(formatScriptureRow('Revelation', { ...base, chapter_end: 21, verse_end: 21 })).toBe(
			'Revelation 21:18–21'
		);
		expect(
			formatScriptureRow('Revelation', {
				chapter_start: 17,
				verse_start: null,
				chapter_end: 18,
				verse_end: null
			})
		).toBe('Revelation 17–18');
		expect(
			formatScriptureRow('1 Peter', {
				chapter_start: 3,
				verse_start: null,
				chapter_end: null,
				verse_end: null
			})
		).toBe('1 Peter 3');
	});
});

describe('rankFindHits', () => {
	const bavinck = book('bavinck', 'Reformed Dogmatics');
	const mounce = book('mounce', 'Pastoral Epistles');
	const dress = essay('dress', 'Dress and Ornamentation');

	it('ranks exact verses over commentaries over titles', () => {
		const { hits } = rankFindHits(
			[
				ev(dress, 'title', 'dress', '“dress”'),
				ev(mounce, 'commentary', '1 Timothy', '1 Timothy'),
				ev(bavinck, 'exact', 'Revelation 21:18–21', 'Revelation 21:18–21 p. 719')
			],
			new Set()
		);
		expect(hits.map((hit) => hit.id)).toEqual(['bavinck', 'mounce', 'dress']);
	});

	it('merges evidence for one book and adds a little for each extra passage', () => {
		const { hits } = rankFindHits(
			[
				ev(bavinck, 'exact', 'Revelation 21:18–21', 'a'),
				ev(bavinck, 'exact', '1 Timothy 2:9–10', 'b'),
				ev(bavinck, 'chapter', 'Revelation 17:4', 'c'),
				ev(mounce, 'exact', 'Revelation 21:18–21', 'a')
			],
			new Set()
		);
		expect(hits).toHaveLength(2);
		expect(hits[0]!.id).toBe('bavinck');
		expect(hits[0]!.reasons).toEqual(['exact', 'chapter']);
		expect(hits[0]!.score).toBeGreaterThan(hits[1]!.score);
	});

	it('does not count the same passage twice', () => {
		const once = rankFindHits([ev(bavinck, 'exact', 'p1', 'a')], new Set()).hits[0]!.score;
		const twice = rankFindHits(
			[ev(bavinck, 'exact', 'p1', 'a'), ev(bavinck, 'exact', 'p1', 'a2')],
			new Set()
		).hits[0]!.score;
		expect(twice).toBe(once);
	});

	it('skips sources already attached and counts them', () => {
		const attached = new Set([targetKey('book', 'bavinck')]);
		const { hits, attachedHidden } = rankFindHits(
			[ev(bavinck, 'exact', 'p', 'a'), ev(mounce, 'commentary', 'x', 'x')],
			attached
		);
		expect(hits.map((hit) => hit.id)).toEqual(['mounce']);
		expect(attachedHidden).toBe(1);
	});

	it('drops sources marked avoid and counts them; historic-only stays with its label', () => {
		const dated = { ...book('isbe', 'ISBE vol. 2'), citationGuidance: 'avoid' as const };
		const historic = {
			...essay('isbe-art', 'Dress'),
			citationGuidance: 'historic_only' as const,
			citationGuidanceNote: '1929 article'
		};
		const { hits, avoidedHidden } = rankFindHits(
			[ev(dated, 'exact', 'p', 'a'), ev(historic, 'title', 'dress', ''), ev(mounce, 'commentary', 'x', 'x')],
			new Set()
		);
		expect(hits.map((hit) => hit.id).sort()).toEqual(['isbe-art', 'mounce']);
		expect(avoidedHidden).toBe(1);
		const art = hits.find((hit) => hit.id === 'isbe-art')!;
		expect(art.citationGuidance).toBe('historic_only');
		expect(art.citationGuidanceNote).toBe('1929 article');
	});

	it('drops a source when any evidence for it says avoid', () => {
		const plain = book('isbe', 'ISBE');
		const dated = { ...plain, citationGuidance: 'avoid' as const };
		const { hits, avoidedHidden } = rankFindHits(
			[ev(plain, 'outline', 'w', ''), ev(dated, 'exact', 'p', '')],
			new Set()
		);
		expect(hits).toEqual([]);
		expect(avoidedHidden).toBe(1);
	});

	it('an attached avoided source counts as attached, not as dated', () => {
		const dated = { ...book('isbe', 'ISBE'), citationGuidance: 'avoid' as const };
		const { attachedHidden, avoidedHidden } = rankFindHits(
			[ev(dated, 'exact', 'p', '')],
			new Set([targetKey('book', 'isbe')])
		);
		expect(attachedHidden).toBe(1);
		expect(avoidedHidden).toBe(0);
	});

	it('treats a book and an essay with the same id as different sources', () => {
		const { hits } = rankFindHits(
			[ev(book('same'), 'exact', 'p', ''), ev(essay('same'), 'title', 'w', '')],
			new Set([targetKey('book', 'same')])
		);
		expect(hits.map((hit) => hit.kind)).toEqual(['essay']);
	});

	it('caps detail lines and says how many were left out', () => {
		const { hits } = rankFindHits(
			[
				ev(bavinck, 'exact', 'a', 'one'),
				ev(bavinck, 'commentary', 'b', 'two'),
				ev(bavinck, 'chapter', 'c', 'three'),
				ev(bavinck, 'title', 'd', 'four'),
				ev(bavinck, 'outline', 'e', 'five')
			],
			new Set()
		);
		expect(hits[0]!.details).toHaveLength(3);
		expect(hits[0]!.moreDetails).toBe(2);
	});

	it('limits the result list and breaks ties by title', () => {
		const items = ['c', 'a', 'b'].map((id) => ev(book(id, id), 'commentary', 'x', ''));
		const { hits } = rankFindHits(items, new Set(), 2);
		expect(hits.map((hit) => hit.title)).toEqual(['a', 'b']);
	});
});

describe('visibleHits', () => {
	it('shows a page at a time', () => {
		const rows = Array.from({ length: 20 }, (_, i) => i);
		expect(visibleHits(rows, FIND_PAGE_SIZE)).toHaveLength(FIND_PAGE_SIZE);
		expect(visibleHits(rows, FIND_PAGE_SIZE * 2)).toHaveLength(16);
		expect(visibleHits(rows, 100)).toHaveLength(20);
		expect(visibleHits(rows, -1)).toEqual([]);
	});
});
