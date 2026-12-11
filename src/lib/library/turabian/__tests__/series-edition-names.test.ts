import { describe, expect, it } from 'vitest';
import { formatBibliography, formatFootnote } from '../format';
import { normalizeEdition } from '../publication';
import type { BookCitationInput } from '../types';
import type { BookAuthorAssignment } from '#lib/types/library.ts';

/** Real-shaped rows from the PPP library (Dec 2026 series audit). */
function book(overrides: Partial<BookCitationInput>): BookCitationInput {
	return {
		id: '00000000-0000-0000-0000-000000000002',
		title: 'Title',
		subtitle: null,
		publisher: 'Publisher',
		publisher_location: 'Grand Rapids, MI',
		year: 1994,
		edition: null,
		total_volumes: null,
		original_year: null,
		reprint_publisher: null,
		reprint_location: null,
		reprint_year: null,
		series_name: null,
		series_abbreviation: null,
		volume_number: null,
		genre: 'Commentary',
		work_type: 'monograph',
		language: 'english',
		authors: [],
		...overrides
	};
}

function person(
	label: string,
	role: BookAuthorAssignment['role'],
	sort_order: number
): BookAuthorAssignment {
	return { person_id: `p${sort_order}`, person_label: label, role, sort_order };
}

describe('lettered and slash series numbers', () => {
	it('keeps the lettered NAC volume in the footnote (NAC 1A)', () => {
		const b = book({
			title: 'Genesis 1–11:26',
			authors: [person('Kenneth A. Mathews', 'author', 0)],
			series_name: 'New American Commentary',
			series_abbreviation: 'NAC',
			volume_number: '1A',
			publisher: 'B&H Academic',
			publisher_location: 'Nashville, TN',
			year: 1996
		});
		expect(formatFootnote(b, { page: '12' }).plain).toBe(
			'Kenneth A. Mathews, Genesis 1–11:26, NAC 1A (Nashville, TN: B&H Academic, 1996), 12.'
		);
		expect(formatBibliography(b).plain).toBe(
			'Mathews, Kenneth A. Genesis 1–11:26. New American Commentary 1A. Nashville, TN: B&H Academic, 1996.'
		);
	});

	it('keeps WBC 47B in the footnote', () => {
		const b = book({
			title: 'Hebrews 9–13',
			authors: [person('William L. Lane', 'author', 0)],
			series_name: 'Word Biblical Commentary',
			series_abbreviation: 'WBC',
			volume_number: '47B',
			publisher: 'Word Books',
			publisher_location: 'Dallas',
			year: 1991
		});
		expect(formatFootnote(b, { page: '330' }).plain).toBe(
			'William L. Lane, Hebrews 9–13, WBC 47B (Dallas: Word Books, 1991), 330.'
		);
	});

	it('prints WUNT slash numbers (2/335) in note and bibliography', () => {
		const b = book({
			title: "Pauline Communities as 'Scholastic Communities'",
			genre: 'Acts and Paul',
			authors: [person('Claire S. Smith', 'author', 0)],
			series_name: 'Wissenschaftliche Untersuchungen zum Neuen Testament',
			series_abbreviation: 'WUNT',
			volume_number: '2/335',
			publisher: 'Mohr Siebeck',
			publisher_location: 'Tübingen',
			year: 2012
		});
		expect(formatFootnote(b, { page: '5' }).plain).toContain('WUNT 2/335 (Tübingen');
		expect(formatBibliography(b).plain).toContain(
			'Wissenschaftliche Untersuchungen zum Neuen Testament 2/335. Tübingen'
		);
	});

	it('joins "WUNT 2" + "335" with a slash', () => {
		const b = book({
			title: 'Scholastic Communities',
			genre: 'Acts and Paul',
			authors: [person('Claire S. Smith', 'author', 0)],
			series_name: 'Wissenschaftliche Untersuchungen zum Neuen Testament 2',
			series_abbreviation: 'WUNT 2',
			volume_number: '335'
		});
		expect(formatFootnote(b, { page: '5' }).plain).toContain('WUNT 2/335 (');
	});
});

