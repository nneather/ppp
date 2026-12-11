import { describe, expect, it } from 'vitest';
import { formatEssayBibliography, formatEssayFootnote } from '../article';
import { formatBibliography, formatFootnote } from '../format';
import { resolveCitationSourceType } from '../dispatch';
import type { BookCitationInput } from '../types';
import { WAVE2_FIXTURES } from './fixtures';

function book(overrides: Partial<BookCitationInput>): BookCitationInput {
	return {
		id: '00000000-0000-0000-0000-000000000001',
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
		genre: 'Theology',
		work_type: 'monograph',
		language: 'english',
		authors: [
			{
				person_id: 'p1',
				person_label: 'V. Philips Long',
				role: 'author',
				sort_order: 0
			}
		],
		...overrides
	};
}

describe('resolveCitationSourceType', () => {
	it('dispatches bible genre', () => {
		expect(resolveCitationSourceType(book({ genre: 'Bibles' }))).toBe('bible');
	});

	it('dispatches work_type reference_work', () => {
		expect(
			resolveCitationSourceType(
				book({
					work_type: 'reference_work',
					genre: 'Biblical Reference',
					authors: [
						{
							person_id: 'e1',
							person_label: 'D. A. Carson',
							role: 'editor',
							sort_order: 0
						}
					]
				})
			)
		).toBe('reference-work-edited');
	});

	it('dispatches work_type edited_volume', () => {
		expect(
			resolveCitationSourceType(
				book({
					work_type: 'edited_volume',
					authors: [
						{
							person_id: 'e1',
							person_label: 'William S. Barker',
							role: 'editor',
							sort_order: 0
						}
					]
				})
			)
		).toBe('edited-volume');
	});

	it('dispatches commentary in series', () => {
		expect(
			resolveCitationSourceType(
				book({
					genre: 'Commentary',
					series_name: 'Word Biblical Commentary',
					series_abbreviation: 'WBC'
				})
			)
		).toBe('commentary-in-series');
	});

	it('dispatches edited volume when only editors', () => {
		expect(
			resolveCitationSourceType(
				book({
					authors: [
						{
							person_id: 'e1',
							person_label: 'William S. Barker',
							role: 'editor',
							sort_order: 0
						}
					]
				})
			)
		).toBe('edited-volume');
	});

	it('dispatches translator book', () => {
		expect(
			resolveCitationSourceType(
				book({
					authors: [
						{
							person_id: 'a1',
							person_label: 'Gerhard Maier',
							role: 'author',
							sort_order: 0
						},
						{
							person_id: 't1',
							person_label: 'Robert W. Yarbrough',
							role: 'translator',
							sort_order: 1
						}
					]
				})
			)
		).toBe('book-with-translator');
	});

	it('dispatches book with editor', () => {
		expect(
			resolveCitationSourceType(
				book({
					authors: [
						{
							person_id: 'a1',
							person_label: 'C. S. Lewis',
							role: 'author',
							sort_order: 0
						},
						{
							person_id: 'e1',
							person_label: 'Walter Hooper',
							role: 'editor',
							sort_order: 1
						}
					]
				})
			)
		).toBe('book-with-editor');
	});

	it('does not treat Loeb series number as multi-volume', () => {
		expect(
			resolveCitationSourceType(
				book({
					genre: 'Church Fathers',
					title: 'The Teacher. Teaching Christianity',
					series_name: 'Loeb Classical Library',
					series_abbreviation: 'LCL',
					volume_number: '560',
					authors: [
						{
							person_id: 'a1',
							person_label: 'Saint Augustine',
							role: 'author',
							sort_order: 0
						}
					]
				})
			)
		).toBe('single-author-book');
	});

	it('Loeb footnote/bib use page only — not 560:[page] or Vol. 560', () => {
		const b = book({
			genre: 'Church Fathers',
			title: 'The Teacher. Teaching Christianity',
			series_name: 'Loeb Classical Library',
			series_abbreviation: 'LCL',
			series_include_in_citation: false,
			volume_number: '560',
			authors: [
				{ person_id: 'a1', person_label: 'Saint Augustine', role: 'author', sort_order: 0 }
			],
			publisher: 'Harvard University Press',
			publisher_location: 'Cambridge, MA',
			year: 2025
		});
		const fn = formatFootnote(b, { page: '12' }).plain;
		expect(fn).toContain(', 12.');
		expect(fn).not.toContain('560:');
		expect(formatBibliography(b).plain).not.toContain('Vol. 560');
	});
});

