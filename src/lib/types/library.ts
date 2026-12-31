/**
 * Library module types + closed enums.
 *
 * `GENRES` mirrors `books_genre_check` (migration 20260507190000). Keep lists
 * in sync: add here first, then extend the migration IN list before push.
 *
 * Per `.cursor/rules/library-module.mdc`: never improvise free-text lists in
 * forms. Add entries here and reuse.
 */

import type { CitationGuidance } from '#lib/library/citation-guidance.ts';

export const GENRES = [
	'Acts and Paul',
	'Ancient Biblical Sources',
	'Apologetics',
	'Applied Theology',
	'Bibles',
	'Biblical Reference',
	'Biblical Theology',
	'Biography',
	'Business',
	"Children's and Young Adult",
	'Chinese Language Tools',
	'Christian Living',
	'Christology',
	'Church Fathers',
	'Church History',
	'Commentary',
	'Culture',
	'Devotional',
	'Drama',
	'Ecclesiology',
	'Ethics',
	'General',
	'General Epistles',
	'German Language Tools',
	'Gospels and Jesus',
	'Greek Language Tools',
	'Hebrew Language Tools',
	'Historical Theology',
	'History',
	'Hobbies',
	'Homiletics',
	'Hymnals and Liturgy',
	'Language',
	'Latin Language Tools',
	'Leadership',
	'Literary Criticism',
	'Literature',
	'Music',
	'New Testament',
	'Old Testament',
	'Old Testament Historical Books',
	'Other',
	'Other Religions',
	'Pastoral Ministry',
	'Pentateuch',
	'Philosophy',
	'Pneumatology',
	'Poetry',
	'Politics and Policy',
	'Prophets',
	'Psalms and Wisdom Literature',
	'Reference',
	'Science',
	'Self-Help',
	'Sports',
	'Systematic Theology',
	'Theology'
] as const;
export type Genre = (typeof GENRES)[number];

/** Matches `books.language` CHECK after library_delta_v1 ('french' added). */
export const LANGUAGES = [
	'english',
	'greek',
	'hebrew',
	'latin',
	'german',
	'french',
	'chinese',
	'other'
] as const;
export type Language = (typeof LANGUAGES)[number];

export const LANGUAGE_LABELS: Record<Language, string> = {
	english: 'English',
	greek: 'Greek',
	hebrew: 'Hebrew',
	latin: 'Latin',
	german: 'German',
	french: 'French',
	chinese: 'Chinese',
	other: 'Other'
};

/** Matches `books.reading_status` CHECK. */
export const READING_STATUSES = ['unread', 'in_progress', 'read', 'reference', 'n_a'] as const;
export type ReadingStatus = (typeof READING_STATUSES)[number];

export const READING_STATUS_LABELS: Record<ReadingStatus, string> = {
	unread: 'Unread',
	in_progress: 'In progress',
	read: 'Read',
	reference: 'Reference',
	n_a: 'N/A'
};

/** Matches `book_authors.role` CHECK. */
export const AUTHOR_ROLES = ['author', 'editor', 'translator'] as const;
export type AuthorRole = (typeof AUTHOR_ROLES)[number];

export const AUTHOR_ROLE_LABELS: Record<AuthorRole, string> = {
	author: 'Author',
	editor: 'Editor',
	translator: 'Translator'
};

/** Matches `books.work_type` CHECK (migration 20260519120000). */
export const WORK_TYPES = ['monograph', 'edited_volume', 'reference_work'] as const;
export type WorkType = (typeof WORK_TYPES)[number];

export const WORK_TYPE_LABELS: Record<WorkType, string> = {
	monograph: 'Monograph (single or multi-author)',
	edited_volume: 'Edited volume (essay collection)',
	reference_work: 'Reference work (dictionary, encyclopedia, lexicon)'
};

/**
 * Matches `books.import_match_type` CHECK (migration 20260501090000).
 * Records OL enrichment provenance at Pass 1 / Pass 2 import time. NULL =
 * never enriched (BDAG ADDITIONS, future barcode-add inserts, etc.).
 */
