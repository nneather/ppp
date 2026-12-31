/**
 * One reading note on a paper or sermon. Client-safe. A note with a non-blank
 * `quote` on a source is a quote entry ([410]): `body` is the owner's comment
 * and may be ''. Plain notes have `quote` null.
 */
export type StudyNoteView = {
	id: string;
	sourceId: string | null;
	page: string | null;
	passageDisplay: string | null;
	bibleBook: string | null;
	chapter: number | null;
	verseStart: number | null;
	verseEnd: number | null;
	body: string;
	quote: string | null;
	/** Order among the source's quote entries; null on plain notes. */
	sortOrder: number | null;
	createdAt: string;
};

export type StudyNoteAnchorFields = {
	passage_display: string | null;
	bible_book: string | null;
	chapter: number | null;
	verse_start: number | null;
	verse_end: number | null;
};

/** True when the note carries a quote (a quote entry, [410]). */
export function noteHasQuote(note: { quote: string | null }): boolean {
	return (note.quote ?? '').trim().length > 0;
}

/** Quote entries for one source, in the order they arrived ([411]). */
export type StudyNoteQuoteGroup<T> = { sourceId: string | null; notes: T[] };

/**
 * Split the top Notes panel list into plain notes and quote entries grouped by
 * source ([411]). Quote entries also show under their source's Excerpts, so
 * the panel shows them as one compact row per source. Input order is kept for
 * plain notes, for groups (first appearance), and inside each group.
 */
export function splitStudyNotesForPanel<
	T extends { sourceId: string | null; quote: string | null }
>(notes: T[]): { plain: T[]; quoteGroups: StudyNoteQuoteGroup<T>[] } {
	const plain: T[] = [];
	const groups = new Map<string, StudyNoteQuoteGroup<T>>();
	for (const note of notes) {
		if (!noteHasQuote(note)) {
			plain.push(note);
			continue;
		}
		const key = note.sourceId ?? '';
		let group = groups.get(key);
		if (!group) {
			group = { sourceId: note.sourceId, notes: [] };
			groups.set(key, group);
		}
		group.notes.push(note);
	}
	return { plain, quoteGroups: [...groups.values()] };
}

/** Collapsed-header summary for the top Notes panel, e.g. "3 notes · 10 quotes". */
export function studyNotesSummary(counts: { plain: number; quotes: number }): string {
	const parts: string[] = [];
	if (counts.plain > 0) parts.push(`${counts.plain} ${counts.plain === 1 ? 'note' : 'notes'}`);
	if (counts.quotes > 0) parts.push(`${counts.quotes} ${counts.quotes === 1 ? 'quote' : 'quotes'}`);
	return parts.join(' · ');
}
