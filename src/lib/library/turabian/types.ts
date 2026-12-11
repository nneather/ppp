import type {
	BookAuthorAssignment,
	BookDetail,
	Language,
	ReviewSlice,
	WorkType
} from '#lib/types/library.ts';

export type { ReviewSlice };

/** Genres that define the Citation Critical scholarly-core slice (Session 8 / decision 022). */
export const CITATION_CRITICAL_GENRES = [
	'Commentary',
	'Bibles',
	'Biblical Reference',
	'Greek Language Tools',
	'Hebrew Language Tools',
	'Latin Language Tools',
	'German Language Tools',
	'Chinese Language Tools'
] as const;

export type CitationCriticalGenre = (typeof CITATION_CRITICAL_GENRES)[number];

export type CitationSourceType =
	| 'bible'
	| 'single-author-book'
	| 'edited-volume'
	| 'book-with-translator'
	| 'multi-volume'
	| 'commentary-in-series'
	| 'standalone-commentary'
	| 'reference-work-edited'
	| 'reference-work-single-author'
	| 'book-with-editor'
	| 'journal-article';

/** Hydrated book shape for pure citation formatters — no DB access inside formatters. */
export type BookCitationInput = {
	id: string;
	title: string | null;
	subtitle: string | null;
	publisher: string | null;
	publisher_location: string | null;
	year: number | null;
	edition: string | null;
	total_volumes: number | null;
	original_year: number | null;
	reprint_publisher: string | null;
	reprint_location: string | null;
	reprint_year: number | null;
	series_name: string | null;
	series_abbreviation: string | null;
	/**
	 * From `series.include_in_citation`. Default true when unset (fixtures /
	 * legacy). When false, `formatSeriesSegment` emits nothing — catalog
	 * series_name/abbr may still be present for UI.
	 */
	series_include_in_citation?: boolean;
	/**
	 * Numbered series that a whole multi-volume set belongs to (Calvin's
	 * Institutes, McNeill/Battles = LCC 20–21). Printed in place of the
	 * set-series segment: note "LCC 20–21", bibliography "Library of
	 * Christian Classics 20–21" ([362]).
	 */
	parent_series_name?: string | null;
	parent_series_abbreviation?: string | null;
	parent_series_numbers?: string | null;
	volume_number: string | null;
	genre: string | null;
	work_type: WorkType;
	language: Language;
	authors: BookAuthorAssignment[];
};

export type CitationFormatted = {
	plain: string;
	html: string;
	sourceType: CitationSourceType;
};

export type BibliographySortKey = {
	lastName: string;
	year: number | null;
	title: string;
};

export function citationAuthorsForBook(book: {
	no_attributed_author: boolean;
	authors: BookCitationInput['authors'];
}): BookCitationInput['authors'] {
	return book.no_attributed_author ? [] : book.authors;
}

export function bookDetailToCitationInput(book: BookDetail): BookCitationInput {
	return {
		id: book.id,
		title: book.title,
		subtitle: book.subtitle,
		publisher: book.publisher_canonical ?? book.publisher,
		publisher_location: book.publisher_effective_location ?? book.publisher_location,
		year: book.year,
		edition: book.edition,
		total_volumes: book.total_volumes,
		original_year: book.original_year,
		reprint_publisher: book.reprint_publisher,
		reprint_location: book.reprint_location,
		reprint_year: book.reprint_year,
		series_name: book.series_name,
		series_abbreviation: book.series_abbreviation,
		series_include_in_citation: book.series_include_in_citation !== false,
		parent_series_name: book.parent_series_name ?? null,
		parent_series_abbreviation: book.parent_series_abbreviation ?? null,
		parent_series_numbers: book.parent_series_numbers ?? null,
		volume_number: book.volume_number,
		genre: book.genre,
		work_type: book.work_type,
		language: book.language,
		authors: citationAuthorsForBook(book)
	};
}

export function isCitationCriticalGenre(genre: string | null | undefined): boolean {
	if (!genre) return false;
	return (CITATION_CRITICAL_GENRES as readonly string[]).includes(genre);
}