export const IMPORT_MATCH_TYPES = ['title+author', 'title-only', 'no-match'] as const;
export type ImportMatchType = (typeof IMPORT_MATCH_TYPES)[number];

export const IMPORT_MATCH_TYPE_LABELS: Record<ImportMatchType, string> = {
	'title+author': 'Title + author',
	'title-only': 'Title only',
	'no-match': 'No match'
};

// ---------------------------------------------------------------------------
// View-models (load-function output, never raw DB rows)
// ---------------------------------------------------------------------------

export type SeriesRow = {
	id: string;
	name: string;
	abbreviation: string | null;
	/** When false, Turabian omits the series segment ([142]). Default true. */
	include_in_citation: boolean;
};

export type PublisherRow = {
	id: string;
	canonical_name: string;
	parent_id: string | null;
	default_location: string | null;
	/** Parent imprint default location (from join). */
	parent_default_location?: string | null;
	aliases: string[];
	notes: string | null;
};

export type PersonRow = {
	id: string;
	first_name: string | null;
	middle_name: string | null;
	last_name: string;
	suffix: string | null;
	aliases: string[];
};

export type BookAuthorAssignment = {
	person_id: string;
	person_label: string;
	/** Structured fields for Turabian (optional; populated from `people` in loaders). */
	first_name?: string | null;
	middle_name?: string | null;
	last_name?: string | null;
	suffix?: string | null;
	role: AuthorRole;
	sort_order: number;
};

export type BookListRow = {
	id: string;
	title: string | null;
	subtitle: string | null;
	work_type: WorkType;
	genre: string | null;
	language: Language;
	reading_status: ReadingStatus;
	needs_review: boolean;
	series_abbreviation: string | null;
	/** Full series name; surfaced as a hover tooltip on the abbreviation chip. */
	series_name: string | null;
	/** From `series.include_in_citation`; gates Turabian series segment ([142]). */
	series_include_in_citation: boolean;
	volume_number: string | null;
	authors_label: string | null;
	publisher_id: string | null;
	publisher_canonical: string | null;
	publisher_effective_location: string | null;
};

export type BookDetail = {
	id: string;
	title: string | null;
	subtitle: string | null;
	publisher: string | null;
	publisher_location: string | null;
	publisher_id: string | null;
	reprint_publisher_id: string | null;
	publisher_canonical: string | null;
	publisher_effective_location: string | null;
	year: number | null;
	edition: string | null;
	total_volumes: number | null;
	original_year: number | null;
	reprint_publisher: string | null;
	reprint_location: string | null;
	reprint_year: number | null;
	series_id: string | null;
	series_name: string | null;
	/**
	 * Effective citation abbreviation for Turabian (book `citation_abbreviation`
	 * overrides `series.abbreviation` when set).
	 */
	series_abbreviation: string | null;
	/** From `series.include_in_citation`; gates Turabian series segment ([142]). */
	series_include_in_citation: boolean;
	/**
	 * Set-series that sits inside a numbered series (Calvin McNeill/Battles = LCC 20–21).
	 * From `series.parent_series_*`; null when the series has no parent ([362]).
	 */
	parent_series_name?: string | null;
	parent_series_abbreviation?: string | null;
	parent_series_numbers?: string | null;
	/** Raw per-book override; null means fall back to series abbr. */
	citation_abbreviation: string | null;
	volume_number: string | null;
	/** Physical copies of this edition (default 1). */
	copy_count: number;
	/** False = research/not-owned stub; hidden from list/search by default ([101]). */
	owned: boolean;
	genre: string | null;
	work_type: WorkType;
	language: Language;
	isbn: string | null;
	barcode: string | null;
	shelving_location: string | null;
	reading_status: ReadingStatus;
	borrowed_to: string | null;
	personal_notes: string | null;
	rating: number | null;
	needs_review: boolean;
	needs_review_note: string | null;
	no_attributed_author: boolean;
	page_count: number | null;
	/** Still worth citing in a new paper? Null = no guidance ([387]). */
	citation_guidance?: CitationGuidance | null;
	/** Short plain-language reason for `citation_guidance`. */
	citation_guidance_note?: string | null;
	authors: BookAuthorAssignment[];
	created_at: string;
	updated_at: string;
};

