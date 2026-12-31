/**
 * Passages on the `/library/systematics.json` query string.
 * One `passage` param per range: `Book|chapter|verse|chapterEnd|verseEnd`.
 */
export type SystematicsPassageQuery = {
	bibleBook: string;
	chapter: number | null;
	verse: number | null;
	chapterEnd: number | null;
	verseEnd: number | null;
};

/** One study never lists this many ranges. Keeps a bad URL from fanning out. */
export const SYSTEMATICS_PASSAGE_LIMIT = 50;

function intOrNull(raw: string | undefined): number | null {
	const n = Number.parseInt(raw ?? '', 10);
	return Number.isFinite(n) ? n : null;
}

export function appendSystematicsPassages(
	params: URLSearchParams,
	passages: readonly SystematicsPassageQuery[]
): void {
	for (const p of passages) {
		params.append(
			'passage',
			[p.bibleBook, p.chapter, p.verse, p.chapterEnd, p.verseEnd].map((v) => v ?? '').join('|')
		);
	}
}

export function readSystematicsPassages(params: URLSearchParams): SystematicsPassageQuery[] {
	return params
		.getAll('passage')
		.slice(0, SYSTEMATICS_PASSAGE_LIMIT)
		.flatMap((raw) => {
			const [book, chapter, verse, chapterEnd, verseEnd] = raw.split('|');
			const bibleBook = book?.trim() ?? '';
			if (!bibleBook) return [];
			return [
				{
					bibleBook,
					chapter: intOrNull(chapter),
					verse: intOrNull(verse),
					chapterEnd: intOrNull(chapterEnd),
					verseEnd: intOrNull(verseEnd)
				}
			];
		});
}
