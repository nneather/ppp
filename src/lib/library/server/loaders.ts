import { essayCreditsLabel } from '#lib/library/essay-credits-label.ts';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
	publisherCanonicalText,
	publisherEffectiveLocation,
	type PublisherJoin
} from '#lib/library/publisher-resolve.ts';
import { normalizePublisherLocationOrNull } from '#lib/library/publisher-location.ts';
import { effectiveSeriesAbbreviation } from '#lib/library/citation-abbreviation.ts';
import {
	citationGuidanceNote,
	effectiveCitationGuidance,
	parseCitationGuidance
} from '#lib/library/citation-guidance.ts';
import type {
	BookListFilters,
	BookListRow,
	BookDetail,
	BookSiblingRow,
	BookAuthorShelfRow,
	AlsoByAuthorShelf,
	SeriesRow,
	PublisherRow,
	PersonRow,
	BookAuthorAssignment,
	ReadingStatus,
	Language,
	AuthorRole,
	ScriptureRefRow,
	ScriptureRefNeedingReviewListItem,
	PassageSectionRow,
	ReviewQueueFilters,
	ReviewCard,
	ReviewProposal,
	ImportMatchType,
	WorkType,
	AncientTextRow,
	AncientCoverageRow,
	BookTopicRow,
	TopicCount,
	EssayRow,
	EssaySearchHit
} from '#lib/types/library.ts';
import { compareSiblingBooks } from '#lib/library/book-detail-related.ts';
import { comparePageLabels } from '#lib/library/page-label.ts';
import {
	rangesOverlap,
	searchPassageAbsBounds
} from '#lib/library/passage-search-bands.ts';
import {
	SCRIPTURE_IMAGES_BUCKET,
	SCRIPTURE_IMAGES_SIGNED_URL_TTL
} from '#lib/library/storage.ts';
import { signStorageUrlsLimited } from '#lib/library/sign-storage-urls.ts';
import { titleSortKey } from '#lib/library/title-sort.ts';
import {
	formatScriptureRefPageSummary,
	formatScriptureRefRangeDisplay
} from '#lib/library/scripture-ref-format.ts';
import { applyReviewDeckFilters, applyReviewSliceGenreFilter } from '#lib/library/review.ts';
import { REVIEW_DECKS, type ReviewDeckKey } from '#lib/library/review-decks.ts';
import {
	bookDetailToCitationInput,
	type BookCitationInput
} from '#lib/library/turabian/index.ts';
import { authorsLabelForBook } from '#lib/library/authors-label.ts';
import { toLibrarySearchTsQuery } from '#lib/library/search-tsquery.ts';
import { filterProposalForBook } from '#lib/library/proposal-filter.ts';
import { getBibleBookNames } from '#lib/library/bible-book-names.ts';

/**
 * Shared load helpers for book list + detail pages.
 *
 * Junction-bearing loads use Supabase's nested-select syntax. Per
 * `.cursor/rules/sveltekit-routes.mdc`, raw rows are mapped to view-model
 * shapes here so the .svelte files never see Record<string, unknown>.
 */

type RawSeries = {
	id: string;
	name: string;
	abbreviation: string | null;
	include_in_citation?: boolean | null;
};
type RawPerson = {
	id: string;
	first_name: string | null;
	middle_name: string | null;
	last_name: string;
	suffix: string | null;
	aliases: string[] | null;
};

/**
 * Fetch ALL rows from a Supabase query, paging past PostgREST's default
 * 1,000-row response cap. The `factory` callback receives a [from, to]
 * tuple and rebuilds the query each iteration with `.range(from, to)` at
 * the tail. We run pages of 1,000 until a short page (< 1,000 rows) signals
 * end-of-result.
 *
 * On error: logs and returns whatever was collected so far, matching the
 * existing loader contract (every loader catches + logs + returns []).
 *
 * Used by `loadBookListFiltered`, `loadPeople`, and `loadPersonBookCounts`
 * — the three queries that hit (or could hit) > 1,000 rows on the live
 * library. Pre-Pass-1 they were fine; post-Pass-1 (1,331 books, 1,441
 * `book_authors`, 911 people) the cap silently undercut the list page.
 */
async function paginateAll<T>(
	factory: (
		range: [number, number]
	) => PromiseLike<{ data: T[] | null; error: unknown }>,
	logTag: string
): Promise<T[]> {
	const out: T[] = [];
	let from = 0;
	const PAGE = 1000;
	while (true) {
		const { data, error } = await factory([from, from + PAGE - 1]);
		if (error) {
			console.error(`[${logTag}] page from ${from}`, error);
			break;
		}
		const batch = (data ?? []) as T[];
		out.push(...batch);
		if (batch.length < PAGE) break;
		from += PAGE;
	}
	return out;
}

export async function loadSeries(supabase: SupabaseClient): Promise<SeriesRow[]> {
	const { data, error } = await supabase
		.from('series')
		.select('id, name, abbreviation, include_in_citation')
		.is('deleted_at', null)
		.order('name', { ascending: true });
	if (error) {
		console.error(error);
		return [];
	}
	return (data ?? []).map((s) => {
		const r = s as RawSeries;
		return {
			id: r.id,
			name: r.name,
			abbreviation: r.abbreviation ?? null,
			include_in_citation: r.include_in_citation !== false
		};
	});
}

type RawPublisherRow = {
	id: string;
	canonical_name: string;
	parent_id: string | null;
	default_location: string | null;
	aliases: string[] | null;
	notes: string | null;
	parent?: { default_location: string | null } | { default_location: string | null }[] | null;
};

const PUBLISHER_EMBED = `
	publishers!books_publisher_id_fkey (
		id,
		canonical_name,
		default_location,
		parent:publishers!parent_id ( default_location )
	)
`;

function parsePublisherJoin(v: unknown): PublisherJoin | null {
	const row = asArrayOrSingle(v as RawPublisherRow | RawPublisherRow[] | null)[0];
	if (!row?.id) return null;
	const parent = asArrayOrSingle(row.parent)[0];
	return {
		id: row.id,
		canonical_name: row.canonical_name,
		default_location: row.default_location ?? null,
		parent: parent ? { default_location: parent.default_location ?? null } : null
	};
}

function mapPublisherCitationFields(
	bookPublisher: string | null,
	bookLocation: string | null,
	publisherId: string | null,
	publisherEmbed: unknown
): Pick<BookListRow, 'publisher_id' | 'publisher_canonical' | 'publisher_effective_location'> {
	const pub = parsePublisherJoin(publisherEmbed);
	return {
		publisher_id: publisherId ?? pub?.id ?? null,
		publisher_canonical: publisherCanonicalText(bookPublisher, pub),
		publisher_effective_location: publisherEffectiveLocation(bookLocation, pub)
	};
}

export async function loadPublishers(supabase: SupabaseClient): Promise<PublisherRow[]> {
	const { data, error } = await supabase
		.from('publishers')
		.select(
			`
			id,
			canonical_name,
			parent_id,
			default_location,
			aliases,
			notes,
			parent:publishers!parent_id ( default_location )
		`
		)
		.is('deleted_at', null)
		.order('canonical_name', { ascending: true });
	if (error) {
		console.error(error);
		return [];
	}
	return (data ?? []).map((raw) => {
		const r = raw as RawPublisherRow;
		const parent = asArrayOrSingle(r.parent)[0];
		return {
			id: r.id,
			canonical_name: r.canonical_name,
			parent_id: r.parent_id ?? null,
			default_location: r.default_location ?? null,
			parent_default_location: parent?.default_location ?? null,
			aliases: Array.isArray(r.aliases) ? r.aliases : [],
			notes: r.notes ?? null
		} satisfies PublisherRow;
	});
}

export async function loadPublisherBookCounts(
	supabase: SupabaseClient
): Promise<Map<string, number>> {
	const out = new Map<string, number>();
	const { data, error } = await supabase
		.from('books')
		.select('publisher_id, reprint_publisher_id')
		.is('deleted_at', null)
		.eq('owned', true);
	if (error) {
		console.error('[loadPublisherBookCounts]', error);
		return out;
	}
	for (const row of data ?? []) {
		const r = row as { publisher_id: string | null; reprint_publisher_id: string | null };
		if (r.publisher_id) out.set(r.publisher_id, (out.get(r.publisher_id) ?? 0) + 1);
		if (r.reprint_publisher_id) {
			out.set(r.reprint_publisher_id, (out.get(r.reprint_publisher_id) ?? 0) + 1);
		}
	}
	return out;
}

export async function loadPeople(supabase: SupabaseClient): Promise<PersonRow[]> {
	const data = await paginateAll<RawPerson>(
		([from, to]) =>
			supabase
				.from('people')
				.select('id, first_name, last_name, middle_name, suffix, aliases')
				.is('deleted_at', null)
				.order('last_name', { ascending: true })
				.order('first_name', { ascending: true })
				.range(from, to),
		'loadPeople'
	);
	return data.map((r) => ({
		id: r.id,
		first_name: r.first_name ?? null,
		middle_name: r.middle_name ?? null,
		last_name: r.last_name,
		suffix: r.suffix ?? null,
		aliases: Array.isArray(r.aliases) ? r.aliases : []
	}));
}

/** Map of person_id -> count of live books that person is on (any role). */
export async function loadPersonBookCounts(
	supabase: SupabaseClient
): Promise<Map<string, number>> {
	const rows = await paginateAll<{ person_id: string; book_id: string }>(
		([from, to]) =>
			supabase
				.from('book_authors')
				.select('person_id, book_id, books!inner(deleted_at, owned)')
				.is('books.deleted_at', null)
				.eq('books.owned', true)
				.range(from, to),
		'loadPersonBookCounts'
	);
	const counts = new Map<string, number>();
	for (const row of rows) {
		counts.set(row.person_id, (counts.get(row.person_id) ?? 0) + 1);
	}
	return counts;
}

function parseWorkType(raw: string | null | undefined): WorkType {
	if (raw === 'edited_volume' || raw === 'reference_work') return raw;
	return 'monograph';
}

