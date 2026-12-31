import { describe, expect, it } from 'vitest';
import { book } from '#lib/library/turabian/__tests__/fixtures.ts';
import type { BookAuthorAssignment } from '#lib/types/library.ts';
import type {
	PaperArticleSourceView,
	PaperBookSourceView,
	PaperEssaySourceView
} from '#lib/studies/paper-sources.ts';
import {
	compareExcerpts,
	excerptCitationPage,
	excerptFootnote,
	excerptFromNote,
	excerptsBySource,
	excerptShortForm,
	isQuoteEntry,
	moveExcerptIds,
	nextExcerptSortOrder
} from '#lib/studies/source-excerpt.ts';
import type { StudyNoteView } from '#lib/studies/study-note.ts';

function author(label: string, role: BookAuthorAssignment['role'] = 'author'): BookAuthorAssignment {
	return { person_id: label, person_label: label, role, sort_order: 0 };
}

const abdVolume2 = (overrides: Parameters<typeof book>[0] = {}) =>
	book({
		work_type: 'reference_work',
		genre: 'Biblical Reference',
		title: 'The Anchor Bible Dictionary',
		volume_number: '2',
		total_volumes: 6,
		authors: [author('David N. Freedman', 'editor')],
		publisher: 'Doubleday',
		publisher_location: 'New York',
		year: 1992,
		...overrides
	});

function essaySource(volume: ReturnType<typeof book>): PaperEssaySourceView {
	return {
		kind: 'essay',
		sourceId: 'a397c165-41bf-4ca3-877a-23df372370b8',
		groupId: null,
		usage: 'consulted',
		notes: null,
		essayId: 'essay-dress',
		essay: {
			essay_title: 'Dress and Ornamentation',
			page_start: '232',
			page_end: '238',
			authors: [author('Douglas R. Edwards')]
		},
		volume,
		parentBookId: volume.id,
		parentOwned: true,
		authorsLabel: 'Douglas R. Edwards'
	};
}

/** The three pilot excerpts on ABD "Dress and Ornamentation". */
const PILOT_PAGES = ['235', '236', '236'];

describe('excerpt footnotes — pilot (ABD "Dress and Ornamentation", vol. 2)', () => {
	it('ABD with the series abbreviation uses the abbreviated Covenant form (§17.9.1)', () => {
		const source = essaySource(abdVolume2({ series_abbreviation: 'ABD' }));
		const full = PILOT_PAGES.map((page) => excerptFootnote(source, { page }).plain);
		const short = PILOT_PAGES.map((page) => excerptShortForm(source, { page }).plain);
		expect(full).toEqual([
			'Douglas R. Edwards, "Dress and Ornamentation," in ABD, 2:235.',
			'Douglas R. Edwards, "Dress and Ornamentation," in ABD, 2:236.',
			'Douglas R. Edwards, "Dress and Ornamentation," in ABD, 2:236.'
		]);
		expect(short).toEqual(full);
	});

	it('ABD without an abbreviation uses the essay-in-book form', () => {
		const source = essaySource(abdVolume2());
		expect(excerptFootnote(source, { page: '235' }).plain).toBe(
			'Douglas R. Edwards, "Dress and Ornamentation," in The Anchor Bible Dictionary, ed. David N. Freedman (New York: Doubleday, 1992), 2:235.'
		);
		expect(excerptShortForm(source, { page: '235' }).plain).toBe(
			'Edwards, "Dress and Ornamentation," 2:235.'
		);
		expect(excerptShortForm(source, { page: '236' }).plain).toBe(
			'Edwards, "Dress and Ornamentation," 2:236.'
		);
	});

	it('HTML italicizes the volume title and keeps curly quotes', () => {
		const source = essaySource(abdVolume2());
		const html = excerptFootnote(source, { page: '235' }).html;
		expect(html).toContain('<i>The Anchor Bible Dictionary</i>');
		expect(html).toContain('&ldquo;Dress and Ornamentation,&rdquo;');
	});

	it('does not double the volume when the page already names it', () => {
		const source = essaySource(abdVolume2());
		expect(excerptFootnote(source, { page: '2:235' }).plain).toMatch(/, 2:235\.$/);
		expect(excerptShortForm(source, { page: '2:235' }).plain).toBe(
			'Edwards, "Dress and Ornamentation," 2:235.'
		);
		const abd = essaySource(abdVolume2({ series_abbreviation: 'ABD' }));
		expect(excerptFootnote(abd, { page: '2:235' }).plain).toBe(
			'Douglas R. Edwards, "Dress and Ornamentation," in ABD, 2:235.'
		);
	});
});

