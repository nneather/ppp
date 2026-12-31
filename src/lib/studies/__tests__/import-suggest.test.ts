import { describe, expect, it } from 'vitest';
import {
	bibleBooksInDisplay,
	buildImportChecklist,
	groupImportSetSections,
	importChecklistLead,
	importGroupName,
	importSectionDisplayLabel,
	importSelectableKeys,
	parseImportTarget,
	parsePaperListShow,
	setIdForGroupName,
	splitAvoidedImportRows,
	suggestResourceSets,
	visibleImportChecklistRows,
	withCitationGuidance,
	AVOIDED_IMPORT_HINT,
	type ImportCandidate,
	type ImportChecklistRow,
	type ImportSetSummary
} from '../import-suggest';
import { nextStudyUsage, includeInCompiledBibliography } from '../source-usage';
import { paperDisplayLead } from '../paper-display';

describe('citation guidance in the import checklist', () => {
	const base = { notes: null, seriesAbbreviation: null, volumeCount: null };

	it('fills guidance from a b:/e: lookup without touching rows that have one', () => {
		const rows = withCitationGuidance<ImportCandidate>(
			[
				{ ...base, bookId: 'isbe', essayId: null, title: 'ISBE' },
				{ ...base, bookId: null, essayId: 'art', title: 'Dress' },
				{ ...base, bookId: 'kept', essayId: null, title: 'K', citationGuidance: 'recommended' as const }
			],
			new Map([
				['b:isbe', { guidance: 'avoid' as const, note: 'Dated' }],
				['e:art', { guidance: 'historic_only' as const, note: null }],
				['b:kept', { guidance: 'avoid' as const, note: null }]
			])
		);
		expect(rows.map((r) => r.citationGuidance)).toEqual(['avoid', 'historic_only', 'recommended']);
		expect(rows[0]!.citationGuidanceNote).toBe('Dated');
	});

	it('moves avoided rows to the opt-in list unless already attached', () => {
		const rows = buildImportChecklist(
			[
				{ ...base, bookId: 'isbe', essayId: null, title: 'ISBE', citationGuidance: 'avoid', citationGuidanceNote: '1929' },
				{ ...base, bookId: 'on-paper', essayId: null, title: 'On paper', citationGuidance: 'avoid' },
				{ ...base, bookId: 'old', essayId: null, title: 'Old', citationGuidance: 'historic_only' },
				{ ...base, bookId: 'plain', essayId: null, title: 'Plain' }
			],
			['on-paper'],
			[]
		);
		const split = splitAvoidedImportRows(rows);
		expect(split.rows.map((r) => r.bookId)).toEqual(['on-paper', 'old', 'plain']);
		expect(split.avoided.map((r) => r.bookId)).toEqual(['isbe']);
		expect(split.avoided[0]!.hint).toBe(`${AVOIDED_IMPORT_HINT} — 1929`);
	});
});

const sets: ImportSetSummary[] = [
	{
		id: 'set-rom',
		name: 'Commentaries: Romans',
		kind: 'bible_book',
		rules: [{ kind: 'bible_book', value: 'Romans' }]
	},
	{
		id: 'set-ps',
		name: 'Commentaries: Psalms',
		kind: 'bible_book',
		rules: [{ kind: 'bible_book', value: 'Psalms' }]
	},
	{
		id: 'set-nt',
		name: 'NT language tools',
		kind: 'language',
		rules: [{ kind: 'genre', value: 'Greek Language Tools' }]
	},
	{
		id: 'set-ot',
		name: 'OT language tools',
		kind: 'language',
		rules: [{ kind: 'genre', value: 'Hebrew Language Tools' }]
	},
	{
		id: 'set-st',
		name: 'Systematic Theology',
		kind: 'custom',
		rules: []
	},
	{
		id: 'set-cov',
		name: 'Covenant theology',
		kind: 'custom',
		rules: [{ kind: 'topic', value: 'covenant' }]
	}
];

describe('suggestResourceSets', () => {
	it('suggests commentary, testament tools, and systematics for an expository passage', () => {
		const suggested = suggestResourceSets(
			{ topical: false, passageDisplay: 'Romans 8:28–30', topic: null },
			sets
		);
		expect(suggested.map((s) => [s.name, s.reason])).toEqual([
			['Commentaries: Romans', 'passage'],
			['NT language tools', 'testament'],
			['Systematic Theology', 'expository']
		]);
	});

	it('suggests both testaments when the passage names OT and NT books', () => {
		const suggested = suggestResourceSets(
			{ topical: false, passageDisplay: 'Psalm 110 and Hebrews 1', topic: null },
			sets
		);
		expect(suggested.map((s) => s.name)).toEqual([
			'Commentaries: Psalms',
			'OT language tools',
			'NT language tools',
			'Systematic Theology'
		]);
	});

	it('suggests topic sets for a topical paper, and the commentary when a passage is set', () => {
		const suggested = suggestResourceSets(
			{ topical: true, passageDisplay: 'Romans 9', topic: 'Covenant and election' },
			sets
		);
		expect(suggested.map((s) => [s.name, s.reason])).toEqual([
			['Covenant theology', 'topical'],
			['Commentaries: Romans', 'passage']
		]);
	});

	it('does not treat a short topic fragment as a match', () => {
		const suggested = suggestResourceSets(
			{ topical: true, passageDisplay: null, topic: 'sin' },
			sets
		);
		expect(suggested).toEqual([]);
	});
});

describe('bibleBooksInDisplay', () => {
	it('prefers 1 John over John', () => {
		expect(bibleBooksInDisplay('1 John 4:8')).toEqual(['1 John']);
	});
});