type RawBookListRow = {
	id: string;
	title: string | null;
	subtitle: string | null;
	work_type: string | null;
	genre: string | null;
	language: string;
	reading_status: string;
	needs_review: boolean;
	volume_number: string | null;
	publisher: string | null;
	publisher_location: string | null;
	publisher_id: string | null;
	citation_abbreviation: string | null;
	series: {
		name: string;
		abbreviation: string | null;
		include_in_citation?: boolean | null;
	} | {
		name: string;
		abbreviation: string | null;
		include_in_citation?: boolean | null;
	}[] | null;
	publishers: RawPublisherRow | RawPublisherRow[] | null;
	book_authors:
		| { person_id: string; sort_order: number; role: string }[]
		| null;
};

function asArrayOrSingle<T>(v: T | T[] | null | undefined): T[] {
	if (v == null) return [];
	return Array.isArray(v) ? v : [v];
}

export async function loadBookList(
	supabase: SupabaseClient,
	people: PersonRow[]
): Promise<BookListRow[]> {
	const { data, error } = await supabase
		.from('books')
		.select(
			`
			id,
			title,
			subtitle,
			work_type,
			genre,
			language,
			reading_status,
			needs_review,
			volume_number,
			citation_abbreviation,
			series ( name, abbreviation, include_in_citation ),
			book_authors ( person_id, sort_order, role )
		`
		)
		.is('deleted_at', null);
	if (error) {
		console.error(error);
		return [];
	}

	const peopleMap = new Map(people.map((p) => [p.id, p]));

	const rows = (data ?? []).map((raw) => {
		const r = raw as unknown as RawBookListRow;
		const ser = asArrayOrSingle(r.series)[0] ?? null;
		const workType = parseWorkType(r.work_type);
		const authors_label = authorsLabelForBook(r.book_authors ?? [], peopleMap);

		return {
			id: r.id,
			title: r.title ?? null,
			subtitle: r.subtitle ?? null,
			work_type: workType,
			genre: r.genre ?? null,
			language: (r.language as Language) ?? 'english',
			reading_status: (r.reading_status as ReadingStatus) ?? 'unread',
			needs_review: Boolean(r.needs_review),
			series_abbreviation: effectiveSeriesAbbreviation({
				citation_abbreviation: r.citation_abbreviation,
				series_abbreviation: ser?.abbreviation ?? null
			}),
			series_name: ser?.name ?? null,
			series_include_in_citation: ser?.include_in_citation !== false,
			volume_number: r.volume_number ?? null,
			authors_label,
			...mapPublisherCitationFields(
				r.publisher ?? null,
				r.publisher_location ?? null,
				r.publisher_id ?? null,
				r.publishers
			)
		} satisfies BookListRow;
	});

	rows.sort((a, b) =>
		titleSortKey(a.title, a.language).localeCompare(titleSortKey(b.title, b.language))
	);
	return rows;
}

/**
 * Escape a user-supplied keyword for safe inclusion in a PostgREST `.or()`
 * filter expression. PostgREST treats `,`, `(`, `)`, and `*` as syntax in the
 * filter DSL; `%` is the SQL wildcard we wrap around the term ourselves.
 *
 * The trigram GIN indexes (migration 20260429190000) make `ILIKE '%foo%'`
 * substring scans cheap, so we don't need prefix-only matching.
 */
function escapeForPostgrestOrFilter(q: string): string {
	return q
		.trim()
		.replace(/[\\,()*%]/g, (ch) => '\\' + ch);
}

/**
 * Max `id.in.(…)` length we'll append to a PostgREST `.or()` or pass
 * directly to `.in('id', …)`. Per decision 009 Surprise #1, the cap is the
 * 16KB header limit — each UUID+comma ≈ 37 chars, so ~400 ids fills the
 * budget. 200 gives us plenty of slack alongside the other filter DSL.
 * If we hit this cap, the author filter falls back to a client-side
 * post-fetch prune (cheap at our data scale).
 */
const MAX_IN_LIST = 200;

/** List path — denormalized columns (migration 20260603160000); no nested author/publisher embeds. */
const BOOK_LIST_SELECT = `
				id,
				title,
				subtitle,
				work_type,
				genre,
				language,
				reading_status,
				needs_review,
				volume_number,
				publisher_id,
				author_display,
				publisher_canonical_display,
				publisher_location_display,
				citation_abbreviation,
				series ( name, abbreviation, include_in_citation )
			`;

/** Review queue / legacy paths that still hydrate authors from junction embeds. */
const BOOK_LIST_SELECT_EMBEDDED = `
				id,
				title,
				subtitle,
				work_type,
				genre,
				language,
				reading_status,
				needs_review,
				volume_number,
				publisher,
				publisher_location,
				publisher_id,
				${PUBLISHER_EMBED},
				citation_abbreviation,
				series ( name, abbreviation, include_in_citation ),
				book_authors (
					person_id,
					sort_order,
					role,
					people (
						id,
						first_name,
						last_name,
						middle_name,
						suffix,
						aliases
					)
				)
			`;

export type LoadBookListFilteredOptions = {
	limit?: number;
	offset?: number;
};

export type LoadBookListFilteredResult = {
	books: BookListRow[];
	filteredCount: number;
};

type BookListFilterContext = {
	orClause: string | null;
	/** Book ids to AND-narrow via `.in('id', …)` (author ∩ bible coverage). */
	narrowBookIds: string[] | null;
	narrowFilterClientSide: boolean;
};

function personRowFromRaw(p: RawPerson | null | undefined): PersonRow | null {
	if (!p?.id) return null;
	return {
		id: p.id,
		first_name: p.first_name,
		last_name: p.last_name,
		middle_name: p.middle_name,
		suffix: p.suffix,
		aliases: p.aliases ?? []
	};
}

function peopleMapFromBookListRows(data: unknown[]): Map<string, PersonRow> {
	const map = new Map<string, PersonRow>();
	for (const raw of data) {
		const r = raw as unknown as RawBookListRow;
		for (const ba of r.book_authors ?? []) {
			const embedded = asArrayOrSingle(
				(ba as { people?: RawPerson | RawPerson[] | null }).people
			)[0];
			const row = personRowFromRaw(embedded);
			if (row) map.set(row.id, row);
		}
	}
	return map;
}

function applyBookListFilters(
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	query: any,
	filters: BookListFilters,
	ctx: BookListFilterContext
) {
	let q = query.is('deleted_at', null);
	if (filters.includeUnowned !== true) {
		q = q.eq('owned', true);
	}
	if (filters.genre && filters.genre.length > 0) {
		q = q.in('genre', filters.genre);
	}
	if (filters.series_id && filters.series_id.length > 0) {
		q = q.in('series_id', filters.series_id);
	}
	if (filters.language && filters.language.length > 0) {
		q = q.in('language', filters.language);
	}
	if (filters.reading_status && filters.reading_status.length > 0) {
		q = q.in('reading_status', filters.reading_status);
	}
	if (filters.needs_review === true) {
		q = q.eq('needs_review', true);
	}
	if (
		ctx.narrowBookIds &&
		!ctx.narrowFilterClientSide &&
		ctx.narrowBookIds.length > 0
	) {
		q = q.in('id', ctx.narrowBookIds);
	}
	if (filters.q && filters.q.trim().length > 0) {
		const tsQuery = toLibrarySearchTsQuery(filters.q);
		if (tsQuery) {
			// Omit `type` so PostgREST uses to_tsquery (supports prefix `:*`).
			// websearch/plain match whole tokens only — "piot" missed "Piotrowski".
			q = q.textSearch('search_vector', tsQuery, { config: 'simple' });
		}
	} else if (ctx.orClause) {
		q = q.or(ctx.orClause);
	}
	return q;
}

function mapBookListRowsFromDenorm(
	data: unknown[],
	opts?: { sort?: boolean }
): BookListRow[] {
	const rows = (data ?? []).map((raw) => {
		const r = raw as {
			id: string;
			title: string | null;
			subtitle: string | null;
			work_type: string | null;
			genre: string | null;
			language: string | null;
			reading_status: string | null;
			needs_review: boolean | null;
			volume_number: string | null;
			publisher_id: string | null;
			author_display: string | null;
			publisher_canonical_display: string | null;
			publisher_location_display: string | null;
			citation_abbreviation: string | null;
			series?: RawSeries | RawSeries[] | null;
		};
		const ser = asArrayOrSingle(r.series)[0] ?? null;
		return {
			id: r.id,
			title: r.title ?? null,
			subtitle: r.subtitle ?? null,
			work_type: parseWorkType(r.work_type),
			genre: r.genre ?? null,
			language: (r.language as Language) ?? 'english',
			reading_status: (r.reading_status as ReadingStatus) ?? 'unread',
			needs_review: Boolean(r.needs_review),
			series_abbreviation: effectiveSeriesAbbreviation({
				citation_abbreviation: r.citation_abbreviation,
				series_abbreviation: ser?.abbreviation ?? null
			}),
			series_name: ser?.name ?? null,
			series_include_in_citation: ser?.include_in_citation !== false,
			volume_number: r.volume_number ?? null,
			authors_label: r.author_display ?? null,
			publisher_id: r.publisher_id ?? null,
			publisher_canonical: r.publisher_canonical_display ?? null,
			publisher_effective_location: normalizePublisherLocationOrNull(
				r.publisher_location_display ?? null
			)
		} satisfies BookListRow;
	});
	if (opts?.sort !== false) {
		rows.sort((a, b) =>
			titleSortKey(a.title, a.language).localeCompare(titleSortKey(b.title, b.language))
		);
	}
	return rows;
}

function mapBookListRows(data: unknown[], people: PersonRow[]): BookListRow[] {
	const peopleMap = peopleMapFromBookListRows(data);
	for (const p of people) {
		if (!peopleMap.has(p.id)) peopleMap.set(p.id, p);
	}

	const rows = data.map((raw) => {
		const r = raw as unknown as RawBookListRow;
		const ser = asArrayOrSingle(r.series)[0] ?? null;
		const workType = parseWorkType(r.work_type);
		const authors_label = authorsLabelForBook(r.book_authors ?? [], peopleMap);

		return {
			id: r.id,
			title: r.title ?? null,
			subtitle: r.subtitle ?? null,
			work_type: workType,
			genre: r.genre ?? null,
			language: (r.language as Language) ?? 'english',
			reading_status: (r.reading_status as ReadingStatus) ?? 'unread',
			needs_review: Boolean(r.needs_review),
			series_abbreviation: effectiveSeriesAbbreviation({
				citation_abbreviation: r.citation_abbreviation,
				series_abbreviation: ser?.abbreviation ?? null
			}),
			series_name: ser?.name ?? null,
			series_include_in_citation: ser?.include_in_citation !== false,
			volume_number: r.volume_number ?? null,
			authors_label,
			...mapPublisherCitationFields(
				r.publisher ?? null,
				r.publisher_location ?? null,
				r.publisher_id ?? null,
				r.publishers
			)
		} satisfies BookListRow;
	});

	rows.sort((a, b) =>
		titleSortKey(a.title, a.language).localeCompare(titleSortKey(b.title, b.language))
	);
	return rows;
}

