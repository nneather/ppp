import { normalizePublisherLocationTurabian } from '#lib/library/publisher-location.ts';
import { resolveCitationSourceType } from './dispatch';
import type { BookCitationInput } from './types';

export type TitleFormatOptions = {
	/** Omit subtitle (set bibliography cite — Turabian §17.1.4). */
	omitSubtitle?: boolean;
};

export function formatTitleWithSubtitle(
	book: BookCitationInput,
	mode: 'html' | 'plain',
	opts?: TitleFormatOptions
): string {
	const title = (book.title ?? '').trim();
	const subtitle = opts?.omitSubtitle ? '' : (book.subtitle ?? '').trim();
	if (!title && !subtitle) return mode === 'html' ? '<i>(untitled)</i>' : '(untitled)';
	const titlePart =
		mode === 'html'
			? title
				? `<i>${title.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</i>`
				: ''
			: title;
	if (!subtitle) return titlePart;
	const sub =
		mode === 'html'
			? `: <i>${subtitle.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</i>`
			: `: ${subtitle}`;
	return `${titlePart}${sub}`;
}

const EDITION_WORD_ORDINALS: Record<string, number> = {
	first: 1,
	second: 2,
	third: 3,
	fourth: 4,
	fifth: 5,
	sixth: 6,
	seventh: 7,
	eighth: 8,
	ninth: 9,
	tenth: 10,
	eleventh: 11,
	twelfth: 12
};

function ordinal(n: number): string {
	const mod100 = n % 100;
	if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
	switch (n % 10) {
		case 1:
			return `${n}st`;
		case 2:
			return `${n}nd`;
		case 3:
			return `${n}rd`;
		default:
			return `${n}th`;
	}
}

/** Binding / format noise from catalog imports — never an edition statement. */
const NON_EDITION_RE =
	/^(unknown binding|paperback|hardcover|hardback|mass market paperback|kindle edition)$/i;

/** Leading words Turabian lowercases in notes ("rev. ed.", "expanded ed."). */
const LOWERCASE_LEAD_RE = /^(rev\.|expanded|enlarged|corrected|updated|abridged|unabridged|new)\b/i;

/**
 * Normalize a stored edition string to Turabian §17.1.3 note form
 * ("rev. ed.", "2nd ed.", "3rd ed.") — lowercase lead, abbreviated.
 * Returns '' for first editions and binding noise.
 *
 * Accepts raw catalog values: "Revised", "rev.", "Second", "2", "3rd",
 * "2nd ed", "Third edition", "12th Ed", "[1st ed.] — 21".
 */
export function normalizeEdition(edition: string | null | undefined): string {
	let e = (edition ?? '').trim();
	if (!e) return '';
	// Import junk: "1st ed. — 21", "Rev. ed edition — Paperback — 6".
	e = e.replace(/\s+[—–]\s+.*$/, '').trim();
	// "[1st ed.]" → "1st ed."
	e = e.replace(/^\[(.*)\]$/, '$1').trim();
	if (!e || NON_EDITION_RE.test(e)) return '';
	// "Rev. ed edition" → "Rev. ed."
	e = e.replace(/\bed\.?\s+edition\b/gi, 'ed.');

	// Bare number or ordinal word / numeric ordinal, optional ed/edition.
	const simple = e.match(/^(\d+)(?:st|nd|rd|th)?\.?(?:\s+(?:ed\.?|edition))?$/i);
	if (simple) {
		const n = Number(simple[1]);
		return n <= 1 ? '' : `${ordinal(n)} ed.`;
	}
	const word = e.match(/^([a-z]+)(?:\s+(?:ed\.?|edition))?$/i);
	if (word && EDITION_WORD_ORDINALS[word[1]!.toLowerCase()] != null) {
		const n = EDITION_WORD_ORDINALS[word[1]!.toLowerCase()]!;
		return n <= 1 ? '' : `${ordinal(n)} ed.`;
	}
	if (/^rev(?:ised|\.)?(?:\s+(?:ed\.?|edition))?\.?$/i.test(e)) return 'rev. ed.';

	// General case: abbreviate leading ordinal words / "Revised" and "edition".
	let out = e;
	out = out.replace(/^([a-z]+)\b/i, (w) => {
		const n = EDITION_WORD_ORDINALS[w.toLowerCase()];
		return n != null ? ordinal(n) : w;
	});
	out = out.replace(/^revised\b\.?/i, 'rev.');
	out = out.replace(/\bedition\b/gi, 'ed.');
	out = out.replace(/\bed\b(?!\.)/gi, 'ed.');
	out = out.replace(/\b(ed\.)\.+/g, '$1');
	// Latin "editio altera" etc. already names the edition.
	if (!/\bed\.|\beditio\b/i.test(out)) out = `${out} ed.`;
	if (/^1st ed\.$/i.test(out)) return '';
	if (LOWERCASE_LEAD_RE.test(out)) out = out.charAt(0).toLowerCase() + out.slice(1);
	return out;
}

