/**
 * "Find sources" for a paper: pure ranking and wording.
 *
 * Four kinds of evidence point at a library book or article:
 *   commentary  Bible-book coverage tag (the commentary shelf)
 *   exact       scripture index row on a verse inside the paper's passages
 *   chapter     scripture index row on the whole chapter (or a chapter span)
 *   title       article (essay) title shares a word with the paper's topic
 *   outline     book outline label shares a word with the paper's topic
 *
 * Evidence for the same book or article is merged, scored, and sorted. The
 * loader (`server/find-sources.ts`) gathers evidence; this file never
 * touches the database so it can be tested on its own.
 */
import { BIBLE_BOOK_NAMES } from '#lib/library/bible-book-names.ts';
import type { CitationGuidance } from '#lib/library/citation-guidance.ts';
import type { StudyPassageRange } from '#lib/studies/passage-ranges.ts';

export type FindReason = 'exact' | 'commentary' | 'chapter' | 'title' | 'outline';

export const FIND_REASON_LABELS: Record<FindReason, string> = {
	exact: 'Exact verse',
	commentary: 'Commentary',
	chapter: 'Whole chapter',
	title: 'Article title',
	outline: 'Outline'
};

/** Higher is better. Exact verse beats a commentary tag beats the rest. */
const BASE_SCORE: Record<FindReason, number> = {
	exact: 100,
	commentary: 60,
	chapter: 35,
	title: 30,
	outline: 25
};
/** Each further passage, Bible book, or keyword adds a little. */
const EXTRA_SCORE: Record<FindReason, number> = {
	exact: 15,
	commentary: 10,
	chapter: 5,
	title: 10,
	outline: 5
};

export type FindTarget = {
	kind: 'book' | 'essay';
	/** Book id or essay id. */
	id: string;
	title: string;
	/** Series, volume, parent book, author: one short line. */
	subtitle: string | null;
	/**
	 * Effective citation guidance (an article's own, else its parent book's).
	 * `avoid` targets never become hits; `historic_only` hits carry the badge ([387]).
	 */
	citationGuidance?: CitationGuidance | null;
	citationGuidanceNote?: string | null;
};

export type FindEvidence = {
	target: FindTarget;
	reason: FindReason;
	/** What makes the reason distinct: a passage, a Bible book, or a keyword. */
	distinct: string;
	/** Short human text, e.g. "Revelation 21:18–21 p. 719". */
	detail: string;
};

export type FindHit = FindTarget & {
	key: string;
	score: number;
	reasons: FindReason[];
	/** At most `DETAIL_LIMIT` lines, then "+N more". */
	details: string[];
	moreDetails: number;
};

export type FindSourcesResult = {
	hits: FindHit[];
	/** Words searched in article titles and outlines. Editable in the drawer. */
	keywords: string[];
	passageLabel: string | null;
	attachedHidden: number;
	/** Matches left out because they are marked `avoid` (dated). */
	avoidedHidden?: number;
	error: string | null;
};

export const DETAIL_LIMIT = 3;
/** Rows the loader returns. The panel reveals them a few at a time. */
export const FIND_RESULT_LIMIT = 80;
export const FIND_PAGE_SIZE = 8;

export function targetKey(kind: 'book' | 'essay', id: string): string {
	return `${kind}:${id}`;
}

// ---------- keywords -------------------------------------------------------

const STOPWORDS = new Set([
	'about',
	'also',
	'and',
	'annotated',
	'between',
	'from',
	'imagery',
	'into',
	'paper',
	'study',
	'studies',
	'that',
	'their',
	'them',
	'then',
	'there',
	'these',
	'this',
	'those',
	'translation',
	'with',
	'word',
	'words',
	'exegesis',
	'exegetical',
	'theme',
	'themes',
	'the',
	'for',
	'new',
	'old'
]);

const IRREGULAR_STEMS: Record<string, string> = {
	women: 'wom',
	woman: 'wom',
	womens: 'wom',
	wives: 'wife',
	men: 'man'
};

/** Canon book names that are also plain words. Kept as search words. */
const PLAIN_WORD_BOOK_NAMES = new Set(['numbers', 'judges', 'song', 'songs']);

/** Words that are Bible book names. The scripture index already covers those. */
const BIBLE_NAME_WORDS: Set<string> = (() => {
	const out = new Set<string>();
	for (const name of BIBLE_BOOK_NAMES) {
		for (const part of name.toLowerCase().split(/[^a-z]+/)) {
			if (part.length >= 3 && !PLAIN_WORD_BOOK_NAMES.has(part)) out.add(part);
		}
	}
	return out;
})();

function stem(word: string): string {
	const irregular = IRREGULAR_STEMS[word];
	if (irregular) return irregular;
	let out = word;
	for (const suffix of ['ments', 'ment', 'ings', 'ing', 'ies', 'ed', 'es', 'ry', 'ly', 's']) {
		if (suffix === 's' && out.endsWith('ss')) continue;
		if (out.length - suffix.length >= 4 && out.endsWith(suffix)) {
			out = out.slice(0, -suffix.length);
			if (suffix === 'ies') out += 'y';
			break;
		}
	}
	return out;
}

/**
 * Search words from the paper topic (or a typed override).
 * Lowercase stems, 4+ letters, no stop words, no Bible book names.
 * Capped so the loader's OR filters stay small.
 */
