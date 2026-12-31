import { describe, expect, it } from 'vitest';
import { formatStudyNotesCopy, type NoteCopyInput } from '../notes-copy';

const notes: NoteCopyInput[] = [
	{
		sourceKey: 'towner',
		sourceLabel: 'Towner, The Pastoral Epistles',
		page: '215',
		passageDisplay: '1 Timothy 2:12',
		body: 'women teach in the gathered church',
		createdAt: '2026-10-24T20:00:00Z'
	},
	{
		sourceKey: '',
		sourceLabel: null,
		page: null,
		passageDisplay: null,
		body: 'a margin note with no book',
		createdAt: '2026-10-24T21:00:00Z'
	},
	{
		sourceKey: 'towner',
		sourceLabel: 'Towner, The Pastoral Epistles',
		page: '10',
		passageDisplay: null,
		body: 'the introduction',
		createdAt: '2026-10-23T20:00:00Z'
	}
];

describe('formatStudyNotesCopy', () => {
	it('puts unattached notes first and pages a source in order', () => {
		expect(formatStudyNotesCopy(notes)).toBe(
			[
				'Unattached: a margin note with no book',
				'',
				'Towner, The Pastoral Epistles, 10: the introduction',
				'Towner, The Pastoral Epistles, 215 (1 Timothy 2:12): women teach in the gathered church'
			].join('\n')
		);
	});

	it('quote entries copy the quote, then the comment when there is one', () => {
		const quoted: NoteCopyInput[] = [
			{
				sourceKey: 'abd',
				sourceLabel: 'Edwards, Dress and Ornamentation',
				page: '236',
				passageDisplay: null,
				body: '',
				quote: 'tunics with purple bands was widespread',
				createdAt: '2026-12-31T16:00:00Z'
			},
			{
				sourceKey: 'abd',
				sourceLabel: 'Edwards, Dress and Ornamentation',
				page: '235',
				passageDisplay: null,
				body: 'check where each letter was written to',
				quote: 'Roman citizens were especially status conscious',
				createdAt: '2026-12-31T16:00:00Z'
			}
		];
		expect(formatStudyNotesCopy(quoted)).toBe(
			[
				'Edwards, Dress and Ornamentation, 235: “Roman citizens were especially status conscious” — check where each letter was written to',
				'Edwards, Dress and Ornamentation, 236: “tunics with purple bands was widespread”'
			].join('\n')
		);
	});
});