describe('formatFootnote', () => {
	it('formats single-author book (Covenant §17.1.1)', () => {
		const b = book({
			title: 'The Art of Biblical History',
			authors: [
				{
					person_id: 'p1',
					person_label: 'V. Philips Long',
					role: 'author',
					sort_order: 0
				}
			],
			publisher: 'Zondervan',
			year: 1994
		});
		expect(formatFootnote(b, { page: '123' }).plain).toBe(
			'V. Philips Long, The Art of Biblical History (Grand Rapids, MI: Zondervan, 1994), 123.'
		);
	});

	it('formats two-author book', () => {
		const b = book({
			title:
				'Churches, Cutures & Leadership: A Practical Theology of Congregations and Ethnicities',
			authors: [
				{
					person_id: 'a1',
					person_label: 'Mark Lau Branson',
					role: 'author',
					sort_order: 0
				},
				{
					person_id: 'a2',
					person_label: 'Juan F. Martínez',
					role: 'author',
					sort_order: 1
				}
			],
			publisher: 'IVP Academic',
			publisher_location: 'Downers Grove, IL',
			year: 2011
		});
		expect(formatFootnote(b, { page: '160' }).plain).toBe(
			'Mark Lau Branson and Juan F. Martínez, Churches, Cutures & Leadership: A Practical Theology of Congregations and Ethnicities (Downers Grove, IL: IVP Academic, 2011), 160.'
		);
	});

	it('formats four-author book with et al. in note', () => {
		const b = book({
			title: 'Dancing in the Dark',
			authors: [
				{ person_id: '1', person_label: 'Quentin J. Schultze', role: 'author', sort_order: 0 },
				{ person_id: '2', person_label: 'Roy M. Anker', role: 'author', sort_order: 1 },
				{ person_id: '3', person_label: 'James D. Bratt', role: 'author', sort_order: 2 },
				{ person_id: '4', person_label: 'William D. Romanowski', role: 'author', sort_order: 3 }
			],
			publisher: 'William B. Eerdmans',
			publisher_location: 'Grand Rapids, MI',
			year: 1991
		});
		expect(formatFootnote(b, { page: '189' }).plain).toBe(
			'Quentin J. Schultze et al., Dancing in the Dark (Grand Rapids, MI: William B. Eerdmans, 1991), 189.'
		);
	});

	it('formats book with editor as author', () => {
		const b = book({
			title: 'Sermons that Shaped America',
			work_type: 'edited_volume',
			authors: [
				{
					person_id: 'e1',
					person_label: 'William S. Barker',
					role: 'editor',
					sort_order: 0
				},
				{
					person_id: 'e2',
					person_label: 'Samuel T. Long',
					role: 'editor',
					sort_order: 1
				}
			],
			publisher: 'P&R Publishing',
			publisher_location: 'Phillipsburg, NJ',
			year: 2004
		});
		expect(formatFootnote(b, { page: '79' }).plain).toBe(
			'William S. Barker and Samuel T. Long, eds., Sermons that Shaped America (Phillipsburg, NJ: P&R Publishing, 2004), 79.'
		);
	});

	it('formats book with author and translator', () => {
		const b = book({
			title: 'Biblical Hermeneutics',
			authors: [
				{
					person_id: 'a1',
					person_label: 'Gerhard Maier',
					role: 'author',
					sort_order: 0
				},
				{
					person_id: 't1',
					person_label: 'Robert W. Yarbrough',
					role: 'translator',
					sort_order: 1
				}
			],
			publisher: 'Crossway Books',
			publisher_location: 'Wheaton, IL',
			year: 1994
		});
		expect(formatFootnote(b, { page: '17' }).plain).toBe(
			'Gerhard Maier, Biblical Hermeneutics, trans. Robert W. Yarbrough (Wheaton, IL: Crossway Books, 1994), 17.'
		);
	});

	it('formats Junius True Theology (not-owned add, decision 356)', () => {
		const b = book({
			title: 'A Treatise on True Theology',
			subtitle: 'With the Life of Franciscus Junius',
			genre: 'Systematic Theology',
			original_year: 1594,
			authors: [
				{ person_id: 'a1', person_label: 'Franciscus Junius', role: 'author', sort_order: 0 },
				{ person_id: 't1', person_label: 'David C. Noe', role: 'translator', sort_order: 1 }
			],
			publisher: 'Reformation Heritage Books',
			publisher_location: 'Grand Rapids, MI',
			year: 2014
		});
		expect(formatFootnote(b, { page: '164–65' }).plain).toBe(
			'Franciscus Junius, A Treatise on True Theology: With the Life of Franciscus Junius, trans. David C. Noe (Grand Rapids, MI: Reformation Heritage Books, 2014), 164–65.'
		);
		expect(formatBibliography(b).plain).toBe(
			'Junius, Franciscus. A Treatise on True Theology: With the Life of Franciscus Junius. Translated by David C. Noe. Grand Rapids, MI: Reformation Heritage Books, 2014.'
		);
	});

	it('formats book with author and editor (Lewis)', () => {
		const b = book({
			title: 'Christian Reflections',
			authors: [
				{
					person_id: 'a1',
					person_label: 'C. S. Lewis',
					role: 'author',
					sort_order: 0
				},
				{
					person_id: 'e1',
					person_label: 'Walter Hooper',
					role: 'editor',
					sort_order: 1
				}
			],
			publisher: 'William B. Eerdmans',
			publisher_location: 'Grand Rapids, MI',
			year: 1967
		});
		expect(formatFootnote(b, { page: '83' }).plain).toBe(
			'C. S. Lewis, Christian Reflections, ed. Walter Hooper (Grand Rapids, MI: William B. Eerdmans, 1967), 83.'
		);
	});

	it('formats revised edition in note', () => {
		const b = book({
			title: 'Christ-Centered Preaching: Redeeming the Expository Sermon',
			authors: [{ person_id: 'a1', person_label: 'Bryan Chapell', role: 'author', sort_order: 0 }],
			edition: '2nd ed.',
			publisher: 'Baker Academic',
			publisher_location: 'Grand Rapids, MI',
			year: 2005
		});
		expect(formatFootnote(b, { page: '22' }).plain).toBe(
			'Bryan Chapell, Christ-Centered Preaching: Redeeming the Expository Sermon, 2nd ed. (Grand Rapids, MI: Baker Academic, 2005), 22.'
		);
	});

	it('formats reprint', () => {
		const b = book({
			title: 'Sermons for Christian Families',
			authors: [
				{
					person_id: 'p1',
					person_label: 'Edward Payson',
					role: 'author',
					sort_order: 0
				}
			],
			original_year: 1832,
			reprint_location: 'Birmingham, AL',
			reprint_publisher: 'Solid Ground Christian Books',
			reprint_year: 2009,
			year: 2009
		});
		expect(formatFootnote(b, { page: '55' }).plain).toBe(
			'Edward Payson, Sermons for Christian Families (1832; repr., Birmingham, AL: Solid Ground Christian Books, 2009), 55.'
		);
	});

	it('formats multi-volume with vol:page', () => {
		const b = book({
			title: 'Systematic Theology',
			authors: [{ person_id: 'a1', person_label: 'Charles Hodge', role: 'author', sort_order: 0 }],
			volume_number: '2',
			publisher: 'Eerdmans',
			publisher_location: 'Grand Rapids, MI',
			year: 1946
		});
		expect(formatFootnote(b, { page: '257' }).plain).toBe(
			'Charles Hodge, Systematic Theology (Grand Rapids, MI: Eerdmans, 1946), 2:257.'
		);
	});

	it('formats book in series', () => {
		const b = book({
			title: '1, 2, 3 John',
			authors: [
				{ person_id: 'a1', person_label: 'Stephen S. Smalley', role: 'author', sort_order: 0 }
			],
			series_name: 'Word Biblical Commentary',
			series_abbreviation: 'WBC',
			publisher: 'Word Books',
			publisher_location: 'Waco, TX',
			year: 1984
		});
		expect(formatFootnote(b, { page: '82' }).plain).toBe(
			'Stephen S. Smalley, 1, 2, 3 John, WBC (Waco, TX: Word Books, 1984), 82.'
		);
	});

	it('omits series segment when series_include_in_citation is false (SSBT-like)', () => {
		const b = book({
			title: "Return from Exile and the Renewal of God's People",
			authors: [
				{ person_id: 'a1', person_label: 'Nicholas G. Piotrowski', role: 'author', sort_order: 0 }
			],
			series_name: 'Short Studies in Biblical Theology',
			series_abbreviation: 'SSBT',
			series_include_in_citation: false,
			genre: 'Biblical Theology',
			publisher: 'Crossway',
			publisher_location: 'Wheaton, IL',
			year: 2025
		});
		const fn = formatFootnote(b, { page: '42' }).plain;
		expect(fn).not.toContain('SSBT');
		expect(fn).not.toContain('Short Studies');
		expect(fn).toBe(
			"Nicholas G. Piotrowski, Return from Exile and the Renewal of God's People (Wheaton, IL: Crossway, 2025), 42."
		);
		const bib = formatBibliography(b).plain;
		expect(bib).not.toContain('SSBT');
		expect(bib).not.toContain('Short Studies');
	});

	it('omits series segment even when volume_number is set on an opted-out series', () => {
		const b = book({
			title: 'All Things New',
			authors: [{ person_id: 'a1', person_label: 'Brian J. Tabb', role: 'author', sort_order: 0 }],
			series_name: 'New Studies in Biblical Theology',
			series_abbreviation: 'NSBT',
			series_include_in_citation: false,
			volume_number: '45',
			genre: 'Biblical Theology',
			publisher: 'IVP Academic',
			publisher_location: 'Downers Grove, IL',
			year: 2019
		});
		const fn = formatFootnote(b, { page: '12' }).plain;
		expect(fn).not.toContain('NSBT');
		expect(fn).not.toContain('New Studies');
	});

	it('still cites WBC when series_include_in_citation is true (default)', () => {
		const b = book({
			genre: 'Commentary',
			title: '1, 2, 3 John',
			authors: [
				{ person_id: 'a1', person_label: 'Stephen S. Smalley', role: 'author', sort_order: 0 }
			],
			series_name: 'Word Biblical Commentary',
			series_abbreviation: 'WBC',
			series_include_in_citation: true,
			publisher: 'Word Books',
			publisher_location: 'Waco, TX',
			year: 1984
		});
		expect(formatFootnote(b, { page: '82' }).plain).toContain('WBC');
		expect(formatBibliography(b).plain).toContain('Word Biblical Commentary');
	});

	it('formats bible footnote only', () => {
		const fn = formatFootnote(book({ genre: 'Bibles' }), {
			page: 'Gen 1:1',
			bibleVersion: 'English Standard Version'
		});
		expect(fn.plain).toBe('Gen 1:1 (English Standard Version).');
		expect(formatBibliography(book({ genre: 'Bibles' })).plain).toBe('');
	});

	it('formats ibid short footnote', () => {
		const b = book({
			title: 'The Art of Biblical History',
			authors: [{ person_id: 'p1', person_label: 'V. Philips Long', role: 'author', sort_order: 0 }]
		});
		expect(formatFootnote(b, { shortForm: 'ibid', page: '42' }).plain).toBe('Ibid., 42.');
	});

	it('formats author-title short footnote', () => {
		const b = book({
			title: 'The Art of Biblical History',
			authors: [{ person_id: 'p1', person_label: 'V. Philips Long', role: 'author', sort_order: 0 }]
		});
		expect(formatFootnote(b, { shortForm: 'short', page: '42' }).plain).toBe(
			'Long, Art of Biblical History, 42.'
		);
	});

	it('formats author+editor+translator footnote', () => {
		const b = book({
			title: 'Biblical Hermeneutics',
			authors: [
				{ person_id: 'a1', person_label: 'Gerhard Maier', role: 'author', sort_order: 0 },
				{ person_id: 'e1', person_label: 'J. P. Lange', role: 'editor', sort_order: 1 },
				{ person_id: 't1', person_label: 'Robert W. Yarbrough', role: 'translator', sort_order: 2 }
			],
			publisher: 'Crossway Books',
			year: 1994
		});
		const fn = formatFootnote(b, { page: '12' });
		expect(fn.plain).toContain('Gerhard Maier');
		expect(fn.plain).toContain('trans. Robert W. Yarbrough');
		expect(fn.html).toContain('<i>');
	});

	it('unsigned lexicon volume footnote uses s.v. placeholders, not author long form', () => {
		const b = book({
			work_type: 'reference_work',
			genre: 'Greek Language Tools',
			title: 'A Greek-English Lexicon of the New Testament and Other Early Christian Literature',
			series_abbreviation: 'BDAG',
			authors: [
				{ person_id: 'a1', person_label: 'Walter Bauer', role: 'author', sort_order: 0 },
				{ person_id: 'e1', person_label: 'Frederick William Danker', role: 'editor', sort_order: 1 }
			],
			publisher: 'University of Chicago Press',
			publisher_location: 'Chicago',
			year: 2000
		});
		expect(formatFootnote(b, { page: '12' }).plain).toBe('BDAG, s.v. "[lemma]," 12.');
		expect(formatBibliography(b).plain).toBe('');
	});

	it('translator bibliography does not double-period after et al.', () => {
		const b = book({
			title: 'The Johannine Epistles',
			genre: 'Commentary',
			series_name: 'Hermeneia',
			series_abbreviation: 'Hermeneia',
			authors: [
				{ person_id: 'a1', person_label: 'Rudolf Bultmann', role: 'author', sort_order: 0 },
				{ person_id: 't1', person_label: "R. Philip O'Hara", role: 'translator', sort_order: 1 },
				{ person_id: 't2', person_label: 'Lane C. McGaughy', role: 'translator', sort_order: 2 },
				{ person_id: 'e1', person_label: 'Robert W. Funk', role: 'editor', sort_order: 3 }
			],
			publisher: 'Fortress Press',
			year: 1973
		});
		// Turabian lists up to three translators; "et al." is for four or more.
		expect(formatBibliography(b).plain).toContain(
			"Translated by R. Philip O'Hara and Lane C. McGaughy. Hermeneia."
		);
		const four = book({
			...b,
			authors: [
				...b.authors,
				{ person_id: 't3', person_label: 'Third Translator', role: 'translator', sort_order: 4 },
				{ person_id: 't4', person_label: 'Fourth Translator', role: 'translator', sort_order: 5 }
			]
		});
		expect(formatFootnote(four, { page: '1' }).plain).toContain("trans. R. Philip O'Hara et al.,");
		expect(formatBibliography(four).plain).not.toContain('et al..');
	});
});

