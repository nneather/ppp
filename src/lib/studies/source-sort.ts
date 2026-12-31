/**
 * Display order for study sources on paper and sermon pages ([411]).
 *
 * Default: author last name, then title. The author is the one the
 * bibliography sorts on (`paper-bibliography.ts`): the essay or article
 * author for essays and journal articles, the book's first author (or first
 * editor when it has no author) for whole books. Leading "The" / "A" / "An"
 * (and German articles) are ignored via `titleSortKey`.
 *
 * Sources with no author take their title in the author's place (Turabian
 * 16.2.2.1), so an unsigned dictionary article files under its title rather
 * than ahead of every signed source.
 *
 * Gut-feel mode sorts Key → Maybe → unrated → Skip first, then the same
 * author/title order. Ties keep their incoming (created_at) order.
 */
import { titleSortKey } from '#lib/library/title-sort.ts';
import { bibliographySortLastName } from '#lib/library/turabian/index.ts';
import type { PaperSourceView } from './paper-sources';
import { studyTriageRank } from './source-triage';

export type StudySourceSortMode = 'author' | 'triage';

export type StudySourceSortKey = {
	/** Lowercased first author/editor last name, or the title key when unsigned. */
	primary: string;
	/** Title with leading articles stripped, lowercased. */
	title: string;
};

function rawTitle(source: PaperSourceView): string | null {
	if (source.kind === 'book') return source.citation.title;
	if (source.kind === 'essay') return source.essay.essay_title;
	return source.article.title;
}

function lastName(source: PaperSourceView): string {
	if (source.kind === 'book') return bibliographySortLastName(source.citation.authors ?? []);
	if (source.kind === 'essay') return bibliographySortLastName(source.essay.authors ?? []);
	return bibliographySortLastName(source.article.authors ?? []);
}

export function studySourceSortKey(source: PaperSourceView): StudySourceSortKey {
	const title = titleSortKey(rawTitle(source));
	const last = lastName(source);
	return { primary: last || title, title };
}

function compareKeys(a: StudySourceSortKey, b: StudySourceSortKey): number {
	const p = a.primary.localeCompare(b.primary);
	if (p !== 0) return p;
	return a.title.localeCompare(b.title);
}

/** New array, stable. Does not mutate `sources`. */
export function sortStudySources<T extends PaperSourceView>(
	sources: readonly T[],
	mode: StudySourceSortMode = 'author'
): T[] {
	const keyed = sources.map((source, index) => ({
		source,
		index,
		key: studySourceSortKey(source),
		rank: mode === 'triage' ? studyTriageRank(source.triageRating) : 0
	}));
	keyed.sort((a, b) => {
		if (a.rank !== b.rank) return a.rank - b.rank;
		const k = compareKeys(a.key, b.key);
		return k !== 0 ? k : a.index - b.index;
	});
	return keyed.map((k) => k.source);
}

/** Hide-Skip filter. Off by default: Skip stays visible (dimmed) on the card. */
export function filterStudySources<T extends PaperSourceView>(
	sources: readonly T[],
	opts: { hideSkip?: boolean } = {}
): T[] {
	if (!opts.hideSkip) return [...sources];
	return sources.filter((source) => source.triageRating !== 'skip');
}