/** Compact series peer on book detail ([156]). */
export type BookSiblingRow = {
	id: string;
	title: string | null;
	volume_number: string | null;
	year: number | null;
};

/** Compact same-author shelf row on book detail ([156]). */
export type BookAuthorShelfRow = {
	id: string;
	title: string | null;
	year: number | null;
	authors_label: string | null;
};

/** Streamed also-by-author shelf for book detail ([156]). */
export type AlsoByAuthorShelf = {
	books: BookAuthorShelfRow[];
	/** True when more owned matches exist beyond `books`. */
	hasMore: boolean;
	primaryPersonId: string | null;
};

/** Person dedup hint surfaced by `peopleByLastInitial` map. */
export type PersonDedupHint = {
	person: PersonRow;
	book_count: number;
};

/**
 * URL-driven filter shape for the `/library` list page (Session 3 + Session 5).
 *
 * AND between filter types, OR within (e.g. `genre: ['Commentary', 'Theology']`
 * matches either; combining `genre` + `series_id` requires both). `q` is a
 * substring keyword search hitting books.title / books.subtitle / people.last_name
 * (via `book_authors` join), backed by the trigram GIN indexes installed in
 * migration `20260429190000_books_title_trigram_index.sql`.
 *
 * Session 5 + decision 022 changes:
 * - Category facet + the `categories` / `book_categories` / `books.primary_category_id`
 *   schema have been removed entirely (Open Question 11 → Open Question 12).
 *   Genre is the single content-type taxonomy; physical shelving lives on the
 *   free-text `books.shelving_location` column when needed.
 * - `author_id` — multi-select against the loadPeople set.
 *   Resolves to `book_id IN (...)` via a parallel SELECT on `book_authors`.
 * - `all` — URL `?all=true` loads every matching row in one shot (off by default;
 *   list uses `LIBRARY_PAGE_SIZE` + client pagination).
 */
export const LIBRARY_PAGE_SIZE = 50;

export type BookListFilters = {
	genre?: string[];
	series_id?: string[];
	author_id?: string[];
	/**
	 * Books with `book_bible_coverage` for any of these canon names
	 * (OR within; AND with other facets). URL `?bible_book=Romans`.
	 */
	bible_book?: string[];
	language?: Language[];
	reading_status?: ReadingStatus[];
	needs_review?: boolean;
	/**
	 * When true, include research/not-owned stubs (`owned=false`).
	 * Default omit/false → list/search hide unowned ([101]).
	 */
	includeUnowned?: boolean;
	q?: string;
	/** When true, skip pagination and return the full filtered list. */
	all?: boolean;
};

/**
 * Filter shape for the `/library/review` card-stack queue (Session 5.5).
 * Superset of `BookListFilters`. `needs_review = true` is always pinned at the
 * loader; the page never renders books outside the review queue.
 *
 * - `subject_blank` (URL `?subject=blank`) → `genre IS NULL`. Drives the
 *   1,047-row no-Subject chunk independently of the scholarly-core slice.
 * - `import_match_type` (URL `?match_type=title-only` etc.) → filters by OL
 *   enrichment provenance from Pass 1.
 */
/** Turabian-first review slices (Session 8). */
export type ReviewSlice = 'critical' | 'backlog';

/** `?shelf=` routing for `Deferred shelf-check:` books (unresolvable away from the shelf). */
export type ReviewShelfFilter = 'only' | 'exclude' | 'all';

export type ReviewQueueFilters = BookListFilters & {
	subject_blank?: boolean;
	import_match_type?: ImportMatchType[];
	/** Citation Critical vs Backlog routing (`?slice=critical|backlog`). */
	slice?: ReviewSlice;
	/** `?missing=genre` — genre is the only citation-critical gap (Genre Sprint fast lane). */
	missing?: 'genre';
	/**
	 * `?shelf=only|exclude|all`. The review page + queue endpoint default to
	 * `exclude` when the param is absent (away-from-shelf mode); `all` disables
	 * the default explicitly.
	 */
	shelf?: ReviewShelfFilter;
	/** `?proposal=pending` — books with a pending AI research proposal (Research deck). */
	proposal?: 'pending';
	/** `?isbn=blank` — no ISBN on file (Puzzle deck: not researchable online). */
	isbn_blank?: boolean;
	/** `?shuffle=1` — randomize the refill window for variety. */
	shuffle?: boolean;
};