/**
 * Filter-aware book list loader. URL params on `/library` flow through
 * `+page.server.ts` → `BookListFilters` → here. AND between filter types,
 * OR within. `q` runs across title / subtitle (on `books`) and author
 * `last_name` (on `people` via `book_authors`).
 *
 * Strategy for `q` (Session 3):
 *   1. Parallel SELECT on `people` matching `last_name ILIKE '%q%'` → person_ids.
 *   2. Parallel SELECT on `book_authors` for those person_ids → book_ids
 *      contributed by author-match.
 *   3. Single `books` query with `.or('title.ilike.%q%,subtitle.ilike.%q%,id.in.(book_ids))')`.
 *
 * Strategy for `author_id` (Session 5):
 *   - Parallel SELECT on `book_authors WHERE person_id IN (...)` → book_ids.
 *   - If the resolved list is <= MAX_IN_LIST, narrow via `.in('id', bookIds)`
 *     (AND with the rest of the filter set).
 *   - If the list exceeds MAX_IN_LIST, fetch without the author narrow and
 *     prune client-side after hydration (same-module trade-off as the
 *     category filter pre-Session-5).
 *
 * Strategy for `bible_book` (coverage facet):
 *   - SELECT `book_id` from `book_bible_coverage` where `bible_book IN (...)`
 *     and `book_id IS NOT NULL` (essay-only coverage is out of scope for the
 *     book list). Intersect with author book_ids when both facets are set.
 */
async function resolveBookListFilterContext(
	supabase: SupabaseClient,
	filters: BookListFilters
): Promise<BookListFilterContext> {
	const orClause: string | null = null;

	const idSets: string[][] = [];
	let narrowFilterClientSide = false;

	if (filters.author_id && filters.author_id.length > 0) {
		const { data: authorBooks, error: abErr } = await supabase
			.from('book_authors')
			.select('book_id')
			.in('person_id', filters.author_id);
		if (abErr) console.error('[loadBookListFiltered] author facet lookup', abErr);
		const authorBookIds = Array.from(
			new Set((authorBooks ?? []).map((a) => (a as { book_id: string }).book_id))
		);
		if (authorBookIds.length > MAX_IN_LIST) {
			narrowFilterClientSide = true;
		} else {
			idSets.push(authorBookIds);
		}
	}

	if (filters.bible_book && filters.bible_book.length > 0) {
		const { data: coverageRows, error: covErr } = await supabase
			.from('book_bible_coverage')
			.select('book_id')
			.in('bible_book', filters.bible_book)
			.not('book_id', 'is', null);
		if (covErr) console.error('[loadBookListFiltered] bible coverage facet lookup', covErr);
		const coverageBookIds = Array.from(
			new Set(
				(coverageRows ?? [])
					.map((r) => (r as { book_id: string | null }).book_id)
					.filter((id): id is string => typeof id === 'string' && id.length > 0)
			)
		);
		if (coverageBookIds.length > MAX_IN_LIST) {
			narrowFilterClientSide = true;
		} else {
			idSets.push(coverageBookIds);
		}
	}

	let narrowBookIds: string[] | null = null;
	if (idSets.length > 0) {
		narrowBookIds = idSets.reduce((acc, next) => {
			const nextSet = new Set(next);
			return acc.filter((id) => nextSet.has(id));
		});
	}

	return { orClause, narrowBookIds, narrowFilterClientSide };
}

export async function loadBookListFiltered(
	supabase: SupabaseClient,
	people: PersonRow[],
	filters: BookListFilters,
	opts: LoadBookListFilteredOptions = {}
): Promise<LoadBookListFilteredResult> {
	const ctx = await resolveBookListFilterContext(supabase, filters);

	if (
		ctx.narrowBookIds &&
		!ctx.narrowFilterClientSide &&
		ctx.narrowBookIds.length === 0
	) {
		return { books: [], filteredCount: 0 };
	}

	const usePagination =
		opts.limit != null && filters.all !== true && !ctx.narrowFilterClientSide;

	if (!usePagination) {
		const data = await paginateAll<unknown>(([from, to]) => {
			let query = supabase.from('books').select(BOOK_LIST_SELECT);
			query = applyBookListFilters(query, filters, ctx);
			return query.range(from, to);
		}, 'loadBookListFiltered');

		let rows = data.map((raw) => {
			const r = raw as unknown as RawBookListRow;
			return {
				raw: r,
				author_person_ids: (r.book_authors ?? []).map((a) => a.person_id)
			};
		});

		if (ctx.narrowFilterClientSide && filters.author_id && filters.author_id.length > 0) {
			const wanted = new Set(filters.author_id);
			rows = rows.filter((r) =>
				r.author_person_ids.some((pid) => wanted.has(pid))
			);
		}

		if (ctx.narrowFilterClientSide && filters.bible_book && filters.bible_book.length > 0) {
			// Rare path: coverage id list exceeded MAX_IN_LIST. Re-resolve and prune.
			const { data: coverageRows, error: covErr } = await supabase
				.from('book_bible_coverage')
				.select('book_id')
				.in('bible_book', filters.bible_book)
				.not('book_id', 'is', null);
			if (covErr) {
				console.error('[loadBookListFiltered] bible coverage client prune', covErr);
			} else {
				const wanted = new Set(
					(coverageRows ?? [])
						.map((r) => (r as { book_id: string | null }).book_id)
						.filter((id): id is string => typeof id === 'string' && id.length > 0)
				);
				rows = rows.filter((r) => wanted.has((r.raw as { id: string }).id));
			}
		}

		const books = mapBookListRowsFromDenorm(rows.map((r) => r.raw));
		return { books, filteredCount: books.length };
	}

	// Article-stripped order is `books.title_sort_key` (see library_title_sort_key).
	const limit = opts.limit ?? 50;
	const offset = opts.offset ?? 0;
	let query = supabase.from('books').select(BOOK_LIST_SELECT, { count: 'exact' });
	query = applyBookListFilters(query, filters, ctx);
	const { data, error, count } = await query
		.order('title_sort_key', { ascending: true })
		.order('id', { ascending: true })
		.range(offset, offset + limit - 1);
	if (error) {
		console.error('[loadBookListFiltered:page]', error);
		return { books: [], filteredCount: 0 };
	}
	return {
		books: mapBookListRowsFromDenorm(data ?? [], { sort: false }),
		filteredCount: count ?? 0
	};
}

// ---------------------------------------------------------------------------
// Essays (Wave 2 Session 2)
// ---------------------------------------------------------------------------

type AuthorPeopleEmbed = RawPerson & { deleted_at?: string | null };

type AuthorJunctionEmbed = {
	person_id: string;
	role: string;
	sort_order: number;
	people?: AuthorPeopleEmbed | AuthorPeopleEmbed[] | null;
};

function assignmentFromEmbeddedAuthor(a: AuthorJunctionEmbed): BookAuthorAssignment {
	const embedded = asArrayOrSingle(a.people)[0] ?? null;
	const person =
		embedded && !embedded.deleted_at ? personRowFromRaw(embedded) : null;
	const map = new Map<string, PersonRow>();
	if (person) map.set(person.id, person);
	return bookAuthorAssignmentFromJunction(a, map);
}

const AUTHOR_PEOPLE_EMBED = `
	people ( id, first_name, last_name, middle_name, suffix, aliases, deleted_at )
`;

type RawEssayRow = {
	id: string;
	essay_title: string;
	page_start: string | null;
	page_end: string | null;
	citation_guidance?: string | null;
	citation_guidance_note?: string | null;
	created_at: string;
	essay_authors: AuthorJunctionEmbed[] | null;
};

/** Live essays for a parent book, with hydrated article-level authors. */
export async function loadEssaysForBook(
	supabase: SupabaseClient,
	bookId: string
): Promise<EssayRow[]> {
	const { data, error } = await supabase
		.from('essays')
		.select(
			`
			id,
			essay_title,
			page_start,
			page_end,
			citation_guidance,
			citation_guidance_note,
			created_at,
			essay_authors ( person_id, role, sort_order, ${AUTHOR_PEOPLE_EMBED} )
		`
		)
		.eq('parent_book_id', bookId)
		.is('deleted_at', null)
		.order('page_start', { ascending: true, nullsFirst: false })
		.order('created_at', { ascending: true });

	if (error) {
		console.error('[loadEssaysForBook]', error);
		return [];
	}

	return (data ?? [])
		.map((raw) => {
			const r = raw as unknown as RawEssayRow;
			const credits: BookAuthorAssignment[] = (r.essay_authors ?? [])
				.slice()
				.sort((a, b) => a.sort_order - b.sort_order)
				.map((a) => assignmentFromEmbeddedAuthor(a));
			const authors = credits.filter((a) => a.role !== 'translator');
			const translators = credits.filter((a) => a.role === 'translator');
			return {
				id: r.id,
				essay_title: r.essay_title,
				page_start: r.page_start,
				page_end: r.page_end,
				authors,
				translators,
				citation_guidance: parseCitationGuidance(r.citation_guidance),
				citation_guidance_note: citationGuidanceNote(r.citation_guidance_note),
				created_at: r.created_at
			} satisfies EssayRow;
		})
		.sort((a, b) => {
			const pages = comparePageLabels(a.page_start, b.page_start);
			if (pages !== 0) return pages;
			return a.created_at.localeCompare(b.created_at);
		});
}

/** Cap parallel essay hits so keyword search stays cheap beside book FTS. */
export const ESSAY_SEARCH_HIT_LIMIT = 20;

