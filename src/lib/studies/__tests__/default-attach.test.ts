import { describe, expect, it } from 'vitest';
import { dropAvoidedDefaultAttach, sourcesForDefaultAttach } from '../default-attach';
import { resolveSetMembers, type RuleCandidate } from '../resource-sets';

describe('sourcesForDefaultAttach', () => {
	it('omits sticky excludes', () => {
		const candidates: RuleCandidate[] = [
			{ bookId: 'calvin', essayId: null, title: 'Institutes', createdAt: null },
			{ bookId: 'turretin', essayId: null, title: 'Elenctic', createdAt: null }
		];
		const { included } = resolveSetMembers({
			candidates,
			overrides: [
				{ kind: 'exclude', bookId: 'turretin', essayId: null, title: 'Elenctic' }
			],
			lastReviewedAt: null
		});
		expect(sourcesForDefaultAttach(included)).toEqual([
			{ bookId: 'calvin', essayId: null }
		]);
	});

	it('omits reference-only members', () => {
		const candidates: RuleCandidate[] = [
			{ bookId: 'lexicon', essayId: null, title: 'BDAG', createdAt: null },
			{ bookId: 'concordance', essayId: null, title: "Englishman's", createdAt: null }
		];
		const { included } = resolveSetMembers({
			candidates,
			overrides: [
				{ kind: 'include', bookId: 'concordance', essayId: null, title: "Englishman's", bibliographical: false }
			],
			lastReviewedAt: null
		});
		expect(sourcesForDefaultAttach(included)).toEqual([{ bookId: 'lexicon', essayId: null }]);
	});
});

describe('dropAvoidedDefaultAttach', () => {
	it('drops books and essays whose guidance is avoid', () => {
		const sources = [
			{ bookId: 'isbe', essayId: null },
			{ bookId: null, essayId: 'isbe-art' },
			{ bookId: 'bavinck', essayId: null },
			{ bookId: null, essayId: 'ok-art' }
		];
		const guidance = new Map([
			['b:isbe', { guidance: 'avoid' }],
			['e:isbe-art', { guidance: 'avoid' }],
			['e:ok-art', { guidance: 'historic_only' }]
		]);
		expect(dropAvoidedDefaultAttach(sources, guidance)).toEqual([
			{ bookId: 'bavinck', essayId: null },
			{ bookId: null, essayId: 'ok-art' }
		]);
	});

	it('keeps everything when nothing is marked', () => {
		const sources = [{ bookId: 'a', essayId: null }];
		expect(dropAvoidedDefaultAttach(sources, new Map())).toEqual(sources);
	});
});
