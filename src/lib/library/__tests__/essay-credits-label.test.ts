import { describe, expect, it } from 'vitest';
import { essayCreditsLabel } from '#lib/library/essay-credits-label.ts';

describe('essayCreditsLabel', () => {
	it('returns null with no credits', () => {
		expect(essayCreditsLabel([], [])).toBeNull();
	});

	it('keeps an author-only line unchanged', () => {
		expect(essayCreditsLabel(['Francis Bacon'], [])).toBe('Francis Bacon');
	});

	it('adds trans. after the author', () => {
		expect(essayCreditsLabel(['Virgil'], ['John Dryden'])).toBe('Virgil · trans. John Dryden');
	});

	it('joins two translators with "and"', () => {
		expect(essayCreditsLabel(['Homer'], ['S. H. Butcher', 'Andrew Lang'])).toBe(
			'Homer · trans. S. H. Butcher and Andrew Lang'
		);
	});

	it('joins three translators with a serial comma', () => {
		expect(essayCreditsLabel([], ['A. One', 'B. Two', 'C. Three'])).toBe(
			'trans. A. One, B. Two, and C. Three'
		);
	});

	it('shows a translator-only line when no author is recorded', () => {
		expect(essayCreditsLabel([], ['Edward William Lane'])).toBe('trans. Edward William Lane');
	});
});