type EssaySearchParentEmbed = {
	title: string | null;
	citation_guidance?: string | null;
	citation_guidance_note?: string | null;
};

type RawEssaySearchRow = {
	id: string;
	essay_title: string;
	parent_book_id: string;
	page_start: string | null;
	page_end: string | null;
	citation_guidance?: string | null;
	citation_guidance_note?: string | null;
	books: EssaySearchParentEmbed | EssaySearchParentEmbed[] | null;
	essay_authors:
		| {
				sort_order: number;
				role?: string | null;
				people: {
					first_name: string | null;
					middle_name: string | null;
					last_name: string | null;
					suffix: string | null;
				} | null;
		  }[]
		| null;
};

const ESSAY_SEARCH_SELECT = `
	id,
	essay_title,
	parent_book_id,
	page_start,
	page_end,
	citation_guidance,
	citation_guidance_note,
	books!essays_parent_book_id_fkey ( title, citation_guidance, citation_guidance_note ),
	essay_authors (
		sort_order,
		role,
		people ( first_name, middle_name, last_name, suffix )
	)
`;

/** Inner-join parent book so unowned stubs drop out of essay search ([101]). */
const ESSAY_SEARCH_SELECT_OWNED = `
	id,
	essay_title,
	parent_book_id,
	page_start,
	page_end,
	citation_guidance,
	citation_guidance_note,
	books!essays_parent_book_id_fkey!inner ( title, owned, deleted_at, citation_guidance, citation_guidance_note ),
	essay_authors (
		sort_order,
		role,
		people ( first_name, middle_name, last_name, suffix )
	)
`;

function ilikeContainsPattern(q: string): string {
	// Strip LIKE metacharacters from user input; we wrap with % ourselves.
	return `%${q.trim().replace(/[%_\\]/g, '')}%`;
}

function authorsLabelFromEssaySearchEmbed(
	authors: RawEssaySearchRow['essay_authors']
): string | null {
	if (!authors || authors.length === 0) return null;
	const labelFor = (a: NonNullable<RawEssaySearchRow['essay_authors']>[number]): string | null => {
		const p = a.people;
		if (!p) return null;
		const last = (p.last_name ?? '').trim();
		if (!last) return null;
		const first = (p.first_name ?? '').trim();
		const middle = (p.middle_name ?? '').trim();
		const middleInitial = middle ? `${middle.charAt(0)}.` : '';
		const parts = [first, middleInitial, last, (p.suffix ?? '').trim()].filter((s) => s.length > 0);
		return parts.join(' ');
	};
	const sorted = authors.slice().sort((a, b) => a.sort_order - b.sort_order);
	const authorLabels = sorted
		.filter((a) => a.role !== 'translator')
		.map(labelFor)
		.filter((s): s is string => Boolean(s && s.trim()));
	const translatorLabels = sorted
		.filter((a) => a.role === 'translator')
		.map(labelFor)
		.filter((s): s is string => Boolean(s && s.trim()));
	return essayCreditsLabel(authorLabels, translatorLabels);
}

function mapEssaySearchRow(raw: RawEssaySearchRow): EssaySearchHit {
	const parent = Array.isArray(raw.books) ? raw.books[0] : raw.books;
	const ownGuidance = parseCitationGuidance(raw.citation_guidance);
	return {
		id: raw.id,
		essay_title: raw.essay_title,
		parent_book_id: raw.parent_book_id,
		parent_book_title: parent?.title ?? null,
		authors_label: authorsLabelFromEssaySearchEmbed(raw.essay_authors),
		page_start: raw.page_start,
		page_end: raw.page_end,
		citation_guidance: effectiveCitationGuidance(ownGuidance, parent?.citation_guidance),
		citation_guidance_note: ownGuidance
			? citationGuidanceNote(raw.citation_guidance_note)
			: citationGuidanceNote(parent?.citation_guidance_note)
	};
}

/**
 * Parallel essay discovery for `/library` keyword search. Does **not** touch
 * `books.search_vector` — call only when `q` is non-empty. Matches essay title
 * and essay-author last name; returns at most `ESSAY_SEARCH_HIT_LIMIT` rows.
 */
export async function loadEssaySearchHits(
	supabase: SupabaseClient,
	qRaw: string,
	opts: { limit?: number; includeUnowned?: boolean } = {}
): Promise<EssaySearchHit[]> {
	const q = qRaw.trim();
	if (!q) return [];
	const limit = opts.limit ?? ESSAY_SEARCH_HIT_LIMIT;
	const pattern = ilikeContainsPattern(q);
	const includeUnowned = opts.includeUnowned === true;
	const select = includeUnowned ? ESSAY_SEARCH_SELECT : ESSAY_SEARCH_SELECT_OWNED;

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	let titleQuery: any = supabase
		.from('essays')
		.select(select)
		.is('deleted_at', null)
		.ilike('essay_title', pattern)
		.limit(limit);
	if (!includeUnowned) {
		titleQuery = titleQuery.is('books.deleted_at', null).eq('books.owned', true);
	}

	const [titleRes, peopleRes] = await Promise.all([
		titleQuery,
		supabase
			.from('people')
			.select('id')
			.is('deleted_at', null)
			.ilike('last_name', pattern)
			.limit(MAX_IN_LIST)
	]);

	if (titleRes.error) console.error('[loadEssaySearchHits] title', titleRes.error);
	if (peopleRes.error) console.error('[loadEssaySearchHits] people', peopleRes.error);

	const byId = new Map<string, EssaySearchHit>();
	for (const raw of titleRes.data ?? []) {
		const hit = mapEssaySearchRow(raw as unknown as RawEssaySearchRow);
		byId.set(hit.id, hit);
	}

	const personIds = (peopleRes.data ?? []).map((p) => (p as { id: string }).id);
	if (personIds.length > 0 && byId.size < limit) {
		const { data: junctions, error: jErr } = await supabase
			.from('essay_authors')
			.select('essay_id')
			.in('person_id', personIds);
		if (jErr) console.error('[loadEssaySearchHits] essay_authors', jErr);

		const essayIds = Array.from(
			new Set((junctions ?? []).map((j) => (j as { essay_id: string }).essay_id))
		)
			.filter((id) => !byId.has(id))
			.slice(0, MAX_IN_LIST);

		if (essayIds.length > 0) {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			let authorQuery: any = supabase
				.from('essays')
				.select(select)
				.is('deleted_at', null)
				.in('id', essayIds)
				.limit(limit - byId.size);
			if (!includeUnowned) {
				authorQuery = authorQuery.is('books.deleted_at', null).eq('books.owned', true);
			}
			const { data: authorEssays, error: aErr } = await authorQuery;
			if (aErr) console.error('[loadEssaySearchHits] author essays', aErr);
			for (const raw of authorEssays ?? []) {
				const hit = mapEssaySearchRow(raw as unknown as RawEssaySearchRow);
				if (!byId.has(hit.id)) byId.set(hit.id, hit);
			}
		}
	}

	return Array.from(byId.values()).slice(0, limit);
}

async function fetchLiveBookCount(
	supabase: SupabaseClient,
	needsReviewOnly: boolean,
	opts: { includeUnowned?: boolean } = {}
): Promise<number | null> {
	// Prefer exact: PostgREST `estimated` exacts only up to db-max-rows (1000), then
	// may silently stick near that threshold when the planner underestimates — wrong for
	// a ~1k+ owned corpus on the dashboard / list "N books" header.
	let q = supabase
		.from('books')
		.select('id', { count: 'exact', head: true })
		.is('deleted_at', null);
	if (opts.includeUnowned !== true) {
		q = q.eq('owned', true);
	}
	if (needsReviewOnly) q = q.eq('needs_review', true);
	const { count, error } = await q;
	if (error) {
		console.error('[fetchLiveBookCount]', error);
		return null;
	}
	return count ?? 0;
}

/**
 * Cheap unfiltered count via `head: true` — drives the "Showing N of M"
 * indicator on the list page header. Defaults to owned-only ([101]).
 */
export async function countLiveBooks(
	supabase: SupabaseClient,
	opts: { includeUnowned?: boolean } = {}
): Promise<number> {
	return (await fetchLiveBookCount(supabase, false, opts)) ?? 0;
}

/** Live owned books with `needs_review = true` — dashboard tile. `null` if query failed. */
export async function countBooksNeedingReview(
	supabase: SupabaseClient
): Promise<number | null> {
	return fetchLiveBookCount(supabase, true);
}

export type BibleBookListRow = { name: string; testament: 'OT' | 'NT' | 'AP' };

export async function loadBibleBookList(supabase: SupabaseClient): Promise<BibleBookListRow[]> {
	const { data, error } = await supabase
		.from('bible_books')
		.select('name, testament, sort_order')
		.order('sort_order', { ascending: true });
	if (error) {
		console.error(error);
		return [];
	}
	return (data ?? []).map((r) => {
		const testament = (r as { testament: string }).testament;
		return {
			name: (r as { name: string }).name,
			testament: testament === 'NT' || testament === 'AP' ? testament : 'OT'
		};
	});
}

/** Shared deps for `/library/books/new`, `/library/add`, etc. */
export async function loadBookFormPageData(
	supabase: SupabaseClient,
	opts?: { people?: PersonRow[]; series?: SeriesRow[]; publishers?: PublisherRow[] }
) {
	const [people, series, publishers] = await Promise.all([
		opts?.people != null ? Promise.resolve(opts.people) : loadPeople(supabase),
		opts?.series != null ? Promise.resolve(opts.series) : loadSeries(supabase),
		opts?.publishers != null ? Promise.resolve(opts.publishers) : loadPublishers(supabase)
	]);
	const [personBookCounts, bibleBooks] = await Promise.all([
		loadPersonBookCounts(supabase),
		loadBibleBookList(supabase)
	]);
	return {
		people,
		series,
		publishers,
		personBookCounts: Object.fromEntries(personBookCounts),
		bibleBooks
	};
}

