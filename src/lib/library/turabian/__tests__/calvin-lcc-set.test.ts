import { describe, expect, it } from 'vitest';
import { formatBibliography, formatFootnote } from '../format';
import type { BookCitationInput } from '../types';

// Decision 362: Calvin's Institutes (McNeill/Battles) stays in its 2-vol set-series (citation off)
// for volume:page notes and the scripture index, and prints its outer series as "LCC 20–21".
const calvinVol1: BookCitationInput = {
	id: 'd361cec2-6689-41c2-a27a-e940f5adf65b',
	title: 'Institutes of the Christian Religion',
	subtitle: null,
	publisher: 'Westminster',
	publisher_location: 'Philadelphia',
	year: 1960,
	edition: null,
	total_volumes: 2,
	original_year: null,
	reprint_publisher: null,
	reprint_location: null,
	reprint_year: null,
	series_name: 'Institutes of the Christian Religion (McNeill/Battles)',
	series_abbreviation: 'INST',
	series_include_in_citation: false,
	parent_series_name: 'Library of Christian Classics',
	parent_series_abbreviation: 'LCC',
	parent_series_numbers: '20–21',
	volume_number: '1',
	genre: 'Systematic Theology',
	work_type: 'monograph',
	language: 'english',
	authors: [
		{ person_id: 'c', person_label: 'John Calvin', role: 'author', sort_order: 1 },
		{ person_id: 'm', person_label: 'John T. McNeill', role: 'editor', sort_order: 2 },
		{ person_id: 'b', person_label: 'Ford Lewis Battles', role: 'translator', sort_order: 3 }
	]
} as BookCitationInput;

describe('Calvin McNeill/Battles in LCC 20–21', () => {
	it('note prints LCC 20–21 and keeps volume:page', () => {
		expect(formatFootnote(calvinVol1, { page: '35' } as never).plain).toBe(
			'John Calvin, Institutes of the Christian Religion, ed. John T. McNeill, trans. Ford Lewis Battles, LCC 20–21 (Philadelphia: Westminster, 1960), 1:35.'
		);
	});
	it('full-set bibliography spells out the series', () => {
		expect(formatBibliography(calvinVol1, { citeSet: true }).plain).toBe(
			'Calvin, John. Institutes of the Christian Religion. Edited by John T. McNeill. Translated by Ford Lewis Battles. 2 vols. Library of Christian Classics 20–21. Philadelphia: Westminster, 1960.'
		);
	});
	it('hyphen in the stored range becomes an en dash', () => {
		const b = { ...calvinVol1, parent_series_numbers: '20-21' };
		expect(formatFootnote(b, { page: '35' } as never).plain).toContain(', LCC 20–21 (');
	});
	it('set-series with citation off and no parent still prints no series', () => {
		const b = { ...calvinVol1, parent_series_name: null, parent_series_abbreviation: null, parent_series_numbers: null };
		expect(formatFootnote(b, { page: '35' } as never).plain).toBe(
			'John Calvin, Institutes of the Christian Religion, ed. John T. McNeill, trans. Ford Lewis Battles (Philadelphia: Westminster, 1960), 1:35.'
		);
	});
});
