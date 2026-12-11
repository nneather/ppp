/**
 * Shared URL-param helpers for library list + review-queue pages.
 *
 * Per `.cursor/rules/library-module.mdc` (Session 3 — URL-param-as-source-of-
 * truth pattern): server `load` parses URL into a typed filter shape; the
 * page renders against `data.filters`; toggles call `pushFilters(next)` which
 * builds a new URL and `goto(target, { reset: false })`.
 *
 * Originally lived inline at `src/routes/library/+page.server.ts`; lifted here
 * Session 5.5 so `/library/review/+page.server.ts` could reuse the same parser
 * for `?genre=`, `?language=`, `?series_id=`, etc.
 * `parseBookListFilters` + `bookListFiltersToSearchParams` added for list
 * pagination + `/library/books.json`.
 */

import { BIBLE_BOOK_NAMES } from '#lib/library/bible-book-names.ts';
import { LANGUAGES, READING_STATUSES } from '#lib/types/library.ts';
import type { BookListFilters, Language, ReadingStatus } from '#lib/types/library.ts';

const BIBLE_BOOK_SET = new Set<string>(BIBLE_BOOK_NAMES);

/**
 * Parse repeated/CSV URL params into a deduped string list. Accepts both
 * `?genre=Commentary&genre=Theology` and `?genre=Commentary,Theology` for
 * deep-link friendliness; the page's `pushFilters` always emits the repeated
 * form on round-trip.
 */
export function multiParam(url: URL, key: string): string[] {
	const all = url.searchParams.getAll(key).flatMap((v) => v.split(','));
	const trimmed = all.map((s) => s.trim()).filter((s) => s.length > 0);
	return Array.from(new Set(trimmed));
}

/** Parse `/library` URL search params into `BookListFilters` (incl. `?all=true`). */
export function parseBookListFilters(url: URL): BookListFilters {
	const filters: BookListFilters = {};

	const genres = multiParam(url, 'genre');
	if (genres.length > 0) filters.genre = genres;

	const series = multiParam(url, 'series_id');
	if (series.length > 0) filters.series_id = series;

	const authors = multiParam(url, 'author_id');
	if (authors.length > 0) filters.author_id = authors;

	const bibleBooks = multiParam(url, 'bible_book').filter((b) => BIBLE_BOOK_SET.has(b));
	if (bibleBooks.length > 0) filters.bible_book = bibleBooks;

	const langSet = new Set<Language>(LANGUAGES);
	const langs = multiParam(url, 'language').filter((l): l is Language =>
		langSet.has(l as Language)
	);
	if (langs.length > 0) filters.language = langs;

	const statusSet = new Set<ReadingStatus>(READING_STATUSES);
	const statuses = multiParam(url, 'reading_status').filter((s): s is ReadingStatus =>
		statusSet.has(s as ReadingStatus)
	);
	if (statuses.length > 0) filters.reading_status = statuses;

	if (url.searchParams.get('needs_review') === 'true') filters.needs_review = true;

	if (url.searchParams.get('include_unowned') === 'true') filters.includeUnowned = true;

	const q = (url.searchParams.get('q') ?? '').trim();
	if (q.length > 0) filters.q = q;

	if (url.searchParams.get('all') === 'true') filters.all = true;

	return filters;
}

/** True when only default list filters (no facets, no keyword). */
export function bookListFiltersAreDefault(filters: BookListFilters): boolean {
	return (
		!filters.genre?.length &&
		!filters.series_id?.length &&
		!filters.author_id?.length &&
		!filters.bible_book?.length &&
		!filters.language?.length &&
		!filters.reading_status?.length &&
		filters.needs_review !== true &&
		filters.includeUnowned !== true &&
		!(filters.q && filters.q.trim().length > 0) &&
		filters.all !== true
	);
}

/**
 * Serialize `BookListFilters` for `goto` / `fetch`. Optionally preserve `deleted`
 * from the current page URL (undo toast).
 */
export function bookListFiltersToSearchParams(
	filters: BookListFilters,
	currentUrl?: { readonly searchParams: Pick<URLSearchParams, 'get'> }
): URLSearchParams {
	const keep = new URLSearchParams();
	if (currentUrl) {
		const del = currentUrl.searchParams.get('deleted');
		if (del) keep.set('deleted', del);
	}
	const setMulti = (key: string, vals: readonly string[] | undefined) => {
		if (!vals || vals.length === 0) return;
		for (const v of vals) keep.append(key, v);
	};
	setMulti('genre', filters.genre);
	setMulti('series_id', filters.series_id);
	setMulti('author_id', filters.author_id);
	setMulti('bible_book', filters.bible_book);
	setMulti('language', filters.language);
	setMulti('reading_status', filters.reading_status);
	if (filters.needs_review === true) keep.set('needs_review', 'true');
	if (filters.includeUnowned === true) keep.set('include_unowned', 'true');
	if (filters.q && filters.q.length > 0) keep.set('q', filters.q);
	if (filters.all === true) keep.set('all', 'true');
	return keep;
}

/**
 * Named form-action URL that keeps the current list query string.
 * `action="?/updateReadingStatus"` is query-relative, so the browser replaces
 * `?q=` (and every other facet) with only the action name.
 */
export function libraryListFormAction(name: string, currentUrl: Pick<URL, 'search'>): string {
	const params = new URLSearchParams(currentUrl.search);
	for (const key of [...params.keys()]) {
		if (key.startsWith('/')) params.delete(key);
	}
	const extra = params.toString();
	return extra ? `?/${name}&${extra}` : `?/${name}`;
}