/**
 * The three pilot rows (20261231160100_studies_note_quotes_pilot.sql) on the real
 * catalog shape: ABD vol. 2 of 6 (series ABD, ed. David Noel Freedman, Doubleday,
 * New York, 1992), essay "Dress and Ornamentation," pp. 232–238, Douglas R. Edwards
 * (20261211021417_library_abd_articles.sql).
 */
describe('pilot quote entries — from study_notes rows', () => {
	const PILOT_SOURCE = 'a397c165-41bf-4ca3-877a-23df372370b8';
	const pilotNotes: StudyNoteView[] = [
		noteRow({
			id: '3d9a7f12-e4b6-4c08-8b5a-c27e1f6d4a83',
			sourceId: PILOT_SOURCE,
			sortOrder: 3,
			page: '236',
			quote: 'As with men, outer garments of wealthy women could be made of linen with gold woven into the fabric (T. Job 25:7; Jos. Asen. 5:5)',
			body: ''
		}),
		noteRow({
			id: '6f3b2c1e-8d4a-4f7b-9c2e-5a1d7e3b9f04',
			sourceId: PILOT_SOURCE,
			sortOrder: 1,
			page: '235',
			quote: 'Roman citizens were especially status conscious, and this was reflected in the quality color and design of their clothing.',
			body: 'This means I need to make sure that I check where each letter was written to.'
		}),
		noteRow({
			id: 'b81e4a7d-2c93-4e5f-a6d1-0f8c3b7e2a95',
			sourceId: PILOT_SOURCE,
			sortOrder: 2,
			page: '236',
			quote: 'by the time of the empire, however, the wearing of tunics with purple bands was widespread (Bonfante and Jaunzems 1988: 1402–1403).',
			body: ''
		})
	];
	const realVolume = (overrides: Parameters<typeof book>[0] = {}) =>
		abdVolume2({
			id: '35acfe37-9ca7-4dd6-a193-55632a0f2a2f',
			series_name: 'Anchor Bible Dictionary',
			series_abbreviation: 'ABD',
			authors: [author('David Noel Freedman', 'editor')],
			...overrides
		});

	it('orders by sort_order and keeps the comment only on entry 1', () => {
		const entries = excerptsBySource(pilotNotes).get(PILOT_SOURCE)!;
		expect(entries.map((e) => e.sortOrder)).toEqual([1, 2, 3]);
		expect(entries.map((e) => e.comment)).toEqual([
			'This means I need to make sure that I check where each letter was written to.',
			null,
			null
		]);
	});

	it('real catalog shape (series abbreviation ABD): full and short notes', () => {
		const source = { ...essaySource(realVolume()), sourceId: PILOT_SOURCE };
		const entries = excerptsBySource(pilotNotes).get(PILOT_SOURCE)!;
		expect(entries.map((e) => excerptFootnote(source, e).plain)).toEqual([
			'Douglas R. Edwards, "Dress and Ornamentation," in ABD, 2:235.',
			'Douglas R. Edwards, "Dress and Ornamentation," in ABD, 2:236.',
			'Douglas R. Edwards, "Dress and Ornamentation," in ABD, 2:236.'
		]);
		expect(entries.map((e) => excerptShortForm(source, e).plain)).toEqual([
			'Douglas R. Edwards, "Dress and Ornamentation," in ABD, 2:235.',
			'Douglas R. Edwards, "Dress and Ornamentation," in ABD, 2:236.',
			'Douglas R. Edwards, "Dress and Ornamentation," in ABD, 2:236.'
		]);
	});

	it('if the series is left out of the citation (no abbreviation): essay-in-book form', () => {
		const source = {
			...essaySource(realVolume({ series_name: null, series_abbreviation: null })),
			sourceId: PILOT_SOURCE
		};
		const entries = excerptsBySource(pilotNotes).get(PILOT_SOURCE)!;
		expect(entries.map((e) => excerptFootnote(source, e).plain)).toEqual([
			'Douglas R. Edwards, "Dress and Ornamentation," in The Anchor Bible Dictionary, ed. David Noel Freedman (New York: Doubleday, 1992), 2:235.',
			'Douglas R. Edwards, "Dress and Ornamentation," in The Anchor Bible Dictionary, ed. David Noel Freedman (New York: Doubleday, 1992), 2:236.',
			'Douglas R. Edwards, "Dress and Ornamentation," in The Anchor Bible Dictionary, ed. David Noel Freedman (New York: Doubleday, 1992), 2:236.'
		]);
		expect(entries.map((e) => excerptShortForm(source, e).plain)).toEqual([
			'Edwards, "Dress and Ornamentation," 2:235.',
			'Edwards, "Dress and Ornamentation," 2:236.',
			'Edwards, "Dress and Ornamentation," 2:236.'
		]);
	});
});