describe('formatBibliography', () => {
	it('formats single-author bibliography entry', () => {
		const b = book({
			title: 'The Art of Biblical History',
			authors: [
				{
					person_id: 'p1',
					person_label: 'V. Philips Long',
					role: 'author',
					sort_order: 0
				}
			],
			publisher: 'Zondervan',
			year: 1994
		});
		expect(formatBibliography(b).plain).toBe(
			'Long, V. Philips. The Art of Biblical History. Grand Rapids, MI: Zondervan, 1994.'
		);
	});

	it('formats three-author bibliography with and before last name', () => {
		const b = book({
			title: 'Introduction to Biblical Interpretation',
			authors: [
				{ person_id: '1', person_label: 'William W. Klein', role: 'author', sort_order: 0 },
				{
					person_id: '2',
					person_label: 'Robert L. Hubbard Jr.',
					last_name: 'Hubbard',
					first_name: 'Robert L.',
					suffix: 'Jr.',
					role: 'author',
					sort_order: 1
				},
				{ person_id: '3', person_label: 'Craig L. Blomberg', role: 'author', sort_order: 2 }
			],
			publisher: 'Word Books',
			publisher_location: 'Dallas',
			year: 1993
		});
		expect(formatBibliography(b).plain).toBe(
			'Klein, William W., Robert L. Hubbard Jr., and Craig L. Blomberg. Introduction to Biblical Interpretation. Dallas: Word Books, 1993.'
		);
	});

	it('includes translator in bibliography', () => {
		const b = book({
			title: 'Biblical Hermeneutics',
			authors: [
				{
					person_id: 'a1',
					person_label: 'Gerhard Maier',
					role: 'author',
					sort_order: 0
				},
				{
					person_id: 't1',
					person_label: 'Robert W. Yarbrough',
					role: 'translator',
					sort_order: 1
				}
			],
			publisher: 'Crossway Books',
			publisher_location: 'Wheaton, IL',
			year: 1994
		});
		expect(formatBibliography(b).plain).toBe(
			'Maier, Gerhard. Biblical Hermeneutics. Translated by Robert W. Yarbrough. Wheaton, IL: Crossway Books, 1994.'
		);
	});

	it('formats author with editor in bibliography', () => {
		const b = book({
			title: 'Christian Reflections',
			authors: [
				{
					person_id: 'a1',
					person_label: 'C. S. Lewis',
					role: 'author',
					sort_order: 0
				},
				{
					person_id: 'e1',
					person_label: 'Walter Hooper',
					role: 'editor',
					sort_order: 1
				}
			],
			publisher: 'William B. Eerdmans',
			publisher_location: 'Grand Rapids, MI',
			year: 1967
		});
		expect(formatBibliography(b).plain).toBe(
			'Lewis, C. S. Christian Reflections. Edited by Walter Hooper. Grand Rapids, MI: William B. Eerdmans, 1967.'
		);
	});

	it('capitalizes edition in bibliography', () => {
		const b = book({
			title: 'Christ-Centered Preaching: Redeeming the Expository Sermon',
			authors: [{ person_id: 'a1', person_label: 'Bryan Chapell', role: 'author', sort_order: 0 }],
			edition: '2nd ed.',
			publisher: 'Baker Academic',
			publisher_location: 'Grand Rapids, MI',
			year: 2005
		});
		expect(formatBibliography(b).plain).toBe(
			'Chapell, Bryan. Christ-Centered Preaching: Redeeming the Expository Sermon. 2nd ed. Grand Rapids, MI: Baker Academic, 2005.'
		);
	});

	it('formats commentary in series bibliography with edition and volumes', () => {
		const b = book({
			genre: 'Commentary',
			title:
				'Theological and Homiletical Commentary on the Acts of the Apostles: Specially Designed and Adapted for the Use of Ministers and Students',
			authors: [
				{ person_id: 'a1', person_label: 'G. V. Lechler', role: 'author', sort_order: 0 },
				{ person_id: 'a2', person_label: 'K. Gerok', role: 'author', sort_order: 1 },
				{ person_id: 'e1', person_label: 'J. P. Lange', role: 'editor', sort_order: 2 },
				{ person_id: 't1', person_label: 'Paton J. Gloag', role: 'translator', sort_order: 3 }
			],
			edition: '2nd ed.',
			total_volumes: 2,
			series_name: "Clark's Foreign Theological Library",
			publisher: 'T. & T. Clark',
			publisher_location: 'Edinburgh',
			year: 1869
		});
		const bib = formatBibliography(b).plain;
		expect(bib).toContain('Lechler, G. V., and K. Gerok.');
		expect(bib).toContain('Edited by J. P. Lange.');
		expect(bib).toContain('Translated by Paton J. Gloag.');
		expect(bib).toContain('2nd ed.');
		expect(bib).toContain('2 vols.');
		expect(bib).toContain("Clark's Foreign Theological Library.");
		expect(bib).toContain('Edinburgh: T. & T. Clark, 1869.');
	});

	it('omits Vol. N but appends bare series number for commentary-in-series (Achtemeier / Interpretation)', () => {
		const b = book({
			genre: 'Commentary',
			title: 'Nahum–Malachi',
			authors: [
				{
					person_id: 'a1',
					person_label: 'Elizabeth Rice Achtemeier',
					role: 'author',
					sort_order: 0
				}
			],
			series_name: 'Interpretation: A Bible Commentary for Teaching and Preaching',
			volume_number: '27',
			publisher: 'John Knox Press',
			publisher_location: 'Atlanta',
			year: 1986
		});
		const bib = formatBibliography(b).plain;
		expect(bib).toBe(
			'Achtemeier, Elizabeth Rice. Nahum–Malachi. Interpretation: A Bible Commentary for Teaching and Preaching 27. Atlanta: John Knox Press, 1986.'
		);
		expect(bib).not.toMatch(/Vol\.\s*27/);
		expect(formatFootnote(b, { page: '42' }).plain).toBe(
			'Elizabeth Rice Achtemeier, Nahum–Malachi, Interpretation: A Bible Commentary for Teaching and Preaching 27 (Atlanta: John Knox Press, 1986), 42.'
		);
		expect(formatFootnote(b, { page: '42' }).plain).not.toContain('27:42');
	});

	it('appends bare series number for ESV Expository Commentary–style (no Vol. N.)', () => {
		const b = book({
			genre: 'Commentary',
			title: '1 Samuel–2 Chronicles',
			authors: [
				{ person_id: '1', person_label: 'Iain M. Duguid', role: 'editor', sort_order: 0 },
				{ person_id: '2', person_label: 'James M. Hamilton Jr.', role: 'editor', sort_order: 1 },
				{ person_id: '3', person_label: 'Jay Sklar', role: 'editor', sort_order: 2 }
			],
			series_name: 'ESV Expository Commentary',
			volume_number: '3',
			publisher: 'Crossway',
			publisher_location: 'Wheaton, IL',
			year: 2019
		});
		const bib = formatBibliography(b).plain;
		expect(bib).toContain('ESV Expository Commentary 3.');
		expect(bib).not.toMatch(/Vol\.\s*3/);
		expect(bib).toContain('Wheaton, IL: Crossway, 2019.');
	});

	it('keeps vol:page for multi-vol commentary-in-series (Zimmerli-style)', () => {
		const b = book({
			genre: 'Commentary',
			title: 'Ezekiel: A Commentary on the Book of the Prophet Ezekiel',
			authors: [
				{ person_id: 'a1', person_label: 'Walther Zimmerli', role: 'author', sort_order: 0 },
				{ person_id: 't1', person_label: 'Ronald E. Clements', role: 'translator', sort_order: 1 }
			],
			volume_number: '1',
			total_volumes: 2,
			series_name: 'Hermeneia',
			publisher: 'Fortress Press',
			publisher_location: 'Philadelphia',
			year: 1979
		});
		expect(formatBibliography(b).plain).toContain('2 vols.');
		expect(formatBibliography(b).plain).not.toMatch(/Vol\.\s*1/);
		expect(formatBibliography(b).plain).not.toMatch(/Hermeneia 1/);
		expect(formatFootnote(b, { page: '142' }).plain).toContain('1:142');
		expect(formatFootnote(b, { page: '142' }).plain).not.toMatch(/Hermeneia 1/);
	});

	it('keeps Vol. N for standalone multi-volume commentary (Keener-style)', () => {
		const b = book({
			genre: 'Commentary',
			title: 'Acts: An Exegetical Commentary',
			authors: [
				{ person_id: 'a1', person_label: 'Craig S. Keener', role: 'author', sort_order: 0 }
			],
			volume_number: '3',
			publisher: 'Baker Academic',
			publisher_location: 'Grand Rapids, MI',
			year: 2014
		});
		expect(formatBibliography(b).plain).toBe(
			'Keener, Craig S. Acts: An Exegetical Commentary. Vol. 3. Grand Rapids, MI: Baker Academic, 2014.'
		);
		expect(formatFootnote(b, { page: '1692' }).plain).toContain('3:1692');
	});

	it('formats four-author bibliography with all names', () => {
		const b = book({
			title: 'Communicating for Life',
			authors: [
				{ person_id: '1', person_label: 'Quentin J. Schultze', role: 'author', sort_order: 0 },
				{ person_id: '2', person_label: 'Roy M. Anker', role: 'author', sort_order: 1 },
				{ person_id: '3', person_label: 'James D. Bratt', role: 'author', sort_order: 2 },
				{ person_id: '4', person_label: 'William D. Romanowski', role: 'author', sort_order: 3 }
			],
			publisher: 'Baker Academic',
			year: 2000
		});
		const bib = formatBibliography(b).plain;
		expect(bib).toContain('Schultze, Quentin J.');
		expect(bib).toContain('Romanowski');
	});

	it('formats multi-volume standalone bibliography', () => {
		const b = book({
			title: 'Church Dogmatics',
			authors: [{ person_id: 'a1', person_label: 'Karl Barth', role: 'author', sort_order: 0 }],
			total_volumes: 14,
			publisher: 'T. & T. Clark',
			year: 1936
		});
		expect(formatBibliography(b).plain).toContain('14 vols.');
	});

	it('formats multi-volume set bibliography when citeSet (§17.1.4)', () => {
		const b = book({
			title: 'Systematic Theology',
			subtitle: 'Anthropology',
			authors: [{ person_id: 'a1', person_label: 'Charles Hodge', role: 'author', sort_order: 0 }],
			volume_number: '2',
			total_volumes: 3,
			publisher: 'Eerdmans',
			publisher_location: 'Grand Rapids, MI',
			year: 1946
		});
		expect(formatBibliography(b).plain).toBe(
			'Hodge, Charles. Systematic Theology: Anthropology. Vol. 2. Grand Rapids, MI: Eerdmans, 1946.'
		);
		expect(formatBibliography(b, { citeSet: true }).plain).toBe(
			'Hodge, Charles. Systematic Theology. 3 vols. Grand Rapids, MI: Eerdmans, 1946.'
		);
	});

	it('ignores citeSet when total_volumes is missing', () => {
		const b = book({
			title: 'Systematic Theology',
			authors: [{ person_id: 'a1', person_label: 'Charles Hodge', role: 'author', sort_order: 0 }],
			volume_number: '2',
			publisher: 'Eerdmans',
			publisher_location: 'Grand Rapids, MI',
			year: 1946
		});
		expect(formatBibliography(b, { citeSet: true }).plain).toBe(
			'Hodge, Charles. Systematic Theology. Vol. 2. Grand Rapids, MI: Eerdmans, 1946.'
		);
	});

	it('formats edited_volume with only editors', () => {
		const b = book({
			work_type: 'edited_volume',
			title: 'Dictionary of Paul and His Letters',
			authors: [
				{ person_id: 'e1', person_label: 'Gerald F. Hawthorne', role: 'editor', sort_order: 0 },
				{ person_id: 'e2', person_label: 'Ralph P. Martin', role: 'editor', sort_order: 1 }
			],
			publisher: 'InterVarsity Press',
			year: 1993
		});
		const bib = formatBibliography(b).plain;
		expect(bib).toContain('Hawthorne, Gerald F., and Ralph P. Martin, eds.');
	});

	it('formats signed ABD article with series abbreviation (Covenant abbreviated)', () => {
		const volume = book({
			work_type: 'reference_work',
			genre: 'Biblical Reference',
			title: 'Anchor Bible Dictionary',
			series_abbreviation: 'ABD',
			volume_number: '1',
			total_volumes: 6,
			authors: [
				{ person_id: 'e1', person_label: 'David Noel Freedman', role: 'editor', sort_order: 0 }
			],
			publisher: 'Doubleday',
			publisher_location: 'New York',
			year: 1992
		});
		const fn = formatEssayFootnote(
			{
				essay_title: 'Canon',
				page_start: 835,
				authors: [
					{
						person_id: 'a1',
						person_label: 'James A. Sanders',
						role: 'author',
						sort_order: 0
					}
				]
			},
			volume,
			{ page: '835' }
		);
		expect(fn.plain).toBe('James A. Sanders, "Canon," in ABD, 1:835.');
		// Subsequent notes reuse the already-compact abbreviated first form (094).
		expect(
			formatEssayFootnote(
				{
					essay_title: 'Canon',
					page_start: 835,
					authors: [
						{
							person_id: 'a1',
							person_label: 'James A. Sanders',
							role: 'author',
							sort_order: 0
						}
					]
				},
				volume,
				{ page: '836', shortForm: 'short' }
			).plain
		).toBe('James A. Sanders, "Canon," in ABD, 1:836.');
	});

	it('formats signed dictionary without abbreviation as essay-in-book (no s.v.)', () => {
		const volume = book({
			work_type: 'reference_work',
			title: 'Encyclopedia of Applied Ethics',
			volume_number: '3',
			authors: [{ person_id: 'e1', person_label: 'Ruth Chadwick', role: 'editor', sort_order: 0 }],
			publisher: 'Academic Press',
			publisher_location: 'San Diego',
			year: 1998
		});
		const fn = formatEssayFootnote(
			{
				essay_title: 'Property Rights',
				page_start: 689,
				authors: [
					{ person_id: 'a1', person_label: 'John Christman', role: 'author', sort_order: 0 }
				]
			},
			volume,
			{ page: '689' }
		);
		expect(fn.plain).toBe(
			'John Christman, "Property Rights," in Encyclopedia of Applied Ethics, ed. Ruth Chadwick (San Diego: Academic Press, 1998), 3:689.'
		);
	});

	it('formats chapter in edited volume with Covenant title-then-ed order', () => {
		const volume = book({
			work_type: 'edited_volume',
			title: 'The Glory of the Atonement',
			authors: [
				{ person_id: 'e1', person_label: 'David G. Peterson', role: 'editor', sort_order: 0 },
				{ person_id: 'e2', person_label: 'David F. Wells', role: 'editor', sort_order: 1 }
			],
			publisher: 'Baker Academic',
			publisher_location: 'Grand Rapids, MI',
			year: 2004
		});
		expect(
			formatEssayFootnote(
				{
					essay_title: 'The Perseverance of the Saints',
					page_start: 123,
					authors: [{ person_id: 'a1', person_label: 'John Piper', role: 'author', sort_order: 0 }]
				},
				volume,
				{ page: '123' }
			).plain
		).toBe(
			'John Piper, "The Perseverance of the Saints," in The Glory of the Atonement, eds. David G. Peterson and David F. Wells (Grand Rapids, MI: Baker Academic, 2004), 123.'
		);
	});

	it('essay/chapter note defaults to [page], not stored page range; bib keeps range', () => {
		const volume = book({
			work_type: 'edited_volume',
			title: 'The Glory of the Atonement',
			authors: [
				{ person_id: 'e1', person_label: 'David G. Peterson', role: 'editor', sort_order: 0 },
				{ person_id: 'e2', person_label: 'David F. Wells', role: 'editor', sort_order: 1 }
			],
			publisher: 'Baker Academic',
			publisher_location: 'Grand Rapids, MI',
			year: 2004
		});
		const essay = {
			essay_title: 'The Perseverance of the Saints',
			page_start: 123,
			page_end: 145,
			authors: [
				{
					person_id: 'a1',
					person_label: 'John Piper',
					role: 'author' as const,
					sort_order: 0
				}
			]
		};
		expect(formatEssayFootnote(essay, volume).plain).toBe(
			'John Piper, "The Perseverance of the Saints," in The Glory of the Atonement, eds. David G. Peterson and David F. Wells (Grand Rapids, MI: Baker Academic, 2004), [page].'
		);
		expect(formatEssayFootnote(essay, volume, { shortForm: 'short' }).plain).toBe(
			'Piper, "The Perseverance of the Saints," [page].'
		);
		expect(formatEssayBibliography(essay, volume).plain).toBe(
			'Piper, John. "The Perseverance of the Saints." In The Glory of the Atonement, edited by David G. Peterson and David F. Wells, 123–145. Grand Rapids, MI: Baker Academic, 2004.'
		);
	});

	it('essay bibliography includes vol:page before imprint (Covenant encyclopedia bib)', () => {
		const volume = book({
			work_type: 'reference_work',
			title: 'Theological Dictionary of the New Testament',
			series_abbreviation: 'TDNT',
			volume_number: '4',
			total_volumes: 10,
			authors: [{ person_id: 'e1', person_label: 'Gerhard Kittel', role: 'editor', sort_order: 0 }],
			publisher: 'William B. Eerdmans',
			publisher_location: 'Grand Rapids, MI',
			year: 1967
		});
		expect(
			formatEssayBibliography(
				{
					essay_title: 'λέγω',
					page_start: 100,
					authors: [
						{
							person_id: 'a1',
							person_label: 'Gerhard Kittel',
							role: 'author' as const,
							sort_order: 0
						}
					]
				},
				volume
			).plain
		).toBe(
			'Kittel, Gerhard. "λέγω." In Theological Dictionary of the New Testament, edited by Gerhard Kittel, 4:100. Grand Rapids, MI: William B. Eerdmans, 1967.'
		);
	});

	it('essay bibliography matches Christman encyclopedia (locus before imprint)', () => {
		const volume = book({
			work_type: 'reference_work',
			title: 'Encyclopedia of Applied Ethics',
			volume_number: '3',
			authors: [{ person_id: 'e1', person_label: 'Ruth Chadwick', role: 'editor', sort_order: 0 }],
			publisher: 'Academic Press',
			publisher_location: 'San Diego',
			year: 1998
		});
		expect(
			formatEssayBibliography(
				{
					essay_title: 'Property Rights',
					page_start: 683,
					page_end: 692,
					authors: [
						{
							person_id: 'a1',
							person_label: 'John Christman',
							role: 'author' as const,
							sort_order: 0
						}
					]
				},
				volume
			).plain
		).toBe(
			'Christman, John. "Property Rights." In Encyclopedia of Applied Ethics, edited by Ruth Chadwick, 3:683–692. San Diego: Academic Press, 1998.'
		);
	});

	it('formats dictionary essay s.v. footnote', () => {
		const volume = book({
			work_type: 'reference_work',
			title: 'Anchor Bible Dictionary',
			authors: [
				{ person_id: 'e1', person_label: 'David Noel Freedman', role: 'editor', sort_order: 0 }
			],
			publisher: 'Doubleday',
			year: 1992
		});
		const fn = formatEssayFootnote({ essay_title: 'Abraham', page_start: 35 }, volume, {
			page: '35'
		});
		expect(fn.plain).toContain('s.v. "Abraham,"');
		expect(fn.plain).toContain('Anchor Bible Dictionary');
	});
});

