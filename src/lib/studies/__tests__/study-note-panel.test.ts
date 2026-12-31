import { describe, expect, it } from 'vitest';
import { splitStudyNotesForPanel, studyNotesSummary } from '../study-note.ts';

type N = { id: string; sourceId: string | null; quote: string | null };

const n = (id: string, sourceId: string | null, quote: string | null = null): N => ({
	id,
	sourceId,
	quote
});

describe('splitStudyNotesForPanel', () => {
	it('keeps plain notes in order and groups quotes by source', () => {
		const notes = [
			n('a', 's1'),
			n('q1', 's2', 'first quote'),
			n('b', null),
			n('q2', 's1', 'other'),
			n('q3', 's2', 'second quote'),
			n('blank', 's2', '   ')
		];
		const { plain, quoteGroups } = splitStudyNotesForPanel(notes);
		expect(plain.map((x) => x.id)).toEqual(['a', 'b', 'blank']);
		expect(quoteGroups.map((g) => g.sourceId)).toEqual(['s2', 's1']);
		expect(quoteGroups[0].notes.map((x) => x.id)).toEqual(['q1', 'q3']);
		expect(quoteGroups[1].notes.map((x) => x.id)).toEqual(['q2']);
	});

	it('handles an empty list', () => {
		expect(splitStudyNotesForPanel([])).toEqual({ plain: [], quoteGroups: [] });
	});
});

describe('studyNotesSummary', () => {
	it('names notes and quotes', () => {
		expect(studyNotesSummary({ plain: 3, quotes: 10 })).toBe('3 notes · 10 quotes');
		expect(studyNotesSummary({ plain: 1, quotes: 0 })).toBe('1 note');
		expect(studyNotesSummary({ plain: 0, quotes: 1 })).toBe('1 quote');
		expect(studyNotesSummary({ plain: 0, quotes: 0 })).toBe('');
	});
});