type RawBookDetail = {
	id: string;
	title: string | null;
	subtitle: string | null;
	publisher: string | null;
	publisher_location: string | null;
	publisher_id: string | null;
	reprint_publisher_id: string | null;
	year: number | null;
	edition: string | null;
	total_volumes: number | null;
	original_year: number | null;
	reprint_publisher: string | null;
	reprint_location: string | null;
	reprint_year: number | null;
	series_id: string | null;
	volume_number: string | null;
	copy_count: number | null;
	owned: boolean | null;
	genre: string | null;
	work_type: string | null;
	language: string;
	isbn: string | null;
	barcode: string | null;
	shelving_location: string | null;
	reading_status: string;
	borrowed_to: string | null;
	personal_notes: string | null;
	rating: number | null;
	needs_review: boolean;
	needs_review_note: string | null;
	no_attributed_author: boolean | null;
	page_count: number | null;
	citation_abbreviation: string | null;
	citation_guidance?: string | null;
	citation_guidance_note?: string | null;
	deleted_at: string | null;
	created_at: string;
	updated_at: string;
	series: {
		id: string;
		name: string;
		abbreviation: string | null;
		include_in_citation?: boolean | null;
		parent_series_name?: string | null;
		parent_series_abbreviation?: string | null;
		parent_series_numbers?: string | null;
	} | null;
	publishers: RawPublisherRow | RawPublisherRow[] | null;
	book_authors: AuthorJunctionEmbed[] | null;
};

const BOOK_DETAIL_SELECT = `
			id,
			title,
			subtitle,
			publisher,
			publisher_location,
			publisher_id,
			reprint_publisher_id,
			year,
			edition,
			total_volumes,
			original_year,
			reprint_publisher,
			reprint_location,
			reprint_year,
			series_id,
			volume_number,
			copy_count,
			owned,
			work_type,
			genre,
			language,
			isbn,
			barcode,
			shelving_location,
			reading_status,
			borrowed_to,
			personal_notes,
			rating,
			needs_review,
			needs_review_note,
			no_attributed_author,
			page_count,
			citation_abbreviation,
			citation_guidance,
			citation_guidance_note,
			deleted_at,
			created_at,
			updated_at,
			${PUBLISHER_EMBED},
			series ( id, name, abbreviation, include_in_citation, parent_series_name, parent_series_abbreviation, parent_series_numbers ),
			book_authors ( person_id, role, sort_order, ${AUTHOR_PEOPLE_EMBED} )
`;

function mapBookDetailRow(data: unknown): BookDetail | null {
	const r = data as unknown as RawBookDetail;
	if (r.deleted_at) return null;

	const authors: BookAuthorAssignment[] = (r.book_authors ?? [])
		.slice()
		.sort((a, b) => a.sort_order - b.sort_order)
		.map((a) => assignmentFromEmbeddedAuthor(a));

	const pubFields = mapPublisherCitationFields(
		r.publisher ?? null,
		r.publisher_location ?? null,
		r.publisher_id ?? null,
		r.publishers
	);

	return {
		id: r.id,
		title: r.title ?? null,
		subtitle: r.subtitle ?? null,
		publisher: r.publisher ?? null,
		publisher_location: normalizePublisherLocationOrNull(r.publisher_location ?? null),
		publisher_id: pubFields.publisher_id,
		reprint_publisher_id: r.reprint_publisher_id ?? null,
		publisher_canonical: pubFields.publisher_canonical,
		publisher_effective_location: pubFields.publisher_effective_location,
		year: r.year ?? null,
		edition: r.edition ?? null,
		total_volumes: r.total_volumes ?? null,
		original_year: r.original_year ?? null,
		reprint_publisher: r.reprint_publisher ?? null,
		reprint_location: normalizePublisherLocationOrNull(r.reprint_location ?? null),
		reprint_year: r.reprint_year ?? null,
		series_id: r.series_id ?? null,
		series_name: r.series?.name ?? null,
		series_abbreviation: effectiveSeriesAbbreviation({
			citation_abbreviation: r.citation_abbreviation,
			series_abbreviation: r.series?.abbreviation ?? null
		}),
		series_include_in_citation: r.series?.include_in_citation !== false,
		parent_series_name: r.series?.parent_series_name ?? null,
		parent_series_abbreviation: r.series?.parent_series_abbreviation ?? null,
		parent_series_numbers: r.series?.parent_series_numbers ?? null,
		citation_abbreviation: r.citation_abbreviation?.trim() ? r.citation_abbreviation.trim() : null,
		volume_number: r.volume_number ?? null,
		copy_count: r.copy_count != null && r.copy_count >= 1 ? r.copy_count : 1,
		owned: r.owned !== false,
		genre: r.genre ?? null,
		work_type: parseWorkType(r.work_type),
		language: (r.language as Language) ?? 'english',
		isbn: r.isbn ?? null,
		barcode: r.barcode ?? null,
		shelving_location: r.shelving_location ?? null,
		reading_status: (r.reading_status as ReadingStatus) ?? 'unread',
		borrowed_to: r.borrowed_to ?? null,
		personal_notes: r.personal_notes ?? null,
		rating: r.rating ?? null,
		needs_review: Boolean(r.needs_review),
		needs_review_note: r.needs_review_note ?? null,
		no_attributed_author: Boolean(r.no_attributed_author),
		page_count: r.page_count ?? null,
		citation_guidance: parseCitationGuidance(r.citation_guidance),
		citation_guidance_note: citationGuidanceNote(r.citation_guidance_note),
		authors,
		created_at: r.created_at,
		updated_at: r.updated_at
	};
}

export async function loadBookDetail(
	supabase: SupabaseClient,
	id: string
): Promise<BookDetail | null> {
	const { data, error } = await supabase
		.from('books')
		.select(BOOK_DETAIL_SELECT)
		.eq('id', id)
		.maybeSingle();

	if (error) {
		console.error(error);
		return null;
	}
	if (!data) return null;
	return mapBookDetailRow(data);
}

/** One query per 200 ids. Author names come from the `book_authors → people` embed. */
export async function loadBooksByIds(
	supabase: SupabaseClient,
	ids: string[]
): Promise<BookDetail[]> {
	const unique = [...new Set(ids.filter((id) => id.length > 0))];
	if (unique.length === 0) return [];
	const out: BookDetail[] = [];
	for (let i = 0; i < unique.length; i += 200) {
		const slice = unique.slice(i, i + 200);
		const { data, error } = await supabase.from('books').select(BOOK_DETAIL_SELECT).in('id', slice);
		if (error) {
			console.error('[loadBooksByIds]', error);
			continue;
		}
		for (const raw of data ?? []) {
			const mapped = mapBookDetailRow(raw);
			if (mapped) out.push(mapped);
		}
	}
	return out;
}

const SERIES_SIBLING_CAP = 20;
const AUTHOR_SHELF_CAP = 8;

/**
 * Other owned books in the same series (excludes current). Empty when no
 * `seriesId`. Sorted by volume then title ([156]).
 */
export async function loadSeriesSiblingBooks(
	supabase: SupabaseClient,
	seriesId: string | null | undefined,
	excludeBookId: string
): Promise<BookSiblingRow[]> {
	if (!seriesId) return [];
	const { data, error } = await supabase
		.from('books')
		.select('id, title, volume_number, year')
		.eq('series_id', seriesId)
		.neq('id', excludeBookId)
		.is('deleted_at', null)
		.eq('owned', true)
		.limit(SERIES_SIBLING_CAP);
	if (error) {
		console.error('[loadSeriesSiblingBooks]', error);
		return [];
	}
	const rows: BookSiblingRow[] = (data ?? []).map((r) => ({
		id: (r as { id: string }).id,
		title: (r as { title: string | null }).title ?? null,
		volume_number: (r as { volume_number: string | null }).volume_number ?? null,
		year: (r as { year: number | null }).year ?? null
	}));
	rows.sort(compareSiblingBooks);
	return rows;
}

/**
 * Other owned books sharing primary author/editor person ids. Cap 8 + hasMore
 * ([156]). Skip when `personIds` is empty.
 */
export async function loadAlsoByAuthorBooks(
	supabase: SupabaseClient,
	personIds: string[],
	excludeBookId: string
): Promise<AlsoByAuthorShelf> {
	const empty: AlsoByAuthorShelf = {
		books: [],
		hasMore: false,
		primaryPersonId: null
	};
	const unique = [...new Set(personIds.filter(Boolean))];
	if (unique.length === 0) return empty;

	const primaryPersonId = unique[0] ?? null;

	const { data: junctions, error: jErr } = await supabase
		.from('book_authors')
		.select('book_id')
		.in('person_id', unique)
		.neq('book_id', excludeBookId);
	if (jErr) {
		console.error('[loadAlsoByAuthorBooks] junctions', jErr);
		return { ...empty, primaryPersonId };
	}

	const bookIds = [
		...new Set(
			(junctions ?? [])
				.map((r) => (r as { book_id: string | null }).book_id)
				.filter((id): id is string => Boolean(id) && id !== excludeBookId)
		)
	];
	if (bookIds.length === 0) return { ...empty, primaryPersonId };

	const fetchLimit = AUTHOR_SHELF_CAP + 1;
	const { data, error } = await supabase
		.from('books')
		.select('id, title, year, author_display')
		.in('id', bookIds)
		.is('deleted_at', null)
		.eq('owned', true)
		.order('title', { ascending: true })
		.limit(fetchLimit);
	if (error) {
		console.error('[loadAlsoByAuthorBooks] books', error);
		return { ...empty, primaryPersonId };
	}

	const mapped: BookAuthorShelfRow[] = (data ?? []).map((r) => ({
		id: (r as { id: string }).id,
		title: (r as { title: string | null }).title ?? null,
		year: (r as { year: number | null }).year ?? null,
		authors_label: (r as { author_display: string | null }).author_display ?? null
	}));
	const hasMore = mapped.length > AUTHOR_SHELF_CAP;
	return {
		books: mapped.slice(0, AUTHOR_SHELF_CAP),
		hasMore,
		primaryPersonId
	};
}

// ---------------------------------------------------------------------------
// Review queue (Session 5.5)
// ---------------------------------------------------------------------------

type RawReviewCard = RawBookListRow & {
	year: number | null;
	edition: string | null;
	total_volumes: number | null;
	original_year: number | null;
	reprint_publisher: string | null;
	reprint_location: string | null;
	reprint_year: number | null;
	needs_review_note: string | null;
	isbn: string | null;
	no_attributed_author: boolean | null;
	import_match_type: string | null;
};

