import { describe, expect, it } from 'vitest';
import type { BookAuthorAssignment } from '#lib/types/library.ts';
import type { BookCitationInput } from '#lib/library/turabian/index.ts';
import { groupPaperSources, paperSourceTitle, type PaperSourceView } from '../paper-sources';
import { filterStudySources, sortStudySources, studySourceSortKey } from '../source-sort';
import type { StudyTriageRating } from '../source-triage';

function person(last: string, role: BookAuthorAssignment['role'] = 'author', first = 'Test') {
	return {
		person_id: `p-${last.toLowerCase()}-${role}`,
		person_label: `${first} ${last}`,
		first_name: first,
		middle_name: null,
		last_name: last,
		suffix: null,
		role,
		sort_order: 0
	} satisfies BookAuthorAssignment;
}

function citation(id: string, title: string, authors: BookAuthorAssignment[]): BookCitationInput {
	return {
		id,
		title,
		subtitle: null,
		publisher: 'Test Press',
		publisher_location: 'Chicago',
		year: 2001,
		edition: null,
		total_volumes: null,
		original_year: null,
		reprint_publisher: null,
		reprint_location: null,
		reprint_year: null,
		series_name: null,
		series_abbreviation: null,
		volume_number: null,
		genre: null,
		work_type: 'monograph',
		language: 'english',
		authors
	};
}

type Extra = { triage?: StudyTriageRating | null; groupId?: string | null };

function book(title: string, authors: BookAuthorAssignment[], extra: Extra = {}): PaperSourceView {
	return {
		kind: 'book',
		sourceId: `book-${title}`,
		groupId: extra.groupId ?? null,
		usage: 'candidate',
		triageRating: extra.triage ?? null,
		notes: null,
		citation: citation(`b-${title}`, title, authors),
		owned: true,
		authorsLabel: null
	};
}

function essay(
	title: string,
	authors: BookAuthorAssignment[],
	volumeEditor = 'Aardvark',
	extra: Extra = {}
): PaperSourceView {
	return {
		kind: 'essay',
		sourceId: `essay-${title}`,
		groupId: extra.groupId ?? null,
		usage: 'candidate',
		triageRating: extra.triage ?? null,
		notes: null,
		essayId: `e-${title}`,
		essay: {
			essay_title: title,
			page_start: 1,
			page_end: 9,
			authors: authors.length > 0 ? authors : undefined
		},
		// The volume editor sorts first alphabetically; the essay must not use it.
		volume: { ...citation('vol', 'Dictionary of Things', [person(volumeEditor, 'editor')]), work_type: 'edited_volume' },
		parentBookId: 'vol',
		parentOwned: true,
		authorsLabel: null
	};
}

function article(title: string, authors: BookAuthorAssignment[], extra: Extra = {}): PaperSourceView {
	return {
		kind: 'article',
		sourceId: `article-${title}`,
		groupId: extra.groupId ?? null,
		usage: 'candidate',
		triageRating: extra.triage ?? null,
		notes: null,
		articleId: `a-${title}`,
		article: {
			title,
			journal_title: 'Journal of Tests',
			volume: '1',
			issue: null,
			year: 1990,
			page_start: '1',
			page_end: '10',
			doi: null,
			authors
		},
		authorsLabel: null
	};
}

const titles = (sources: PaperSourceView[]) => sources.map((s) => paperSourceTitle(s));

describe('studySourceSortKey', () => {
	it('uses the first author of a book', () => {
		const key = studySourceSortKey(book('Romans', [person('Moo'), person('Adams')]));
		expect(key.primary).toBe('moo');
	});

	it('falls back to the first editor when a book has no author', () => {
		const key = studySourceSortKey(book('Collected Essays', [person('Carson', 'editor')]));
		expect(key.primary).toBe('carson');
	});

	it('prefers an author over an editor on the same book', () => {
		const key = studySourceSortKey(book('Commentary', [person('Abbot', 'editor'), person('Zahn')]));
		expect(key.primary).toBe('zahn');
	});

	it('uses the essay author, not the volume editor', () => {
		const key = studySourceSortKey(essay('Grace', [person('Wright')]));
		expect(key.primary).toBe('wright');
	});

	it('uses the journal article author', () => {
		const key = studySourceSortKey(article('Inheritance', [person('Denton')]));
		expect(key.primary).toBe('denton');
	});

	it('puts the title in the author slot when there is no author', () => {
		const key = studySourceSortKey(essay('The Love of God', []));
		expect(key.primary).toBe('love of god');
		expect(key.title).toBe('love of god');
	});

	it('strips leading The / A / An from the title key', () => {
		expect(studySourceSortKey(book('The Cross', [person('Stott')])).title).toBe('cross');
		expect(studySourceSortKey(book('A Theology', [person('Ladd')])).title).toBe('theology');
		expect(studySourceSortKey(book('An Introduction', [person('Carson')])).title).toBe('introduction');
	});
});