describe('commentary volume parts (Keil & Delitzsch)', () => {
	const volume = book({
		genre: 'Commentary',
		title: 'Proverbs, Ecclesiastes, Song of Songs',
		authors: [{ person_id: 'd1', person_label: 'Franz Delitzsch', role: 'author', sort_order: 0 }],
		series_name: 'Keil and Delitzsch Commentary',
		series_abbreviation: 'K&D',
		volume_number: '6',
		publisher: 'Hendrickson',
		publisher_location: 'Peabody, MA',
		year: 1996
	});
	const proverbs = {
		essay_title: 'Proverbs',
		authors: [
			{ person_id: 'd1', person_label: 'Franz Delitzsch', role: 'author' as const, sort_order: 0 }
		]
	};

	it('names the biblical book in the footnote and keeps the volume bibliography', () => {
		expect(formatEssayFootnote(proverbs, volume, { page: '45' }).plain).toBe(
			'Franz Delitzsch, "Proverbs," in Proverbs, Ecclesiastes, Song of Songs, K&D 6 (Peabody, MA: Hendrickson, 1996), 45.'
		);
		expect(formatEssayFootnote(proverbs, volume, { page: '45', shortForm: 'short' }).plain).toBe(
			'Delitzsch, "Proverbs," 45.'
		);
		expect(formatEssayBibliography(proverbs, volume).plain).toBe(
			'Delitzsch, Franz. Proverbs, Ecclesiastes, Song of Songs. Keil and Delitzsch Commentary 6. Peabody, MA: Hendrickson, 1996.'
		);
	});
});