async function countRowsByBookId(
	supabase: SupabaseClient,
	table: 'book_topics' | 'scripture_references',
	bookIds: string[]
): Promise<Map<string, number>> {
	const out = new Map<string, number>();
	if (bookIds.length === 0) return out;
	const { data, error } = await supabase
		.from(table)
		.select('book_id')
		.in('book_id', bookIds)
		.is('deleted_at', null);
	if (error) {
		console.error(`[countRowsByBookId ${table}]`, error);
		return out;
	}
	for (const row of data ?? []) {
		const id = (row as { book_id: string | null }).book_id;
		if (!id) continue;
		out.set(id, (out.get(id) ?? 0) + 1);
	}
	return out;
}

/**
 * Filter-aware loader for `/library/review`. Forces `needs_review = true`
 * (the queue's invariant) and supports two extra filters that don't exist on
 * the regular list page:
 *
 * - `subject_blank: true` → `genre IS NULL` (the no-subject 1,047-row chunk)
 * - `import_match_type: [...]` → OL provenance slice (Pass 1 backfill)
 *
 * `excludeIds` is the client-side skipped-this-session set, threaded through
 * the `queue/+server.ts` refetch endpoint when the local card stack runs low.
 *
 * Returns up to `limit` cards ordered by `id` for a stable cursor — natural
 * randomness from UUIDs is fine; we don't need title-sort here, the user is
 * draining the queue not browsing it.
 */
type ReviewQueueQuery = {
	is(column: string, value: null): ReviewQueueQuery;
	eq(column: string, value: unknown): ReviewQueueQuery;
	in(column: string, values: string[]): ReviewQueueQuery;
	not(column: string, operator: string, value: unknown): ReviewQueueQuery;
	ilike(column: string, pattern: string): ReviewQueueQuery;
	or(filters: string, options?: { foreignTable?: string }): ReviewQueueQuery;
};

/**
 * Narrow structural view of the PostgREST builder used by `loadReviewQueue`.
 * The concrete `PostgrestFilterBuilder` generics blow up TS inference when
 * threaded through `applyReviewQueueFilters<T>` ("type instantiation is
 * excessively deep"), so the loader casts to this minimal chainable shape —
 * rows are re-cast to `RawReviewCard` downstream anyway.
 */
type ReviewCardQueryBuilder = {
	is(column: string, value: null): ReviewCardQueryBuilder;
	eq(column: string, value: unknown): ReviewCardQueryBuilder;
	in(column: string, values: string[]): ReviewCardQueryBuilder;
	not(column: string, operator: string, value: unknown): ReviewCardQueryBuilder;
	ilike(column: string, pattern: string): ReviewCardQueryBuilder;
	or(filters: string, options?: { foreignTable?: string }): ReviewCardQueryBuilder;
	gt(column: string, value: string): ReviewCardQueryBuilder;
	lte(column: string, value: string): ReviewCardQueryBuilder;
	order(column: string, opts: { ascending: boolean }): ReviewCardQueryBuilder;
	limit(n: number): PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>;
};

/**
 * Common review-queue filter chain shared by the card loader and the count
 * queries. Pins `needs_review = true` + soft-delete, then applies slice, deck
 * (`missing` / `shelf` / `isbn_blank` / `proposal`), and list filters. The
 * `proposal` embed filters assume the caller's select string includes
 * `book_metadata_proposals!inner ( id )` when `filters.proposal` is set.
 */
function applyReviewQueueFilters<T extends ReviewQueueQuery>(
	queryIn: T,
	filters: ReviewQueueFilters
): T {
	let query: ReviewQueueQuery = queryIn
		.is('deleted_at', null)
		.eq('needs_review', true)
		.eq('owned', true);

	query = applyReviewSliceGenreFilter(query, filters.slice);
	query = applyReviewDeckFilters(query, filters);

	if (filters.subject_blank === true) {
		query = query.is('genre', null);
	}
	if (filters.genre && filters.genre.length > 0) {
		query = query.in('genre', filters.genre);
	}
	if (filters.series_id && filters.series_id.length > 0) {
		query = query.in('series_id', filters.series_id);
	}
	if (filters.language && filters.language.length > 0) {
		query = query.in('language', filters.language);
	}
	if (filters.reading_status && filters.reading_status.length > 0) {
		query = query.in('reading_status', filters.reading_status);
	}
	if (filters.import_match_type && filters.import_match_type.length > 0) {
		query = query.in('import_match_type', filters.import_match_type);
	}
	if (filters.proposal === 'pending') {
		query = query
			.eq('book_metadata_proposals.status', 'pending')
			.is('book_metadata_proposals.deleted_at', null);
	}
	return query as T;
}

const REVIEW_CARD_SELECT = `
	id,
	title,
	subtitle,
	work_type,
	genre,
	reading_status,
	needs_review,
	needs_review_note,
	no_attributed_author,
	volume_number,
	year,
	publisher,
	publisher_location,
	publisher_id,
	${PUBLISHER_EMBED},
	edition,
	total_volumes,
	original_year,
	reprint_publisher,
	reprint_location,
	reprint_year,
	language,
	isbn,
	import_match_type,
	citation_abbreviation,
	series ( name, abbreviation, include_in_citation ),
	book_authors ( person_id, sort_order, role )
`;

export async function loadReviewQueue(
	supabase: SupabaseClient,
	people: PersonRow[],
	filters: ReviewQueueFilters,
	opts: { limit: number; excludeIds: string[]; shufflePivot?: string | null }
): Promise<ReviewCard[]> {
	const select =
		filters.proposal === 'pending'
			? `${REVIEW_CARD_SELECT}, book_metadata_proposals!inner ( id )`
			: REVIEW_CARD_SELECT;

	const buildQuery = (): ReviewCardQueryBuilder => {
		const base = supabase.from('books').select(select) as unknown as ReviewCardQueryBuilder;
		let query = applyReviewQueueFilters(base, filters);
		if (opts.excludeIds.length > 0) {
			query = query.not('id', 'in', `(${opts.excludeIds.join(',')})`);
		}
		return query;
	};

	// Shuffle: UUIDs are uniform, so a random pivot + wrap-around gives a
	// random window without a COUNT round-trip or OFFSET scan.
	const pivot = opts.shufflePivot ?? null;

	let firstQuery = buildQuery();
	if (pivot) firstQuery = firstQuery.gt('id', pivot);
	const { data: firstData, error } = await firstQuery
		.order('id', { ascending: true })
		.limit(opts.limit);
	if (error) {
		console.error('[loadReviewQueue]', error);
		return [];
	}

	let rows = firstData ?? [];
	if (pivot && rows.length < opts.limit) {
		const { data: wrapData, error: wrapError } = await buildQuery()
			.lte('id', pivot)
			.order('id', { ascending: true })
			.limit(opts.limit - rows.length);
		if (wrapError) {
			console.error('[loadReviewQueue wrap]', wrapError);
		} else {
			rows = [...rows, ...(wrapData ?? [])];
		}
	}
	const data = rows;

	const peopleMap = new Map(people.map((p) => [p.id, p]));
	const bookIds = (data ?? []).map((raw) => (raw as unknown as RawReviewCard).id);

	const [topicsByBook, refsByBook, proposalsByBook] = await Promise.all([
		countRowsByBookId(supabase, 'book_topics', bookIds),
		countRowsByBookId(supabase, 'scripture_references', bookIds),
		loadPendingProposalsByBookId(supabase, bookIds)
	]);

	return (data ?? []).map((raw) => {
		const r = raw as unknown as RawReviewCard;
		const ser = asArrayOrSingle(r.series)[0] ?? null;
		const junctionRows = (r.book_authors ?? []).slice().sort((a, b) => a.sort_order - b.sort_order);
		const authors: BookAuthorAssignment[] = junctionRows.map((a) =>
			bookAuthorAssignmentFromJunction(a, peopleMap)
		);
		const workType = parseWorkType(r.work_type);
		const authors_label = authorsLabelForBook(r.book_authors ?? [], peopleMap);

		const pubFields = mapPublisherCitationFields(
			r.publisher ?? null,
			r.publisher_location ?? null,
			r.publisher_id ?? null,
			r.publishers
		);

		const rawProposal = proposalsByBook.get(r.id) ?? null;
		const proposal = rawProposal
			? filterProposalForBook(rawProposal, {
					genre: r.genre ?? null,
					year: r.year ?? null,
					publisher: r.publisher ?? null,
					publisher_id: r.publisher_id ?? null,
					publisher_location: r.publisher_location ?? null,
					publisher_effective_location: pubFields.publisher_effective_location
				})
			: null;

		return {
			id: r.id,
			title: r.title ?? null,
			subtitle: r.subtitle ?? null,
			work_type: workType,
			genre: r.genre ?? null,
			language: (r.language as Language) ?? 'english',
			reading_status: (r.reading_status as ReadingStatus) ?? 'unread',
			needs_review: Boolean(r.needs_review),
			series_abbreviation: effectiveSeriesAbbreviation({
				citation_abbreviation: r.citation_abbreviation,
				series_abbreviation: ser?.abbreviation ?? null
			}),
			series_name: ser?.name ?? null,
			series_include_in_citation: ser?.include_in_citation !== false,
			volume_number: r.volume_number ?? null,
			authors_label,
			...pubFields,
			year: r.year ?? null,
			publisher: r.publisher ?? null,
			publisher_location: normalizePublisherLocationOrNull(r.publisher_location ?? null),
			edition: r.edition ?? null,
			total_volumes: r.total_volumes ?? null,
			original_year: r.original_year ?? null,
			reprint_publisher: r.reprint_publisher ?? null,
			reprint_location: normalizePublisherLocationOrNull(r.reprint_location ?? null),
			reprint_year: r.reprint_year ?? null,
			needs_review_note: r.needs_review_note ?? null,
			isbn: r.isbn ?? null,
			no_attributed_author: Boolean(r.no_attributed_author),
			import_match_type: (r.import_match_type as ImportMatchType | null) ?? null,
			authors,
			topics_count: topicsByBook.get(r.id) ?? 0,
			scripture_refs_count: refsByBook.get(r.id) ?? 0,
			proposal
		} satisfies ReviewCard;
	});
}