/**
 * Turabian edition segment. Note: "rev. ed." / "2nd ed."; bibliography
 * capitalizes the lead because it follows a period ("Rev. ed.").
 */
export function formatEditionSegment(edition: string | null, mode: 'note' | 'bib'): string {
	const e = normalizeEdition(edition);
	if (!e) return '';
	if (mode === 'bib') {
		const cap = e.charAt(0).toUpperCase() + e.slice(1);
		return cap.endsWith('.') ? cap : `${cap}.`;
	}
	return e;
}

export function formatPublicationFacts(
	book: BookCitationInput,
	mode: 'note' | 'bib'
): { plain: string; html: string } {
	const isReprint =
		book.original_year != null &&
		(book.reprint_year != null || book.reprint_publisher != null || book.reprint_location != null);

	const loc = normalizePublisherLocationTurabian(book.publisher_location ?? '');
	const pub = (book.publisher ?? '').trim();
	const year = book.year;

	if (isReprint) {
		const orig = book.original_year != null ? String(book.original_year) : '';
		const rLoc = normalizePublisherLocationTurabian(book.reprint_location ?? loc);
		const rPub = (book.reprint_publisher ?? pub).trim();
		const rYear = book.reprint_year ?? year;
		const placePub = [rLoc, rPub].filter(Boolean).join(': ');
		const yearStr = rYear != null ? String(rYear) : '';
		if (mode === 'note') {
			const inner = [placePub, yearStr].filter(Boolean).join(', ');
			const plain = orig ? `(${orig}; repr., ${inner})` : `(${inner})`;
			const html = orig
				? `(${escape(orig)}; repr., ${escapeHtmlFacts(placePub, yearStr)})`
				: `(${escapeHtmlFacts(placePub, yearStr)})`;
			return { plain, html };
		}
		const plain = `${orig}. Reprint, ${[placePub, yearStr].filter(Boolean).join(', ')}.`;
		const html = `${escape(orig)}. Reprint, ${escapeHtmlFacts(placePub, yearStr)}.`;
		return { plain, html };
	}

	const placePub = [loc, pub].filter(Boolean).join(': ');
	const yearStr = year != null ? String(year) : '';
	if (mode === 'note') {
		const inner = [placePub, yearStr].filter(Boolean).join(', ');
		const plain = inner ? `(${inner})` : '';
		const html = inner ? `(${escapeHtmlFacts(placePub, yearStr)})` : '';
		return { plain, html };
	}
	const plain = [placePub, yearStr].filter(Boolean).join(', ');
	const html = escapeHtmlFacts(placePub, yearStr);
	const suffix = plain.endsWith('.') ? '' : '.';
	return { plain: plain ? `${plain}${suffix}` : '', html: html ? `${html}${suffix}` : '' };
}