describe('publisher resolution in citations', () => {
	it('uses City: Publisher when location is provided', () => {
		const fn = formatFootnote(
			book({
				publisher: 'IVP Academic',
				publisher_location: 'Downers Grove, IL',
				year: 2010
			})
		).plain;
		expect(fn).toContain('(Downers Grove, IL: IVP Academic, 2010)');
	});

	it('omits city when location is absent', () => {
		const fn = formatFootnote(
			book({
				publisher: 'Zondervan',
				publisher_location: null,
				year: 1994
			})
		).plain;
		expect(fn).toContain('(Zondervan, 1994)');
		expect(fn).not.toContain(': Zondervan');
	});

	it('per-book location overrides registry default semantics via input', () => {
		const fn = formatFootnote(
			book({
				publisher: 'Eerdmans',
				publisher_location: 'London',
				year: 2001
			})
		).plain;
		expect(fn).toContain('(London: Eerdmans, 2001)');
	});
});

/** Wave 2 QA — 20-row fixture set; see docs/library-turabian-fixtures.md */
describe('Wave 2 fixtures (docs/library-turabian-fixtures.md)', () => {
	for (const row of WAVE2_FIXTURES) {
		if (row.status === 'pass') {
			if (row.essay && row.expectedFootnote) {
				it(`row ${row.id} ${row.slug} — essay footnote`, () => {
					const fn = formatEssayFootnote(row.essay!, row.book, { page: row.page });
					expect(fn.plain).toBe(row.expectedFootnote);
				});

				if (row.expectedBibliography !== undefined) {
					it(`row ${row.id} ${row.slug} — essay bibliography`, () => {
						expect(formatEssayBibliography(row.essay!, row.book).plain).toBe(
							row.expectedBibliography
						);
					});
				}
			} else if (row.shortForm) {
				const shortForm = row.shortForm;
				it(`row ${row.id} ${row.slug} — short footnote`, () => {
					const actual = formatFootnote(row.book, {
						shortForm: shortForm.kind,
						page: shortForm.page
					}).plain;
					expect(actual).toBe(shortForm.expected);
				});
			} else {
				it(`row ${row.id} ${row.slug} — footnote`, () => {
					const fn = formatFootnote(row.book, {
						page: row.page,
						bibleVersion: 'English Standard Version'
					});
					expect(fn.plain).toBe(row.expectedFootnote);
				});

				if (row.expectedBibliography !== undefined) {
					it(`row ${row.id} ${row.slug} — bibliography`, () => {
						expect(formatBibliography(row.book).plain).toBe(row.expectedBibliography);
					});
				}
			}
		}
	}
});

describe('authorless reference work', () => {
	it('formats title-first footnote and bibliography without author lead', () => {
		const input = book({
			title: 'Dictionary of Paul and His Letters',
			work_type: 'reference_work',
			genre: 'Biblical Reference',
			authors: []
		});
		const fn = formatFootnote(input, { page: '42' });
		expect(fn.plain).toMatch(/^Dictionary of Paul and His Letters/);
		expect(fn.html).toContain('<i>Dictionary of Paul and His Letters</i>');
		const bib = formatBibliography(input);
		expect(bib.plain).toMatch(/^Dictionary of Paul and His Letters\./);
		expect(bib.html).toContain('<i>Dictionary of Paul and His Letters</i>');
	});
});