/** Pending AI research proposals for the current card batch (≤ page size ids). */
async function loadPendingProposalsByBookId(
	supabase: SupabaseClient,
	bookIds: string[]
): Promise<Map<string, ReviewProposal>> {
	const out = new Map<string, ReviewProposal>();
	if (bookIds.length === 0) return out;
	const { data, error } = await supabase
		.from('book_metadata_proposals')
		.select('id, book_id, source, fields')
		.in('book_id', bookIds)
		.eq('status', 'pending')
		.is('deleted_at', null);
	if (error) {
		console.error('[loadPendingProposalsByBookId]', error);
		return out;
	}
	for (const row of data ?? []) {
		const r = row as {
			id: string;
			book_id: string;
			source: string;
			fields: ReviewProposal['fields'] | null;
		};
		out.set(r.book_id, { id: r.id, source: r.source, fields: r.fields ?? {} });
	}
	return out;
}

/**
 * Cheap unfiltered remaining-count for the review queue. Mirrors the same
 * filter set as `loadReviewQueue` (minus `excludeIds` — the counter shows
 * total remaining for THIS slice, not total minus skipped). Drives the
 * "X left" header counter.
 */
export async function countReviewQueue(
	supabase: SupabaseClient,
	filters: ReviewQueueFilters
): Promise<number> {
	const select =
		filters.proposal === 'pending' ? 'id, book_metadata_proposals!inner ( id )' : '*';
	// Same structural cast as `loadReviewQueue` — the concrete builder generics
	// are too deep for TS through the shared filter helper.
	type CountQueryBuilder = ReviewQueueQuery &
		PromiseLike<{ count: number | null; error: { message: string } | null }>;
	const base = supabase
		.from('books')
		.select(select, { count: 'exact', head: true }) as unknown as CountQueryBuilder;
	const query = applyReviewQueueFilters(base, filters);

	const { count, error } = await query;
	if (error) {
		console.error('[countReviewQueue]', error);
		return 0;
	}
	return count ?? 0;
}

/**
 * Live per-deck counts for the `/library/review` deck picker. Each deck's
 * filters get the same away-from-shelf default the page applies (`shelf`
 * defaults to `exclude` unless the deck routes on it), so picker counts and
 * the in-deck "N left" counter always agree.
 */
export async function countReviewDecks(
	supabase: SupabaseClient
): Promise<Record<ReviewDeckKey, number>> {
	const counts = await Promise.all(
		REVIEW_DECKS.map((deck) =>
			countReviewQueue(supabase, {
				...deck.filters,
				shelf: deck.filters.shelf ?? 'exclude'
			})
		)
	);
	const out = {} as Record<ReviewDeckKey, number>;
	REVIEW_DECKS.forEach((deck, i) => {
		out[deck.key] = counts[i];
	});
	return out;
}

/**
 * Compact display for list views: "First Last" (with middle initial if any).
 * Example: "Richard Bauckham", "F. F. Bruce", "John T. McNeill".
 *
 * Long form (`personDisplayLong`) is for citation-shaped detail views and
 * picker labels — full first + middle + last + suffix.
 */
export function personDisplayShort(p: PersonRow): string {
	const first = (p.first_name ?? '').trim();
	const middle = (p.middle_name ?? '').trim();
	const middleInitial = middle ? `${middle.charAt(0)}.` : '';
	const parts = [first, middleInitial, p.last_name, (p.suffix ?? '').trim()].filter((s) => s.length > 0);
	return parts.join(' ');
}

// ---------------------------------------------------------------------------
// Scripture references
// ---------------------------------------------------------------------------

type RawScriptureRefRow = {
	id: string;
	book_id: string | null;
	essay_id: string | null;
	bible_book: string;
	chapter_start: number | null;
	verse_start: number | null;
	chapter_end: number | null;
	verse_end: number | null;
	page_start: string;
	page_end: string | null;
	confidence_score: number | null;
	needs_review: boolean;
	review_note: string | null;
	source_image_url: string | null;
	created_at: string;
};

/**
 * Canon bible_book names in Protestant order — no DB round-trip on `/library/*` layout navigations.
 * Scripture index and search-passage use `getBibleBookNames({ includeApocrypha: true })`.
 */
export async function loadBibleBookNames(_supabase?: SupabaseClient): Promise<string[]> {
	return getBibleBookNames();
}

/**
 * Load all live scripture_references for a book, ordered by `verse_start_abs`
 * so the detail-page list reads in scripture order. Generates a 1h signed
 * URL for any row that has `source_image_url` populated.
 *
 * `verse_start_abs` itself is not surfaced — it's a trigger-computed column
 * the UI doesn't need; only the ORDER BY + the eventual `search_scripture_refs`
 * RPC consume it directly.
 */
export async function loadScriptureRefsForBook(
	supabase: SupabaseClient,
	bookId: string
): Promise<ScriptureRefRow[]> {
	const { data, error } = await supabase
		.from('scripture_references')
		.select(
			`
			id,
			book_id,
			essay_id,
			bible_book,
			chapter_start,
			verse_start,
			chapter_end,
			verse_end,
			page_start,
			page_end,
			confidence_score,
			needs_review,
			review_note,
			source_image_url,
			created_at
		`
		)
		.eq('book_id', bookId)
		.is('deleted_at', null)
		.order('verse_start_abs', { ascending: true })
		.order('created_at', { ascending: true });

	if (error) {
		console.error(error);
		return [];
	}

	const rows = (data ?? []) as unknown as RawScriptureRefRow[];

	const signed = await signStorageUrlsLimited(
		supabase,
		SCRIPTURE_IMAGES_BUCKET,
		rows.map((r) => r.source_image_url),
		SCRIPTURE_IMAGES_SIGNED_URL_TTL
	);

	return rows.map((r, i) => ({
		id: r.id,
		book_id: r.book_id,
		essay_id: r.essay_id,
		bible_book: r.bible_book,
		chapter_start: r.chapter_start,
		verse_start: r.verse_start,
		chapter_end: r.chapter_end,
		verse_end: r.verse_end,
		page_start: r.page_start,
		page_end: r.page_end,
		confidence_score: r.confidence_score,
		needs_review: Boolean(r.needs_review),
		review_note: r.review_note,
		source_image_url: r.source_image_url,
		source_image_signed_url: signed[i],
		created_at: r.created_at
	}));
}

type RawPassageSectionRow = {
	id: string;
	book_id: string;
	label: string | null;
	bible_book: string;
	chapter_start: number | null;
	verse_start: number | null;
	chapter_end: number | null;
	verse_end: number | null;
	page_start: string;
	page_end: string | null;
	created_at: string;
};

/** Live passage sections for a book, scripture order. */
export async function loadPassageSectionsForBook(
	supabase: SupabaseClient,
	bookId: string
): Promise<PassageSectionRow[]> {
	const { data, error } = await supabase
		.from('book_passage_sections')
		.select(
			`
			id,
			book_id,
			label,
			bible_book,
			chapter_start,
			verse_start,
			chapter_end,
			verse_end,
			page_start,
			page_end,
			created_at
		`
		)
		.eq('book_id', bookId)
		.is('deleted_at', null)
		.order('verse_start_abs', { ascending: true })
		.order('created_at', { ascending: true });

	if (error) {
		console.error('[loaders] passage sections', error);
		return [];
	}

	return ((data ?? []) as RawPassageSectionRow[]).map((r) => ({
		id: r.id,
		book_id: r.book_id,
		label: r.label,
		bible_book: r.bible_book,
		chapter_start: r.chapter_start,
		verse_start: r.verse_start,
		chapter_end: r.chapter_end,
		verse_end: r.verse_end,
		page_start: r.page_start,
		page_end: r.page_end,
		created_at: r.created_at
	}));
}

/**
 * Overlapping passage sections for a bible-book query (same abs overlap as
 * `search_scripture_refs`). Joins live books for title/subtitle.
 */
export async function loadPassageSectionsOverlapping(
	supabase: SupabaseClient,
	opts: {
		bibleBook: string;
		chapter: number | null;
		verse: number | null;
		chapterEnd: number | null;
		verseEnd: number | null;
	}
): Promise<
	(PassageSectionRow & {
		book_title: string | null;
		book_subtitle: string | null;
	})[]
> {
	const bounds = searchPassageAbsBounds({
		chapter: opts.chapter,
		verse: opts.verse,
		chapterEnd: opts.chapterEnd,
		verseEnd: opts.verseEnd
	});

	const { data, error } = await supabase
		.from('book_passage_sections')
		.select(
			`
			id,
			book_id,
			label,
			bible_book,
			chapter_start,
			verse_start,
			chapter_end,
			verse_end,
			verse_start_abs,
			verse_end_abs,
			page_start,
			page_end,
			created_at,
			books!inner ( id, title, subtitle, deleted_at )
		`
		)
		.eq('bible_book', opts.bibleBook)
		.is('deleted_at', null);

	if (error) {
		console.error('[loaders] passage sections overlap', error);
		return [];
	}

	type Raw = RawPassageSectionRow & {
		verse_start_abs: number | null;
		verse_end_abs: number | null;
		books:
			| { id: string; title: string | null; subtitle: string | null; deleted_at: string | null }
			| { id: string; title: string | null; subtitle: string | null; deleted_at: string | null }[]
			| null;
	};

	const out: (PassageSectionRow & {
		book_title: string | null;
		book_subtitle: string | null;
	})[] = [];

	for (const raw of (data ?? []) as unknown as Raw[]) {
		const b = Array.isArray(raw.books) ? raw.books[0] : raw.books;
		if (!b || b.deleted_at) continue;
		const aStart = raw.verse_start_abs ?? 0;
		const aEnd = raw.verse_end_abs ?? 999999;
		if (!rangesOverlap(aStart, aEnd, bounds.start, bounds.end)) continue;
		out.push({
			id: raw.id,
			book_id: raw.book_id,
			label: raw.label,
			bible_book: raw.bible_book,
			chapter_start: raw.chapter_start,
			verse_start: raw.verse_start,
			chapter_end: raw.chapter_end,
			verse_end: raw.verse_end,
			page_start: raw.page_start,
			page_end: raw.page_end,
			created_at: raw.created_at,
			book_title: b.title,
			book_subtitle: b.subtitle
		});
	}

	out.sort((a, b) => titleSortKey(a.book_title).localeCompare(titleSortKey(b.book_title)));
	return out;
}