describe('edition labels (Turabian rev. ed. / 2nd ed.)', () => {
	it.each([
		['Revised', 'rev. ed.'],
		['rev.', 'rev. ed.'],
		['Rev. ed.', 'rev. ed.'],
		['Revised edition', 'rev. ed.'],
		['Second', '2nd ed.'],
		['2', '2nd ed.'],
		['2nd', '2nd ed.'],
		['2nd ed', '2nd ed.'],
		['2nd ed.', '2nd ed.'],
		['3rd', '3rd ed.'],
		['Third edition', '3rd ed.'],
		['Seventh', '7th ed.'],
		['12th Ed', '12th ed.'],
		['21', '21st ed.'],
		['First', ''],
		['1st', ''],
		['1st ed. — 10', ''],
		['[1st ed.] — 21', ''],
		['Unknown Binding', ''],
		['2nd English ed.', '2nd English ed.'],
		['Expanded', 'expanded ed.'],
		['Third Corrected Edition', '3rd Corrected ed.'],
		['Editio altera', 'Editio altera'],
		['Rev. ed edition — Paperback — 6', 'rev. ed.'],
		[null, '']
	])('normalizes %s → %s', (raw, expected) => {
		expect(normalizeEdition(raw)).toBe(expected);
	});

	const morris = book({
		title: 'The Gospel according to John',
		authors: [person('Leon Morris', 'author', 0)],
		edition: 'Revised',
		series_name: 'New International Commentary on the New Testament',
		series_abbreviation: 'NICNT',
		publisher: 'Eerdmans',
		year: 1995
	});

	it('places "rev. ed." before the series in the note', () => {
		expect(formatFootnote(morris, { page: '12' }).plain).toBe(
			'Leon Morris, The Gospel according to John, rev. ed., NICNT (Grand Rapids, MI: Eerdmans, 1995), 12.'
		);
	});

	it('prints "Rev. ed." as its own sentence before the series in the bibliography', () => {
		expect(formatBibliography(morris).plain).toBe(
			'Morris, Leon. The Gospel according to John. Rev. ed. New International Commentary on the New Testament. Grand Rapids, MI: Eerdmans, 1995.'
		);
	});

	it('prints "Second" as "2nd ed." and omits "First"', () => {
		const carson = book({
			title: 'Exegetical Fallacies',
			genre: 'Hermeneutics',
			authors: [person('D. A. Carson', 'author', 0)],
			edition: 'Second',
			publisher: 'Baker Books',
			year: 1996
		});
		expect(formatFootnote(carson, { page: '12' }).plain).toBe(
			'D. A. Carson, Exegetical Fallacies, 2nd ed. (Grand Rapids, MI: Baker Books, 1996), 12.'
		);
		expect(formatBibliography(carson).plain).toBe(
			'Carson, D. A. Exegetical Fallacies. 2nd ed. Grand Rapids, MI: Baker Books, 1996.'
		);
		const first = book({ ...carson, edition: 'First' });
		expect(formatFootnote(first, { page: '12' }).plain).not.toMatch(/ed\./);
		expect(formatBibliography(first).plain).not.toMatch(/First|ed\./);
	});
});