describe('sortStudySources (author, then title)', () => {
	it('mixes books, editor-only books, essays, and articles by last name', () => {
		const sorted = sortStudySources([
			book('Zebra', [person('Young')]),
			article('Paul and Law', [person('Moo')]),
			essay('Covenant', [person('Bock')]),
			book('Handbook', [person('Leithart', 'editor')])
		]);
		expect(titles(sorted)).toEqual(['Covenant', 'Handbook', 'Paul and Law', 'Zebra']);
	});

	it('breaks author ties by title, ignoring leading articles', () => {
		const sorted = sortStudySources([
			book('The Zeal of God', [person('Moo')]),
			book('A Commentary on Romans', [person('Moo')]),
			book('An Epistle Study', [person('Moo')])
		]);
		expect(titles(sorted)).toEqual(['A Commentary on Romans', 'An Epistle Study', 'The Zeal of God']);
	});

	it('files unsigned sources under their title among signed ones', () => {
		const sorted = sortStudySources([
			book('Romans', [person('Schreiner')]),
			essay('The Kingdom', []),
			book('Galatians', [person('Bruce')]),
			essay('Agape', [])
		]);
		expect(titles(sorted)).toEqual(['Agape', 'Galatians', 'The Kingdom', 'Romans']);
	});

	it('is stable for identical keys and does not mutate the input', () => {
		const a = { ...book('Same', [person('Moo')]), sourceId: 'first' } as PaperSourceView;
		const b = { ...book('Same', [person('Moo')]), sourceId: 'second' } as PaperSourceView;
		const input = [a, b];
		const sorted = sortStudySources(input);
		expect(sorted.map((s) => s.sourceId)).toEqual(['first', 'second']);
		expect(sorted).not.toBe(input);
	});

	it('ignores triage in the default author mode', () => {
		const sorted = sortStudySources([
			book('B', [person('Zahn')], { triage: 'key' }),
			book('A', [person('Adams')], { triage: 'skip' })
		]);
		expect(titles(sorted)).toEqual(['A', 'B']);
	});

	it('sorts within each research group once bucketed', () => {
		const groups = [{ id: 'g1', name: 'Primary', sort_order: 0 }];
		const sorted = sortStudySources([
			book('Zeta', [person('Zahn')], { groupId: 'g1' }),
			book('Ungrouped Z', [person('Young')]),
			book('Alpha', [person('Adams')], { groupId: 'g1' }),
			book('Ungrouped A', [person('Barth')])
		]);
		const buckets = groupPaperSources(sorted, groups);
		expect(titles(buckets[0]!.sources)).toEqual(['Ungrouped A', 'Ungrouped Z']);
		expect(titles(buckets[1]!.sources)).toEqual(['Alpha', 'Zeta']);
	});
});

describe('sortStudySources (gut feel)', () => {
	it('orders Key → Maybe → unrated → Skip, then author, then title', () => {
		const sorted = sortStudySources(
			[
				book('Skip Z', [person('Zahn')], { triage: 'skip' }),
				book('Unrated', [person('Adams')]),
				book('Maybe B', [person('Moo')], { triage: 'maybe' }),
				book('Key Z', [person('Zahn')], { triage: 'key' }),
				book('Skip A', [person('Adams')], { triage: 'skip' }),
				book('Maybe A', [person('Bock')], { triage: 'maybe' }),
				book('Key A', [person('Adams')], { triage: 'key' })
			],
			'triage'
		);
		expect(titles(sorted)).toEqual([
			'Key A',
			'Key Z',
			'Maybe A',
			'Maybe B',
			'Unrated',
			'Skip A',
			'Skip Z'
		]);
	});

	it('treats a missing triageRating as unrated', () => {
		const legacy = book('Legacy', [person('Adams')]);
		delete (legacy as { triageRating?: unknown }).triageRating;
		const sorted = sortStudySources(
			[book('Skipped', [person('Adams')], { triage: 'skip' }), legacy, book('Kept', [person('Zahn')], { triage: 'maybe' })],
			'triage'
		);
		expect(titles(sorted)).toEqual(['Kept', 'Legacy', 'Skipped']);
	});
});

describe('filterStudySources', () => {
	const list = [
		book('Keep', [person('Adams')], { triage: 'key' }),
		book('Drop', [person('Bock')], { triage: 'skip' }),
		book('Unrated', [person('Carson')])
	];

	it('keeps Skip sources by default', () => {
		expect(titles(filterStudySources(list))).toEqual(['Keep', 'Drop', 'Unrated']);
		expect(titles(filterStudySources(list, { hideSkip: false }))).toEqual(['Keep', 'Drop', 'Unrated']);
	});

	it('hides only Skip sources when asked', () => {
		expect(titles(filterStudySources(list, { hideSkip: true }))).toEqual(['Keep', 'Unrated']);
	});
});
