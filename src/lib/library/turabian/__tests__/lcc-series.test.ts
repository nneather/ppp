import { describe, expect, it } from 'vitest';
import { formatBibliography, formatFootnote } from '../format';
import type { BookCitationInput } from '../types';

// Decision 359: Library of Christian Classics volumes cite as "LCC 3" in notes and the full series name in the bibliography.
// total_volumes must stay null on series volumes, or the series number is suppressed as a multi-volume set.
const lcc3: BookCitationInput = {
	id: '2a24eb12-c917-4ed4-aedc-e4d5cdb4a64c',
	title: 'Christology of the Later Fathers',
	subtitle: null,
	publisher: 'Westminster John Knox',
	publisher_location: 'Louisville, KY',
	year: 2006,
	edition: null,
	total_volumes: null,
	original_year: 1954,
	reprint_publisher: null,
	reprint_location: null,
	reprint_year: null,
	series_name: 'Library of Christian Classics',
	series_abbreviation: 'LCC',
	series_include_in_citation: true,
	volume_number: '3',
	genre: 'Church Fathers',
	work_type: 'edited_volume',
	language: 'english',
	authors: [
		{ person_id: 'a', person_label: 'Edward R. Hardy', role: 'editor', sort_order: 0 },
		{ person_id: 'b', person_label: 'Cyril C. Richardson', role: 'editor', sort_order: 1 }
	]
} as BookCitationInput;

describe('Library of Christian Classics series', () => {
	it('note uses the LCC abbreviation and volume number', () => {
		expect(formatFootnote(lcc3, { page: '55' } as never).plain).toBe(
			'Edward R. Hardy and Cyril C. Richardson, eds., Christology of the Later Fathers, LCC 3 (Louisville, KY: Westminster John Knox, 2006), 55.'
		);
	});
	it('bibliography spells out the series', () => {
		expect(formatBibliography(lcc3).plain).toBe(
			'Hardy, Edward R., and Cyril C. Richardson, eds. Christology of the Later Fathers. Library of Christian Classics 3. Louisville, KY: Westminster John Knox, 2006.'
		);
	});
});