function escape(s: string): string {
	return s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

function escapeHtmlFacts(placePub: string, yearStr: string): string {
	const inner = [placePub, yearStr].filter(Boolean).join(', ');
	return escape(inner);
}

export type SeriesFormatOptions = {
	/** Set bibliography — do not append volume to the series label. */
	citeSet?: boolean;
};

export function formatSeriesSegment(
	book: BookCitationInput,
	mode: 'note' | 'bib',
	opts?: SeriesFormatOptions
): string {
	// A set whose volumes are also numbered in an outer series: "LCC 20–21" ([362]).
	const parent = formatParentSeriesSegment(book, mode);
	if (parent) return parent;
	// Flag-only gate — volume_number is not a signal for include/omit ([142]).
	if (book.series_include_in_citation === false) return '';
	const name = (book.series_name ?? '').trim();
	const abbr = (book.series_abbreviation ?? '').trim();
	const vol = (book.volume_number ?? '').trim();
	if (!name && !abbr) return '';
	const seriesLabel = mode === 'note' && abbr ? abbr : name || abbr;
	let out = seriesLabel;
	// Multi-vol set (Zimmerli, ESVEC, Turretin): volume_number is the cited
	// volume of the set — printed as vol:page / "Vol. N." — never repeated
	// as a series number.
	const multiVolSet = book.total_volumes != null && book.total_volumes > 1;
	if (multiVolSet || opts?.citeSet) return out;
	if (!vol) return out;
	// Series numbers: "27", lettered "1A" / "47B", slash "2/335" (WUNT 2).
	const isSeriesNumber = SERIES_NUMBER_RE.test(vol);
	if (!(isSeriesNumber && name && name !== abbr) && mode !== 'bib') return out;
	if (seriesLabelHasNumber(out, vol)) return out;
	// "WUNT 2" + "335" → "WUNT 2/335" (SBL Handbook §8.4).
	if (/\s\d+$/.test(out) && /^\d+[A-Za-z]?$/.test(vol)) return `${out}/${vol}`;
	return `${out} ${vol}`;
}

/** "LCC 20–21" (note) / "Library of Christian Classics 20–21" (bib); '' when unset. */
export function formatParentSeriesSegment(book: BookCitationInput, mode: 'note' | 'bib'): string {
	const nums = (book.parent_series_numbers ?? '').trim().replace(/\s*-\s*/g, '–');
	const name = (book.parent_series_name ?? '').trim();
	const abbr = (book.parent_series_abbreviation ?? '').trim();
	if (!nums || (!name && !abbr)) return '';
	const label = mode === 'note' ? abbr || name : name || abbr;
	return `${label} ${nums}`;
}

const SERIES_NUMBER_RE = /^\d+[A-Za-z]?(?:\/\d+[A-Za-z]?)?$/;

function seriesLabelHasNumber(label: string, vol: string): boolean {
	const esc = vol.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
	return new RegExp(`(^|[\\s/])${esc}$`).test(label);
}

export function formatVolumePageNote(book: BookCitationInput, page?: string): string {
	const vol = (book.volume_number ?? '').trim();
	const pagePart = (page ?? '[page]').trim();
	const pageClean = pagePart.replace(/^p\.?\s*/i, '');
	const total = book.total_volumes ?? 0;
	const hasSeries = Boolean((book.series_name ?? book.series_abbreviation ?? '').trim());
	// Series enumeration only (Loeb 560, Interpretation 27): page alone, not "560:12".
	// Multi-vol work: total_volumes > 1, or volume_number without a series (Hodge).
	// A typed `2:235` already names the volume.
	const useVolPage = Boolean(vol) && (total > 1 || !hasSeries) && !pageClean.includes(':');
	if (useVolPage && pageClean) return `${vol}:${pageClean}`;
	if (pageClean) return pageClean;
	return '';
}

export type VolumeBibliographyOptions = {
	/**
	 * Turabian §17.1.4 — when more than one volume of a set was cited in notes,
	 * bibliography may list the set as a whole (`N vols.`) instead of `Vol. N.`.
	 */
	citeSet?: boolean;
};

export function formatVolumeBibliography(
	book: BookCitationInput,
	opts?: VolumeBibliographyOptions
): string {
	const vol = (book.volume_number ?? '').trim();
	const total = book.total_volumes;
	if (opts?.citeSet && total != null && total > 1) return `${total} vols.`;
	// Commentary-in-series: never emit "Vol. N." for series enumeration; allow "N vols." for sets.
	if (resolveCitationSourceType(book) === 'commentary-in-series') {
		if (total != null && total > 1) return `${total} vols.`;
		return '';
	}
	const hasSeries = Boolean((book.series_name ?? book.series_abbreviation ?? '').trim());
	// Loeb / other series numbers are not "Vol. 560."
	if (hasSeries && !(total != null && total > 1)) return '';
	if (vol) return `Vol. ${vol}.`;
	if (total != null && total > 1) return `${total} vols.`;
	return '';
}