export function topicKeywords(text: string | null | undefined, max = 10): string[] {
	const words = (text ?? '')
		.toLowerCase()
		.replace(/[’']s\b/g, '')
		.split(/[^a-z]+/)
		.filter((word) => word.length >= 3);
	const out: string[] = [];
	for (const word of words) {
		if (STOPWORDS.has(word) || BIBLE_NAME_WORDS.has(word)) continue;
		const base = stem(word);
		if (base.length < 3 || out.includes(base)) continue;
		out.push(base);
		if (out.length >= max) break;
	}
	return out;
}

/** Keywords that start a word in `text` ("dress" matches "Dress" but not "Address"). */
export function matchedKeywords(text: string, keywords: readonly string[]): string[] {
	const lower = text.toLowerCase();
	return keywords.filter((keyword) => new RegExp(`(^|[^a-z])${keyword}`).test(lower));
}

// ---------- scripture hits -------------------------------------------------

export type ScriptureRow = {
	chapter_start: number | null;
	verse_start: number | null;
	chapter_end: number | null;
	verse_end: number | null;
};

function rangeNamesVerses(range: StudyPassageRange): boolean {
	return range.verse != null || range.verseEnd != null;
}

/**
 * An index row already known to overlap a paper passage is "exact" when it
 * names a verse. A whole-chapter or chapter-span row is only "chapter" when
 * the paper passage itself is narrower than a chapter.
 */
export function classifyScriptureRow(
	row: ScriptureRow,
	range: StudyPassageRange
): 'exact' | 'chapter' {
	if (row.verse_start != null) return 'exact';
	return rangeNamesVerses(range) ? 'chapter' : 'exact';
}

/** "Revelation 21:18–21", "Revelation 17–18", "1 Peter 3". */
export function formatScriptureRow(bibleBook: string, row: ScriptureRow): string {
	const { chapter_start: c1, verse_start: v1, chapter_end: c2, verse_end: v2 } = row;
	if (c1 == null) return bibleBook;
	const start = v1 != null ? `${c1}:${v1}` : `${c1}`;
	if (c2 == null || (c2 === c1 && v2 == null) || (c2 === c1 && v2 === v1)) return `${bibleBook} ${start}`;
	if (c2 === c1) return `${bibleBook} ${c1}:${v1 ?? 1}–${v2}`;
	return `${bibleBook} ${start}–${v2 != null ? `${c2}:${v2}` : c2}`;
}

export function pageLabel(page: string | null | undefined): string {
	const p = page?.trim();
	return p ? ` p. ${p}` : '';
}

// ---------- merge + rank ---------------------------------------------------

/**
 * Merge evidence per book or article, score it, drop anything already
 * attached, drop anything marked `avoid`, and sort best first.
 * `attachedKeys` holds `targetKey()` values. Attached wins over avoided in the
 * counts: a source already on the paper is never hidden by guidance.
 */
export function rankFindHits(
	evidence: readonly FindEvidence[],
	attachedKeys: ReadonlySet<string>,
	limit = FIND_RESULT_LIMIT
): { hits: FindHit[]; attachedHidden: number; avoidedHidden: number } {
	type Acc = {
		target: FindTarget;
		avoided: boolean;
		byReason: Map<FindReason, Map<string, string>>;
	};
	const merged = new Map<string, Acc>();
	for (const item of evidence) {
		const key = targetKey(item.target.kind, item.target.id);
		let acc = merged.get(key);
		if (!acc) {
			acc = { target: item.target, avoided: false, byReason: new Map() };
			merged.set(key, acc);
		} else if (acc.target.citationGuidance == null && item.target.citationGuidance != null) {
			acc.target = {
				...acc.target,
				citationGuidance: item.target.citationGuidance,
				citationGuidanceNote: item.target.citationGuidanceNote ?? null
			};
		}
		if (item.target.citationGuidance === 'avoid') acc.avoided = true;
		let distinct = acc.byReason.get(item.reason);
		if (!distinct) {
			distinct = new Map();
			acc.byReason.set(item.reason, distinct);
		}
		if (!distinct.has(item.distinct)) distinct.set(item.distinct, item.detail);
	}

	const hits: FindHit[] = [];
	let attachedHidden = 0;
	let avoidedHidden = 0;
	const reasonOrder: FindReason[] = ['exact', 'commentary', 'chapter', 'title', 'outline'];
	for (const [key, acc] of merged) {
		if (attachedKeys.has(key)) {
			attachedHidden += 1;
			continue;
		}
		if (acc.avoided) {
			avoidedHidden += 1;
			continue;
		}
		let score = 0;
		const reasons: FindReason[] = [];
		const lines: string[] = [];
		for (const reason of reasonOrder) {
			const distinct = acc.byReason.get(reason);
			if (!distinct) continue;
			reasons.push(reason);
			score += BASE_SCORE[reason] + EXTRA_SCORE[reason] * (distinct.size - 1);
			const details = [...distinct.values()].filter((line) => line.length > 0);
			if (details.length > 0) lines.push(`${FIND_REASON_LABELS[reason]}: ${details.join('; ')}`);
		}
		hits.push({
			...acc.target,
			key,
			score,
			reasons,
			details: lines.slice(0, DETAIL_LIMIT),
			moreDetails: Math.max(0, lines.length - DETAIL_LIMIT)
		});
	}
	hits.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
	return { hits: hits.slice(0, limit), attachedHidden, avoidedHidden };
}

/** First `count` rows of the ranked list; used by "Show more". */
export function visibleHits<T>(hits: readonly T[], shown: number): T[] {
	return hits.slice(0, Math.max(0, shown));
}

/** Parent-book genres whose article titles are not research material. */
export const NON_RESEARCH_GENRES: ReadonlySet<string> = new Set([
	'Literature',
	'Poetry',
	'Drama',
	'Science',
	'Business',
	'Reference'
]);
