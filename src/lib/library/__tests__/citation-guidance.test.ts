import { describe, expect, it } from 'vitest';
import {
	CITATION_GUIDANCES,
	CITATION_GUIDANCE_LABELS,
	citationGuidanceLabel,
	citationGuidanceNote,
	collapsedCitationGuidance,
	effectiveCitationGuidance,
	isCitationAvoided,
	parseCitationGuidance
} from '../citation-guidance';

describe('citation guidance labels', () => {
	it('labels each value in plain words', () => {
		expect(CITATION_GUIDANCE_LABELS).toEqual({
			recommended: 'Recommended',
			historic_only: 'Historic use only',
			avoid: 'Dated: avoid for new papers'
		});
		for (const value of CITATION_GUIDANCES) {
			expect(citationGuidanceLabel(value)).toBe(CITATION_GUIDANCE_LABELS[value]);
		}
	});

	it('returns null for no guidance or an unknown value', () => {
		expect(citationGuidanceLabel(null)).toBeNull();
		expect(citationGuidanceLabel(undefined)).toBeNull();
		expect(citationGuidanceLabel('')).toBeNull();
		expect(citationGuidanceLabel('dated')).toBeNull();
		expect(citationGuidanceLabel(3)).toBeNull();
	});
});

describe('parseCitationGuidance', () => {
	it('accepts the three values, trimmed', () => {
		expect(parseCitationGuidance('recommended')).toBe('recommended');
		expect(parseCitationGuidance(' historic_only ')).toBe('historic_only');
		expect(parseCitationGuidance('avoid')).toBe('avoid');
	});

	it('rejects anything else', () => {
		expect(parseCitationGuidance('Avoid')).toBeNull();
		expect(parseCitationGuidance(null)).toBeNull();
		expect(parseCitationGuidance({})).toBeNull();
	});
});

describe('citationGuidanceNote', () => {
	it('trims and drops blank notes', () => {
		expect(citationGuidanceNote('  Superseded by later archaeology. ')).toBe(
			'Superseded by later archaeology.'
		);
		expect(citationGuidanceNote('   ')).toBeNull();
		expect(citationGuidanceNote(null)).toBeNull();
	});
});

describe('effectiveCitationGuidance', () => {
	it('uses the article value first, then the parent book', () => {
		expect(effectiveCitationGuidance('recommended', 'avoid')).toBe('recommended');
		expect(effectiveCitationGuidance(null, 'avoid')).toBe('avoid');
		expect(effectiveCitationGuidance(undefined, 'historic_only')).toBe('historic_only');
		expect(effectiveCitationGuidance(null, null)).toBeNull();
	});

	it('isCitationAvoided follows the same rule', () => {
		expect(isCitationAvoided('avoid')).toBe(true);
		expect(isCitationAvoided(null, 'avoid')).toBe(true);
		expect(isCitationAvoided('historic_only', 'avoid')).toBe(false);
		expect(isCitationAvoided(null, null)).toBe(false);
	});
});

describe('collapsedCitationGuidance', () => {
	it('is avoid only when every member is', () => {
		expect(collapsedCitationGuidance(['avoid', 'avoid'])).toBe('avoid');
		expect(collapsedCitationGuidance(['avoid', null])).toBe('historic_only');
		expect(collapsedCitationGuidance(['historic_only', 'recommended'])).toBe('historic_only');
		expect(collapsedCitationGuidance(['recommended', null])).toBe('recommended');
		expect(collapsedCitationGuidance([null, undefined])).toBeNull();
		expect(collapsedCitationGuidance([])).toBeNull();
	});
});