/** Book fields the AI research pass may propose (all applyable on the review card). */
export const PROPOSAL_FIELDS = ['genre', 'year', 'publisher', 'publisher_location'] as const;
export type ProposalField = (typeof PROPOSAL_FIELDS)[number];

export type ReviewProposalFieldDiff = {
	current: string | number | null;
	proposed: string | number;
	/** Where the value came from: `openlibrary` | `ai-genre`. */
	source: string;
	/** One-line rationale (AI genre picks carry one). */
	note?: string;
};

/**
 * Pending row from `book_metadata_proposals`, attached to a `ReviewCard`.
 * Accepting applies fields through the normal `reviewSaveAction` UPDATE —
 * a proposal never clears `needs_review` by itself (064 Q3).
 */
export type ReviewProposal = {
	id: string;
	source: string;
	fields: Partial<Record<ProposalField, ReviewProposalFieldDiff>>;
};

/**
 * Card payload for `/library/review`. Extends `BookListRow` with the
 * citation-critical fields that the per-card quick-actions can edit
 * (`title`, `year`, `publisher`, `language`) plus the auto-line so the
 * card can render the "Missing: …" preview.
 */
export type ReviewCard = BookListRow & {
	year: number | null;
	publisher: string | null;
	publisher_location: string | null;
	edition: string | null;
	total_volumes: number | null;
	original_year: number | null;
	reprint_publisher: string | null;
	reprint_location: string | null;
	reprint_year: number | null;
	needs_review_note: string | null;
	no_attributed_author: boolean;
	isbn: string | null;
	import_match_type: ImportMatchType | null;
	/** Full junction rows for Turabian (all roles, sort_order). */
	authors: BookAuthorAssignment[];
	topics_count: number;
	scripture_refs_count: number;
	/** Pending AI research proposal, if any (Research deck / genre pre-highlight). */
	proposal: ReviewProposal | null;
};

/**
 * Result row for `/library/search-passage`. Four bands ([249]):
 *
 *   - `commentary`: `book_bible_coverage` where genre is Commentary
 *   - `section`: curated `book_passage_sections` overlapping the query
 *   - `systematic`: Systematic Theology index hits (+ outline label)
 *   - `coverage`: other whole-book bible coverage
 *   - `index`: `search_scripture_refs` scripture-index hits (non-systematic)
 *
 * `manual_entry` is computed in the SQL for 'index'/'systematic' rows (true when
 * `confidence_score IS NULL`). Coverage / commentary / section rows are
 * always `manual_entry: true`.
 */
export type PassageResult = {
	source_kind: 'commentary' | 'section' | 'systematic' | 'coverage' | 'index';
	ref_id: string;
	book_id: string | null;
	essay_id: string | null;
	book_title: string | null;
	book_subtitle: string | null;
	/** Optional label on a passage section (e.g. "Sermon on the Mount"). */
	section_label: string | null;
	/** Outline locator (e.g. XV.17) when source_kind is systematic. */
	outline_locator: string | null;
	/** Outline label (e.g. Full Assurance) when source_kind is systematic. */
	outline_label: string | null;
	book_genre: string | null;
	book_volume_number: string | null;
	series_id: string | null;
	series_name: string | null;
	bible_book: string;
	chapter_start: number | null;
	verse_start: number | null;
	chapter_end: number | null;
	verse_end: number | null;
	page_start: string | null;
	page_end: string | null;
	confidence_score: number | null;
	needs_review: boolean;
	review_note: string | null;
	manual_entry: boolean;
};

