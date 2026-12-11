/**
 * Pure helpers for the detailed "search inside books" page (`/library/search`).
 * The main `/library` search stays books-only; this page searches `essays` rows
 * (dictionary articles, edited-volume chapters, Harvard Classics works) by title
 * and contributor name through the `search_essays()` SQL function.
 */
import type { EssayContributor, EssaySearchKind } from '#lib/types/library.ts';

export const ESSAY_SEARCH_PAGE_SIZE = 50;

export const ESSAY_SEARCH_KINDS: readonly EssaySearchKind[] = ['reference', 'harvard', 'essay'];

export const ESSAY_SEARCH_KIND_LABELS: Record<EssaySearchKind, string> = {
	reference: 'Dictionary / reference article',
	harvard: 'Harvard Classics work',
	essay: 'Essay or chapter'
};

export type EssaySearchParams = {
	q: string;
	person: string;
	bookId: string | null;
	seriesId: string | null;
	kind: EssaySearchKind | null;
	includeUnowned: boolean;
	page: number;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function uuidOrNull(v: string | null): string | null {
	const s = v?.trim() ?? '';
	return UUID_RE.test(s) ? s : null;
}

/** Parse `/library/search` URL params. Unknown / malformed values are dropped. */
export function parseEssaySearchParams(url: URL): EssaySearchParams {
	const kindRaw = url.searchParams.get('kind')?.trim() ?? '';
	const pageRaw = Number.parseInt(url.searchParams.get('page') ?? '1', 10);
	return {
		q: (url.searchParams.get('q') ?? '').trim().slice(0, 200),
		person: (url.searchParams.get('person') ?? '').trim().slice(0, 120),
		bookId: uuidOrNull(url.searchParams.get('book_id')),
		seriesId: uuidOrNull(url.searchParams.get('series_id')),
		kind: (ESSAY_SEARCH_KINDS as readonly string[]).includes(kindRaw)
			? (kindRaw as EssaySearchKind)
			: null,
		includeUnowned: url.searchParams.get('include_unowned') === 'true',
		page: Number.isFinite(pageRaw) && pageRaw > 0 ? Math.min(pageRaw, 10_000) : 1
	};
}

/** True when there is anything to search on (a query or at least one filter). */
export function essaySearchHasCriteria(p: EssaySearchParams): boolean {
	return Boolean(p.q || p.person || p.bookId || p.seriesId || p.kind);
}

/** Build `/library/search?...`; omits defaults. `page` 1 is omitted. */
export function essaySearchHref(p: Partial<EssaySearchParams>): string {
	const sp = new URLSearchParams();
	if (p.q?.trim()) sp.set('q', p.q.trim());
	if (p.person?.trim()) sp.set('person', p.person.trim());
	if (p.bookId) sp.set('book_id', p.bookId);
	if (p.seriesId) sp.set('series_id', p.seriesId);
	if (p.kind) sp.set('kind', p.kind);
	if (p.includeUnowned) sp.set('include_unowned', 'true');
	if (p.page && p.page > 1) sp.set('page', String(p.page));
	const qs = sp.toString();
	return '/library/search' + (qs ? `?${qs}` : '');
}

/** `578`, `85–101`, or null when no page is recorded. */
export function formatEssayPages(start: string | null, end: string | null): string | null {
	const s = start?.trim();
	if (!s) return null;
	const e = end?.trim();
	return e && e !== s ? `${s}–${e}` : s;
}

/** "Collins, Smith · trans. Jones" — authors first, translators after. */
export function formatContributors(list: EssayContributor[] | null | undefined): string | null {
	if (!list || list.length === 0) return null;
	const authors = list.filter((c) => c.role !== 'translator' && c.name?.trim());
	const translators = list.filter((c) => c.role === 'translator' && c.name?.trim());
	const parts: string[] = [];
	if (authors.length > 0) parts.push(authors.map((c) => c.name.trim()).join(', '));
	if (translators.length > 0)
		parts.push(`trans. ${translators.map((c) => c.name.trim()).join(', ')}`);
	return parts.length > 0 ? parts.join(' · ') : null;
}

/** Result count line, e.g. "1–50 of 1,234". */
export function formatResultRange(total: number, page: number, pageSize: number): string {
	if (total <= 0) return '0 results';
	const from = (page - 1) * pageSize + 1;
	const to = Math.min(total, page * pageSize);
	return `${from.toLocaleString('en-US')}–${to.toLocaleString('en-US')} of ${total.toLocaleString('en-US')}`;
}