describe('excerpt footnotes — whole books', () => {
	const monograph: PaperBookSourceView = {
		kind: 'book',
		sourceId: 'src-book',
		groupId: null,
		usage: 'cited',
		notes: null,
		citation: book({
			title: 'The Art of Biblical History',
			publisher: 'Zondervan',
			year: 1994
		}),
		owned: true,
		authorsLabel: 'V. Philips Long'
	};

	it('single-volume book: page after the publication facts', () => {
		expect(excerptFootnote(monograph, { page: '88' }).plain).toBe(
			'V. Philips Long, The Art of Biblical History (Grand Rapids, MI: Zondervan, 1994), 88.'
		);
		expect(excerptShortForm(monograph, { page: '88' }).plain).toBe('Long, Art of Biblical History, 88.');
	});

	const hodge: PaperBookSourceView = {
		...monograph,
		citation: book({
			title: 'Systematic Theology',
			authors: [author('Charles Hodge')],
			volume_number: '2',
			total_volumes: 3,
			publisher: 'Eerdmans',
			year: 1940
		}),
		authorsLabel: 'Charles Hodge'
	};

	it('multi-volume book: vol:page in both forms, never doubled', () => {
		expect(excerptFootnote(hodge, { page: '235' }).plain).toMatch(/, 2:235\.$/);
		expect(excerptShortForm(hodge, { page: '235' }).plain).toBe('Hodge, Systematic Theology, 2:235.');
		expect(excerptShortForm(hodge, { page: '2:235' }).plain).toBe('Hodge, Systematic Theology, 2:235.');
		expect(excerptFootnote(hodge, { page: '2:235' }).plain).not.toContain('2:2:235');
	});

	it('a numbered series volume keeps the page bare', () => {
		const inSeries: PaperBookSourceView = {
			...monograph,
			citation: book({
				title: 'Romans',
				series_name: 'Word Biblical Commentary',
				volume_number: '38',
				authors: [author('James D. G. Dunn')]
			})
		};
		expect(excerptShortForm(inSeries, { page: '12' }).plain).toBe('Dunn, Romans, 12.');
	});
});

describe('excerpt footnotes — journal articles', () => {
	const article: PaperArticleSourceView = {
		kind: 'article',
		sourceId: 'src-article',
		groupId: null,
		usage: 'cited',
		notes: null,
		articleId: 'art-1',
		article: {
			title: 'The Purple Stripe',
			journal_title: 'Journal of Roman Studies',
			volume: '78',
			issue: '2',
			year: 1988,
			page_start: '1398',
			page_end: '1410',
			authors: [author('Larissa Bonfante')]
		},
		authorsLabel: 'Larissa Bonfante'
	};

	it('the excerpt page replaces the stored span', () => {
		expect(excerptFootnote(article, { page: '1402' }).plain).toBe(
			'Larissa Bonfante, "The Purple Stripe," Journal of Roman Studies 78, no. 2 (1988): 1402.'
		);
		expect(excerptShortForm(article, { page: '1402' }).plain).toBe(
			'Bonfante, "The Purple Stripe," 1402.'
		);
	});

	it('without a page the note falls back to the stored span (Chicago elision)', () => {
		expect(excerptFootnote(article, { page: null }).plain).toBe(
			'Larissa Bonfante, "The Purple Stripe," Journal of Roman Studies 78, no. 2 (1988): 1398–410.'
		);
	});
});

describe('excerpt footnotes — missing fields', () => {
	it('no page keeps the [page] placeholder rather than inventing one', () => {
		const source = essaySource(abdVolume2());
		expect(excerptFootnote(source, { page: null }).plain).toMatch(/, 2:\[page\]\.$/);
		expect(excerptFootnote(source, { page: '   ' }).plain).toMatch(/, 2:\[page\]\.$/);
	});

	it('missing publisher, place, year, and editor are omitted', () => {
		const bare = essaySource(
			abdVolume2({ publisher: null, publisher_location: null, year: null, authors: [] })
		);
		expect(excerptFootnote(bare, { page: '235' }).plain).toBe(
			'Douglas R. Edwards, "Dress and Ornamentation," in The Anchor Bible Dictionary, 2:235.'
		);
	});

	it('no volume number: page alone', () => {
		const source = essaySource(abdVolume2({ volume_number: null, total_volumes: null }));
		expect(excerptShortForm(source, { page: '235' }).plain).toBe(
			'Edwards, "Dress and Ornamentation," 235.'
		);
	});

	it('a leading p. is dropped from the page', () => {
		expect(excerptCitationPage('p. 235')).toBe('235');
		expect(excerptCitationPage('pp. 235–36')).toBe('235–36');
		expect(excerptCitationPage('')).toBeUndefined();
		expect(excerptCitationPage(null)).toBeUndefined();
	});
});