describe('Turabian name lists (three names, then et al.)', () => {
	const calvinJeremiah = book({
		title: 'Commentaries on the Book of the Prophet Jeremiah and the Lamentations',
		authors: [
			person('John Calvin', 'author', 0),
			person('John Owen', 'translator', 1),
			person('Thomas Myers', 'translator', 2)
		],
		series_name: "Calvin's Commentaries",
		volume_number: '9',
		publisher: 'Baker Books',
		year: 1993
	});

	it('lists two translators with "and"', () => {
		expect(formatFootnote(calvinJeremiah, { page: '7' }).plain).toContain(
			'trans. John Owen and Thomas Myers,'
		);
		expect(formatBibliography(calvinJeremiah).plain).toContain(
			'Translated by John Owen and Thomas Myers.'
		);
	});

	it('lists three translators with a serial comma', () => {
		const b = book({
			...calvinJeremiah,
			authors: [...calvinJeremiah.authors, person('William Pringle', 'translator', 3)]
		});
		expect(formatFootnote(b, { page: '7' }).plain).toContain(
			'trans. John Owen, Thomas Myers, and William Pringle,'
		);
		expect(formatBibliography(b).plain).toContain(
			'Translated by John Owen, Thomas Myers, and William Pringle.'
		);
	});

	it('uses et al. in notes for four or more, but lists all in the bibliography', () => {
		const b = book({
			...calvinJeremiah,
			authors: [
				...calvinJeremiah.authors,
				person('William Pringle', 'translator', 3),
				person('John King', 'translator', 4)
			]
		});
		expect(formatFootnote(b, { page: '7' }).plain).toContain('trans. John Owen et al.,');
		expect(formatBibliography(b).plain).toContain(
			'Translated by John Owen, Thomas Myers, William Pringle, and John King.'
		);
	});

	it('lists two and three editors in full', () => {
		const two = book({
			title: 'Dictionary of Paul and His Letters',
			genre: 'Biblical Reference',
			work_type: 'reference_work',
			authors: [person('Gerald F. Hawthorne', 'editor', 0), person('Ralph P. Martin', 'editor', 1)],
			publisher: 'InterVarsity Press',
			publisher_location: 'Downers Grove, IL',
			year: 1993
		});
		expect(formatFootnote(two, { page: '3' }).plain).toMatch(
			/^Gerald F\. Hawthorne and Ralph P\. Martin, eds\.,/
		);
		expect(formatBibliography(two).plain).toMatch(
			/^Hawthorne, Gerald F\., and Ralph P\. Martin, eds\./
		);
	});

	it('bibliography lists up to ten names, then first seven + et al.', () => {
		const eleven = book({
			title: 'Festschrift',
			genre: 'Theology',
			work_type: 'edited_volume',
			authors: Array.from({ length: 11 }, (_, i) => person(`Ed${i} Person${i}`, 'editor', i))
		});
		const bib = formatBibliography(eleven).plain;
		expect(bib).toMatch(/^Person0, Ed0, Ed1 Person1, .*Ed6 Person6, et al\., eds\. Festschrift\./);
		expect(bib).not.toContain('Person7');
		const ten = book({ ...eleven, authors: eleven.authors.slice(0, 10) });
		expect(formatBibliography(ten).plain).toContain('and Ed9 Person9, eds.');
		expect(formatFootnote(ten, { page: '1' }).plain).toMatch(/^Ed0 Person0 et al\., eds\.,/);
	});
});

describe('volume number does not repeat with the series number', () => {
	const esvec = book({
		title: 'John–Acts',
		work_type: 'edited_volume',
		authors: [
			person('Iain M. Duguid', 'editor', 0),
			person('James M. Hamilton Jr.', 'editor', 1),
			person('Jay Sklar', 'editor', 2)
		],
		series_name: 'ESV Expository Commentary',
		series_abbreviation: 'ESVEC',
		volume_number: '9',
		total_volumes: 12,
		publisher: 'Crossway',
		publisher_location: 'Wheaton, IL',
		year: 2019
	});

	it('set volume (total_volumes > 1): vol:page in note, Vol. N. once in bibliography', () => {
		expect(formatFootnote(esvec, { page: '12' }).plain).toBe(
			'Iain M. Duguid, James M. Hamilton Jr., and Jay Sklar, eds., John–Acts, ESVEC (Wheaton, IL: Crossway, 2019), 9:12.'
		);
		expect(formatBibliography(esvec).plain).toBe(
			'Duguid, Iain M., James M. Hamilton Jr., and Jay Sklar, eds. John–Acts. Vol. 9. ESV Expository Commentary. Wheaton, IL: Crossway, 2019.'
		);
	});

	it('series numbering (total_volumes cleared): series number once, page alone', () => {
		const b = book({ ...esvec, total_volumes: null });
		expect(formatFootnote(b, { page: '12' }).plain).toBe(
			'Iain M. Duguid, James M. Hamilton Jr., and Jay Sklar, eds., John–Acts, ESVEC 9 (Wheaton, IL: Crossway, 2019), 12.'
		);
		expect(formatBibliography(b).plain).toBe(
			'Duguid, Iain M., James M. Hamilton Jr., and Jay Sklar, eds. John–Acts. ESV Expository Commentary 9. Wheaton, IL: Crossway, 2019.'
		);
	});

	it('Turretin set in a same-named series does not print "III" twice', () => {
		const b = book({
			title: 'Institutes of Elenctic Theology',
			genre: 'Systematic Theology',
			authors: [person('Francis Turretin', 'author', 0)],
			series_name: 'Institutes of Elenctic Theology (Turretin)',
			series_abbreviation: 'IET',
			volume_number: 'III',
			total_volumes: 3,
			publisher: 'P&R',
			publisher_location: 'Phillipsburg, NJ',
			year: 1997
		});
		const bib = formatBibliography(b).plain;
		expect(bib.match(/III/g)?.length).toBe(1);
	});
});