describe('import checklist', () => {
	it('names groups after the set or prior paper', () => {
		expect(importGroupName('set', 'Commentaries: Romans')).toBe('Commentaries: Romans');
		expect(importGroupName('paper', 'Psalm 110 exegesis')).toBe('From: Psalm 110 exegesis');
	});

	it('keeps a journal article as its own checklist row', () => {
		const rows = buildImportChecklist(
			[
				{
					bookId: null,
					essayId: null,
					articleId: 'art-1',
					title: 'Inheritance in Paul and Ephesians',
					notes: null
				}
			],
			[],
			[],
			['art-1']
		);
		expect(rows).toHaveLength(1);
		expect(rows[0]?.key).toBe('a:art-1');
		expect(rows[0]?.attached).toBe(true);
	});

	it('marks already-attached rows and keeps notes', () => {
		const rows = buildImportChecklist(
			[
				{ bookId: 'b1', essayId: null, title: 'Already', notes: 'keep me' },
				{ bookId: null, essayId: 'e1', title: 'New essay', notes: null }
			],
			['b1'],
			[]
		);
		expect(rows.map((r) => [r.title, r.attached, r.notes])).toEqual([
			['Already', true, 'keep me'],
			['New essay', false, null]
		]);
	});

	it('maps an import group name back to its set', () => {
		expect(setIdForGroupName('Commentaries: Romans', sets)).toBe('set-rom');
		expect(setIdForGroupName('From: Psalm 110', sets)).toBeNull();
	});

	it('leads with the series abbreviation when present', () => {
		expect(importChecklistLead({ title: 'The Epistle to the Romans', seriesAbbreviation: 'NICNT' })).toBe(
			'NICNT'
		);
		expect(importChecklistLead({ title: 'Cost of Discipleship', seriesAbbreviation: null })).toBe(
			'Cost of Discipleship'
		);
	});

	it('labels bible_book sections Books of the Bible and groups by kind', () => {
		expect(importSectionDisplayLabel('bible_book', 'Bible books')).toBe('Books of the Bible');
		const sections = groupImportSetSections(sets);
		const bible = sections.find((s) => s.kind === 'bible_book');
		expect(bible?.displayLabel).toBe('Books of the Bible');
		expect(bible?.sets.map((s) => s.name)).toEqual([
			'Commentaries: Psalms',
			'Commentaries: Romans'
		]);
	});

	it('Select all keys ignore not-included and attached rows', () => {
		const rows: ImportChecklistRow[] = [
			{
				key: 'b:a',
				bookId: 'a',
				essayId: null,
				title: 'Included',
				notes: null,
				attached: false
			},
			{
				key: 'b:b',
				bookId: 'b',
				essayId: null,
				title: 'Attached',
				notes: null,
				attached: true
			},
			{
				key: 'b:c',
				bookId: 'c',
				essayId: null,
				title: 'Excluded',
				notes: null,
				attached: false
			}
		];
		expect(importSelectableKeys(rows, new Set(['b:c']))).toEqual(['b:a']);
	});

	it('filters by title, abbreviation, or author and sorts authors with blanks last', () => {
		const rows: ImportChecklistRow[] = [
			{
				key: 'b:a',
				bookId: 'a',
				essayId: null,
				title: 'Romans',
				notes: null,
				attached: false,
				authors: 'Douglas J. Moo',
				seriesAbbreviation: 'NICNT'
			},
			{
				key: 'b:b',
				bookId: 'b',
				essayId: null,
				title: 'Matthew',
				notes: null,
				attached: false,
				authors: null,
				seriesAbbreviation: 'PNTC'
			},
			{
				key: 'b:c',
				bookId: 'c',
				essayId: null,
				title: 'Galatians',
				notes: null,
				attached: false,
				authors: 'F. F. Bruce',
				seriesAbbreviation: 'NIGTC'
			}
		];
		expect(visibleImportChecklistRows(rows, 'moo', 'title').map((r) => r.key)).toEqual(['b:a']);
		expect(visibleImportChecklistRows(rows, 'nigtc', 'title').map((r) => r.key)).toEqual(['b:c']);
		expect(visibleImportChecklistRows(rows, '', 'author').map((r) => r.authors)).toEqual([
			'Douglas J. Moo',
			'F. F. Bruce',
			null
		]);
		expect(visibleImportChecklistRows(rows, '', 'title').map((r) => r.key)).toEqual(['b:a', 'b:b', 'b:c']);
	});
});

describe('parse helpers', () => {
	it('reads archived show and import targets', () => {
		expect(parsePaperListShow('archived')).toBe('archived');
		expect(parsePaperListShow(null)).toBe('active');
		expect(parseImportTarget('set:11111111-1111-4111-8111-111111111111')).toEqual({
			kind: 'set',
			id: '11111111-1111-4111-8111-111111111111'
		});
		expect(parseImportTarget('sections')).toEqual({ kind: 'sections', id: 'sections' });
		expect(parseImportTarget('nope')).toBeNull();
	});
});

describe('usage and display', () => {
	it('cycles usage and keeps candidates out of the default bibliography', () => {
		expect(nextStudyUsage('candidate')).toBe('consulted');
		expect(nextStudyUsage('consulted')).toBe('cited');
		expect(nextStudyUsage('cited')).toBe('candidate');
		expect(includeInCompiledBibliography('candidate', false)).toBe(false);
		expect(includeInCompiledBibliography('consulted', false)).toBe(true);
		expect(includeInCompiledBibliography('candidate', true)).toBe(true);
	});

	it('leads with the passage when one is set', () => {
		expect(paperDisplayLead({ title: 'Exegesis', passage_display: 'Psalm 110' })).toEqual({
			lead: 'Psalm 110',
			detail: 'Exegesis'
		});
		expect(paperDisplayLead({ title: 'Exegesis', passage_display: null })).toEqual({
			lead: 'Exegesis',
			detail: null
		});
	});
});