/** Curated TOC outline node on a book (systematics-by-passage). */
export type OutlineSectionRow = {
	id: string;
	book_id: string;
	parent_id: string | null;
	sort_order: number;
	locator: string | null;
	label: string;
	page_start: number;
	page_end: number;
};

/** Curated passage section on a book (book detail + search-passage). */
export type PassageSectionRow = {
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

/**
 * Ancient-text row — drives the ancient_texts combobox + coverage hydration.
 * `canonical_name` is UNIQUE at the schema level; `abbreviations` is the
 * alternate-spellings array (e.g. ['Ant.', 'A.J.', 'Antiquities']).
 */
export type AncientTextRow = {
	id: string;
	canonical_name: string;
	abbreviations: string[];
	category: string | null;
};

/** Ancient-coverage junction row hydrated with the ancient text it points at. */
export type AncientCoverageRow = {
	id: string;
	ancient_text_id: string;
	canonical_name: string;
	abbreviations: string[];
	category: string | null;
};

/** Topic row view-model — book_topics joined back for /library/books/[id]. */
export type BookTopicRow = {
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
	source_image_signed_url: string | null;
	created_at: string;
};

/**
 * Topic-usage count, surfaced for the typo-warning gate in
 * <CanonicalizingCombobox>: we only warn when the typed-new topic is fuzzy
 * to an existing topic AND the existing topic has < 3 uses (below-threshold
 * fragmentation risk). `topic` is the lowercased canonical value.
 */
export type TopicCount = {
	topic: string;
	count: number;
};

/** Essay / article row on book detail — child of a reference work or edited volume. */
export type EssayRow = {
	id: string;
	essay_title: string;
	page_start: string | null;
	page_end: string | null;
	/** Article-level authors only (`essay_authors.role = 'author'`). */
	authors: BookAuthorAssignment[];
	/** Translators credited for this piece (`essay_authors.role = 'translator'`), in credit order. */
	translators?: BookAuthorAssignment[];
	/** The article's own guidance; null = follows the parent book ([387]). */
	citation_guidance?: CitationGuidance | null;
	citation_guidance_note?: string | null;
	created_at: string;
};

/**
 * Keyword-search hit for an essay/article on `/library` (parallel to book FTS).
 * Deep-link: `/library/books/{parent_book_id}#essay-{id}`.
 */
export type EssaySearchHit = {
	id: string;
	essay_title: string;
	parent_book_id: string;
	parent_book_title: string | null;
	authors_label: string | null;
	page_start: string | null;
	page_end: string | null;
	/** Article guidance, else the parent book's ([387]). */
	citation_guidance?: CitationGuidance | null;
	citation_guidance_note?: string | null;
};

/**
 * Scripture reference view-model — what `loadScriptureRefsForBook` returns.
 *
 * `verse_start_abs` / `verse_end_abs` are intentionally omitted: they're
 * trigger-computed from chapter/verse columns (see `compute_verse_abs` in
 * `00000000000000_baseline.sql`) and the UI never reads them directly. Search
 * pulls them through `search_scripture_refs(...)` instead.
 *
 * `source_image_url` stores the bucket *object path* (not a public URL); the
 * loader generates a 1h signed URL alongside it on every load.
 */
export type ScriptureRefRow = {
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
	source_image_signed_url: string | null;
	created_at: string;
};

/** Deep-link row for `/library/review` → book detail `#ref-…`. */
export type ScriptureRefNeedingReviewListItem = {
	refId: string;
	bookId: string;
	bookTitle: string;
	rangeLabel: string;
	pageSummary: string | null;
	confidence: number | null;
};

/** Detailed "search inside books" (`/library/search`) — one row of `search_essays()`. */
export type EssaySearchKind = 'reference' | 'harvard' | 'essay';

export type EssayContributor = { name: string; role: 'author' | 'translator' | string };

export type EssaySearchResult = {
	id: string;
	essay_title: string;
	page_start: string | null;
	page_end: string | null;
	book_id: string;
	book_title: string | null;
	book_subtitle: string | null;
	volume_number: string | null;
	series_id: string | null;
	series_name: string | null;
	kind: EssaySearchKind;
	contributors: EssayContributor[];
};