const SCRIPTURE_REFS_REVIEW_DEFAULT_LIMIT = 50;

type RawRefNeedingReview = {
	id: string;
	book_id: string;
	bible_book: string;
	chapter_start: number | null;
	verse_start: number | null;
	chapter_end: number | null;
	verse_end: number | null;
	page_start: string;
	page_end: string | null;
	confidence_score: number | null;
};

/**
 * Scripture refs flagged `needs_review` (OCR + manual), for the lightweight
 * list on `/library/review`. Book-scoped rows only (`book_id` set).
 */
export async function loadScriptureRefsNeedingReview(
	supabase: SupabaseClient,
	opts: { limit?: number } = {}
): Promise<ScriptureRefNeedingReviewListItem[]> {
	const limit = opts.limit ?? SCRIPTURE_REFS_REVIEW_DEFAULT_LIMIT;

	const { data: refs, error: refErr } = await supabase
		.from('scripture_references')
		.select(
			`
			id,
			book_id,
			bible_book,
			chapter_start,
			verse_start,
			chapter_end,
			verse_end,
			page_start,
			page_end,
			confidence_score
		`
		)
		.eq('needs_review', true)
		.is('deleted_at', null)
		.not('book_id', 'is', null)
		.order('created_at', { ascending: false })
		.limit(limit);

	if (refErr) {
		console.error('[loadScriptureRefsNeedingReview]', refErr);
		return [];
	}

	const rows = (refs ?? []) as RawRefNeedingReview[];
	if (rows.length === 0) return [];

	const bookIds = [...new Set(rows.map((r) => r.book_id))];
	const { data: books, error: bookErr } = await supabase
		.from('books')
		.select('id, title')
		.in('id', bookIds)
		.is('deleted_at', null);

	if (bookErr) {
		console.error('[loadScriptureRefsNeedingReview] books', bookErr);
		return [];
	}

	const titleById = new Map<string, string | null>();
	for (const b of books ?? []) {
		const row = b as { id: string; title: string | null };
		titleById.set(row.id, row.title);
	}

	return rows.map((r) => ({
		refId: r.id,
		bookId: r.book_id,
		bookTitle: titleById.get(r.book_id)?.trim() || '(untitled)',
		rangeLabel: formatScriptureRefRangeDisplay(r),
		pageSummary: formatScriptureRefPageSummary(r.page_start, r.page_end),
		confidence: r.confidence_score
	}));
}

export function personDisplayLong(p: PersonRow): string {
	const segments: string[] = [];
	if (p.first_name) segments.push(p.first_name);
	if (p.middle_name) segments.push(p.middle_name);
	segments.push(p.last_name);
	if (p.suffix) segments.push(p.suffix);
	return segments.filter((s) => s.length > 0).join(' ');
}

function bookAuthorAssignmentFromJunction(
	a: { person_id: string; role: string; sort_order: number },
	peopleMap: Map<string, PersonRow>
): BookAuthorAssignment {
	const p = peopleMap.get(a.person_id);
	return {
		person_id: a.person_id,
		person_label: p ? personDisplayLong(p) : 'Unknown',
		first_name: p?.first_name ?? null,
		middle_name: p?.middle_name ?? null,
		last_name: p?.last_name ?? null,
		suffix: p?.suffix ?? null,
		role: a.role as AuthorRole,
		sort_order: a.sort_order
	};
}

// ---------------------------------------------------------------------------
// Topics + coverage (Session 5)
// ---------------------------------------------------------------------------

type RawAncientText = {
	id: string;
	canonical_name: string;
	abbreviations: string[] | null;
	category: string | null;
};

type RawBookTopic = {
	id: string;
	book_id: string | null;
	essay_id: string | null;
	topic: string;
	page_start: string;
	page_end: string | null;
	confidence_score: number | null;
	needs_review: boolean;
	review_note: string | null;
	source_image_url: string | null;
	created_at: string;
};

type RawBibleCoverage = {
	id: string;
	bible_book: string;
};

type RawAncientCoverage = {
	id: string;
	ancient_text_id: string;
	ancient_texts:
		| { canonical_name: string; abbreviations: string[] | null; category: string | null }
		| { canonical_name: string; abbreviations: string[] | null; category: string | null }[]
		| null;
};

/**
 * Load the full `ancient_texts` table for the combobox. Count is left
 * unpopulated — rare enough that scanning book_ancient_coverage per load
 * isn't worth the round-trip; if it ever matters we'll fold it in similarly
 * to `loadAllTopicCounts`.
 */
export async function loadAncientTexts(supabase: SupabaseClient): Promise<AncientTextRow[]> {
	const { data, error } = await supabase
		.from('ancient_texts')
		.select('id, canonical_name, abbreviations, category')
		.is('deleted_at', null)
		.order('canonical_name', { ascending: true });
	if (error) {
		console.error('[loadAncientTexts]', error);
		return [];
	}
	return (data ?? []).map((r) => {
		const row = r as RawAncientText;
		return {
			id: row.id,
			canonical_name: row.canonical_name,
			abbreviations: Array.isArray(row.abbreviations) ? row.abbreviations : [],
			category: row.category
		};
	});
}

/**
 * Per-book topic rows with 1h signed URLs for any attached page image.
 * Mirrors `loadScriptureRefsForBook`'s shape — same batch-entry surface.
 */
export async function loadBookTopicsForBook(
	supabase: SupabaseClient,
	bookId: string
): Promise<BookTopicRow[]> {
	const { data, error } = await supabase
		.from('book_topics')
		.select(
			`
			id,
			book_id,
			essay_id,
			topic,
			page_start,
			page_end,
			confidence_score,
			needs_review,
			review_note,
			source_image_url,
			created_at
		`
		)
		.eq('book_id', bookId)
		.is('deleted_at', null)
		.order('created_at', { ascending: true });
	if (error) {
		console.error('[loadBookTopicsForBook]', error);
		return [];
	}
	const rows = (data ?? []) as unknown as RawBookTopic[];
	const signed = await signStorageUrlsLimited(
		supabase,
		SCRIPTURE_IMAGES_BUCKET,
		rows.map((r) => r.source_image_url),
		SCRIPTURE_IMAGES_SIGNED_URL_TTL
	);
	return rows.map((r, i) => ({
		id: r.id,
		book_id: r.book_id,
		essay_id: r.essay_id,
		topic: r.topic,
		page_start: r.page_start,
		page_end: r.page_end,
		confidence_score: r.confidence_score,
		needs_review: Boolean(r.needs_review),
		review_note: r.review_note,
		source_image_url: r.source_image_url,
		source_image_signed_url: signed[i],
		created_at: r.created_at
	}));
}

/**
 * Covered bible_books for a single book. Returns just the names — the
 * detail page only cares whether a given bible_book is covered; the `id` on
 * the junction is irrelevant to the UI (delete is keyed by book_id +
 * bible_book via the UNIQUE constraint).
 */
export async function loadBibleCoverageForBook(
	supabase: SupabaseClient,
	bookId: string
): Promise<string[]> {
	const { data, error } = await supabase
		.from('book_bible_coverage')
		.select('id, bible_book')
		.eq('book_id', bookId);
	if (error) {
		console.error('[loadBibleCoverageForBook]', error);
		return [];
	}
	return (data ?? []).map((r) => (r as RawBibleCoverage).bible_book);
}

/**
 * Hydrated ancient-coverage rows for a single book. Embeds ancient_texts so
 * the detail page can display canonical_name + abbreviations without a
 * second round-trip per row.
 */
export async function loadAncientCoverageForBook(
	supabase: SupabaseClient,
	bookId: string
): Promise<AncientCoverageRow[]> {
	const { data, error } = await supabase
		.from('book_ancient_coverage')
		.select(
			`
			id,
			ancient_text_id,
			ancient_texts ( canonical_name, abbreviations, category )
		`
		)
		.eq('book_id', bookId);
	if (error) {
		console.error('[loadAncientCoverageForBook]', error);
		return [];
	}
	return (data ?? []).map((r) => {
		const row = r as unknown as RawAncientCoverage;
		const at = asArrayOrSingle(row.ancient_texts)[0] ?? null;
		return {
			id: row.id,
			ancient_text_id: row.ancient_text_id,
			canonical_name: at?.canonical_name ?? '(unknown)',
			abbreviations: Array.isArray(at?.abbreviations) ? at!.abbreviations : [],
			category: at?.category ?? null
		};
	});
}

/**
 * Aggregate `{ topic, count }` across all live `book_topics`. Drives the
 * typo-warn `< 3 uses` gate in <CanonicalizingCombobox>: we only warn when
 * the fuzzy-match candidate has few uses (a near-duplicate that would
 * fragment the vocabulary if the typo becomes a new row).
 *
 * Cheap: a single SELECT of distinct topic column values + app-layer
 * counting. Scale tops out in the low thousands even long-term; no index
 * is needed beyond the default row scan.
 */
export async function loadAllTopicCounts(supabase: SupabaseClient): Promise<TopicCount[]> {
	const rows = await paginateAll<{ topic: string }>(
		([from, to]) =>
			supabase
				.from('book_topics')
				.select('topic')
				.is('deleted_at', null)
				.range(from, to),
		'loadAllTopicCounts'
	);
	const counts = new Map<string, number>();
	for (const r of rows) {
		counts.set(r.topic, (counts.get(r.topic) ?? 0) + 1);
	}
	return Array.from(counts.entries()).map(([topic, count]) => ({ topic, count }));
}

/** Hydrate citation inputs for bibliography builder (`/library/bibliography?ids=…`). */
export async function loadBookCitationInputs(
	supabase: SupabaseClient,
	ids: string[]
): Promise<BookCitationInput[]> {
	const details = await loadBooksByIds(supabase, ids);
	return details.map((d) => bookDetailToCitationInput(d));
}

/** Count needs_review rows in a slice (for dashboard burndown denominators). */
export async function countReviewQueueBySlice(
	supabase: SupabaseClient,
	slice: import('#lib/types/library.ts').ReviewSlice
): Promise<number> {
	return countReviewQueue(supabase, { slice });
}
