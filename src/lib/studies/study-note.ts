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
