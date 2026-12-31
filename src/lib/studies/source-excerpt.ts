/**
 * Quote entries on a study source (decision 410). An entry is a live
 * `study_notes` row with `source_id` set and a non-blank `quote`; `body` is the
 * owner's comment and may be ''. Client-safe. Footnotes come from the source's
 * catalog data through the same formatters as the row's Footnote / Short
 * buttons, with the entry's page standing in for the typed page box.
 */
import type { CitationFormatted } from '#lib/library/turabian/index.ts';
import type { PaperSourceView } from './paper-sources';
import { studySourceFootnote, studySourceShortForm } from './source-citation';
import { noteHasQuote, type StudyNoteView } from './study-note';

export type StudySourceExcerptView = {
	id: string;
	sourceId: string;
	page: string | null;
	quote: string;
	/** The owner's comment (`study_notes.body`); null when blank. */
	comment: string | null;
	sortOrder: number | null;
	createdAt: string;
};

/** Longest stored quote or comment. Generous; stops an accidental paste of a whole chapter. */
export const EXCERPT_TEXT_MAX = 20000;
export const EXCERPT_PAGE_MAX = 40;

/** A note is a quote entry when it is on a source and has a non-blank quote. */
export function isQuoteEntry(note: Pick<StudyNoteView, 'sourceId' | 'quote'>): boolean {
	return Boolean(note.sourceId) && noteHasQuote(note);
}

/** Note → entry view, or null for a plain note. */
export function excerptFromNote(note: StudyNoteView): StudySourceExcerptView | null {
	if (!note.sourceId || !isQuoteEntry(note)) return null;
	const comment = note.body.trim().length > 0 ? note.body : null;
	return {
		id: note.id,
		sourceId: note.sourceId,
		page: note.page,
		quote: note.quote!,
		comment,
		sortOrder: note.sortOrder,
		createdAt: note.createdAt
	};
}

/** Page for the formatter. A leading `p.` is dropped; blank means none. */
export function excerptCitationPage(page: string | null | undefined): string | undefined {
	const t = (page ?? '').trim().replace(/^pp?\.\s*/i, '');
	return t.length > 0 ? t : undefined;
}

/**
 * Full note for one entry. A multi-volume work gets `vol:page` from the book's
 * volume number unless the page already has one (`2:235`). Without a page the
 * formatter's `[page]` placeholder stays (articles fall back to the stored span).
 */
export function excerptFootnote(
	source: PaperSourceView,
	excerpt: Pick<StudySourceExcerptView, 'page'>
): CitationFormatted {
	return studySourceFootnote(source, excerptCitationPage(excerpt.page));
}

export function excerptShortForm(
	source: PaperSourceView,
	excerpt: Pick<StudySourceExcerptView, 'page'>
): CitationFormatted {
	return studySourceShortForm(source, excerptCitationPage(excerpt.page));
}

/** sort_order ascending, nulls last, then created_at, then id. Matches the server. */
export function compareExcerpts(
	a: Pick<StudySourceExcerptView, 'sortOrder' | 'createdAt' | 'id'>,
	b: Pick<StudySourceExcerptView, 'sortOrder' | 'createdAt' | 'id'>
): number {
	if (a.sortOrder !== b.sortOrder) {
		if (a.sortOrder === null) return 1;
		if (b.sortOrder === null) return -1;
		return a.sortOrder - b.sortOrder;
	}
	if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
	return a.id.localeCompare(b.id);
}

/** Source id → quote entries in order. Plain notes are skipped. */
export function excerptsBySource(notes: StudyNoteView[]): Map<string, StudySourceExcerptView[]> {
	const out = new Map<string, StudySourceExcerptView[]>();
	for (const note of notes) {
		const excerpt = excerptFromNote(note);
		if (!excerpt) continue;
		const list = out.get(excerpt.sourceId);
		if (list) list.push(excerpt);
		else out.set(excerpt.sourceId, [excerpt]);
	}
	for (const list of out.values()) list.sort(compareExcerpts);
	return out;
}

/** Next sort_order for a new entry: past every numbered entry and past the count. */
export function nextExcerptSortOrder(existing: { sortOrder: number | null }[]): number {
	const max = existing.reduce((m, e) => (e.sortOrder === null ? m : Math.max(m, e.sortOrder)), 0);
	return Math.max(max, existing.length) + 1;
}

/**
 * Ids in their new order after moving one entry up or down. Null when the
 * move is a no-op (already first or last, or the id is not in the list).
 */
export function moveExcerptIds(
	orderedIds: string[],
	id: string,
	direction: 'up' | 'down'
): string[] | null {
	const from = orderedIds.indexOf(id);
	if (from < 0) return null;
	const to = direction === 'up' ? from - 1 : from + 1;
	if (to < 0 || to >= orderedIds.length) return null;
	const next = [...orderedIds];
	[next[from], next[to]] = [next[to]!, next[from]!];
	return next;
}