function noteRow(overrides: Partial<StudyNoteView> & { id: string }): StudyNoteView {
	return {
		sourceId: 's1',
		page: null,
		passageDisplay: null,
		bibleBook: null,
		chapter: null,
		verseStart: null,
		verseEnd: null,
		body: '',
		quote: 'quoted text',
		sortOrder: null,
		createdAt: '2026-12-31T16:00:00Z',
		...overrides
	};
}

describe('quote entries from study_notes rows', () => {
	it('a quote on a source is an entry; plain, loose, and blank-quote notes are not', () => {
		expect(isQuoteEntry(noteRow({ id: 'a' }))).toBe(true);
		expect(isQuoteEntry(noteRow({ id: 'b', quote: null, body: 'plain' }))).toBe(false);
		expect(isQuoteEntry(noteRow({ id: 'c', quote: '   ', body: 'plain' }))).toBe(false);
		expect(isQuoteEntry(noteRow({ id: 'd', sourceId: null }))).toBe(false);
	});

	it('body becomes the comment; a blank body is no comment', () => {
		expect(excerptFromNote(noteRow({ id: 'a', body: '' }))!.comment).toBeNull();
		expect(excerptFromNote(noteRow({ id: 'a', body: '  ' }))!.comment).toBeNull();
		expect(excerptFromNote(noteRow({ id: 'a', body: 'Mine.' }))!.comment).toBe('Mine.');
		expect(excerptFromNote(noteRow({ id: 'b', quote: null, body: 'plain' }))).toBeNull();
	});
});

describe('excerpt ordering helpers', () => {
	it('groups by source: sort_order, nulls last, then created_at; plain notes skipped', () => {
		const map = excerptsBySource([
			noteRow({ id: 'c', sortOrder: 3 }),
			noteRow({ id: 'late-null', sortOrder: null, createdAt: '2026-12-31T18:00:00Z' }),
			noteRow({ id: 'early-null', sortOrder: null, createdAt: '2026-12-31T17:00:00Z' }),
			noteRow({ id: 'a', sortOrder: 1 }),
			noteRow({ id: 'x', sourceId: 's2', sortOrder: 1 }),
			noteRow({ id: 'plain', quote: null, body: 'a reading note', sortOrder: null }),
			noteRow({ id: 'b', sortOrder: 2 })
		]);
		expect(map.get('s1')!.map((e) => e.id)).toEqual(['a', 'b', 'c', 'early-null', 'late-null']);
		expect(map.get('s2')!.map((e) => e.id)).toEqual(['x']);
	});

	it('compareExcerpts puts numbered entries before unnumbered ones', () => {
		const a = { id: 'a', sortOrder: null, createdAt: '2026-01-01T00:00:00Z' };
		const b = { id: 'b', sortOrder: 9, createdAt: '2026-12-01T00:00:00Z' };
		expect(compareExcerpts(a, b)).toBeGreaterThan(0);
		expect(compareExcerpts(b, a)).toBeLessThan(0);
	});

	it('next sort order passes the highest number and the count', () => {
		expect(nextExcerptSortOrder([])).toBe(1);
		expect(nextExcerptSortOrder([{ sortOrder: 3 }, { sortOrder: 1 }])).toBe(4);
		expect(nextExcerptSortOrder([{ sortOrder: 1 }, { sortOrder: null }, { sortOrder: null }])).toBe(4);
	});

	it('moves one step and refuses no-op moves', () => {
		expect(moveExcerptIds(['a', 'b', 'c'], 'b', 'up')).toEqual(['b', 'a', 'c']);
		expect(moveExcerptIds(['a', 'b', 'c'], 'b', 'down')).toEqual(['a', 'c', 'b']);
		expect(moveExcerptIds(['a', 'b', 'c'], 'a', 'up')).toBeNull();
		expect(moveExcerptIds(['a', 'b', 'c'], 'c', 'down')).toBeNull();
		expect(moveExcerptIds(['a'], 'z', 'up')).toBeNull();
	});
});
