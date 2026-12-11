/**
 * Number inputs bound with `bind:value` hand back a number (or null when empty),
 * not a string. Turn whatever the field holds into trimmed text so the search form
 * never calls string methods on a number.
 */
export function fieldText(value: unknown): string {
	if (value == null) return '';
	return String(value).trim();
}

/** Build the /library/search-passage query string from the form fields. */
export function passageSearchParams(opts: {
	bibleBook: unknown;
	chapter: unknown;
	verse: unknown;
	verseEnd: unknown;
	chapterEnd?: number | null;
	returnTo?: string | null;
}): URLSearchParams {
	const params = new URLSearchParams();
	const book = fieldText(opts.bibleBook);
	if (book) params.set('bible_book', book);
	const chapter = fieldText(opts.chapter);
	if (chapter) params.set('chapter', chapter);
	const verse = fieldText(opts.verse);
	if (verse) params.set('verse', verse);
	const verseEnd = fieldText(opts.verseEnd);
	if (verseEnd) params.set('verse_end', verseEnd);
	if (opts.chapterEnd != null) params.set('chapter_end', String(opts.chapterEnd));
	if (opts.returnTo) params.set('returnTo', opts.returnTo);
	return params;
}
