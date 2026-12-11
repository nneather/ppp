/**
 * Baker *Reformed Dogmatics* (Bavinck) combined scripture index → scripture rows.
 * One printed line is a passage, a tab, then hits `vol.page` separated by `,` / `;`
 * (`1:1\t2.123, 2.161; 3.28`). Pages are English-edition pages, per volume.
 * Each hit becomes one row routed to that volume's book.
 */
import {
	ALL_BIBLE_BOOK_NAMES,
	APOCRYPHA_BOOK_NAMES
} from '../../src/lib/library/bible-book-names.ts';

export const BAVINCK_BOOK_ALIASES: Record<string, string> = {
	'Song of Solomon': 'Song of Songs'
};

const KNOWN_BOOKS = new Set<string>([...ALL_BIBLE_BOOK_NAMES, ...APOCRYPHA_BOOK_NAMES]);
const SINGLE_CHAPTER_BOOKS = new Set(['Obadiah', 'Philemon', 'Jude', '2 John', '3 John']);
/** Section banners in the export that are not Bible books. */
const BANNERS = new Set([
	'Combined Scripture Index',
	'Old Testament',
	'Old Testament Apocrypha',
	'New Testament'
]);
const DASH = '[-–—]';

export type BavinckCitation = {
	bible_book: string;
	chapter_start: number;
	verse_start: number | null;
	chapter_end: number | null;
	verse_end: number | null;
	volume: string;
	page_start: string;
	page_end: string | null;
	review_note: string | null;
	needs_review: boolean;
};

export type BavinckParseFailure = { line: string; reason: string };
export type BavinckParseResult = {
	rows: BavinckCitation[];
	failures: BavinckParseFailure[];
	/** Hits repeated on one printed line, dropped. */
	duplicateHits: number;
};

/** Last chapter of books that an index line can run out of. */
const LAST_CHAPTER: Record<string, number> = { '1 Kings': 22 };

type Passage = {
	chapter_start: number;
	verse_start: number | null;
	chapter_end: number | null;
	verse_end: number | null;
	notes: string[];
	needsReview: boolean;
	/** A range that continues into the next book: `17–2 Kings 13`. */
	spill?: { book: string; chapter: number };
};

export function parseBavinckParagraphs(paras: readonly string[]): BavinckParseResult {
	let book: string | null = null;
	const rows: BavinckCitation[] = [];
	const failures: BavinckParseFailure[] = [];
	let duplicateHits = 0;

	for (const para of paras) {
		if (!para.includes('\t')) {
			if (BANNERS.has(para)) continue;
			const name = BAVINCK_BOOK_ALIASES[para] ?? para;
			if (KNOWN_BOOKS.has(name)) book = name;
			else failures.push({ line: para.slice(0, 160), reason: 'unknown heading' });
			continue;
		}
		const cols = para
			.split('\t')
			.map((c) => c.trim())
			.filter((c) => c.length > 0);
		if (cols.length !== 2) {
			failures.push({ line: para.slice(0, 160), reason: 'expected passage and hit columns' });
			continue;
		}
		if (!book) {
			failures.push({ line: para.slice(0, 160), reason: 'citation before a Bible book heading' });
			continue;
		}
		const passage = parsePassage(book, cols[0]!);
		if (!passage.ok) {
			failures.push({ line: `${book} ${cols[0]}`, reason: passage.reason });
			continue;
		}
		const seen = new Set<string>();
		for (const token of cols[1]!.split(/\s*[;,]\s*/)) {
			if (!token) continue;
			const hit = parseHit(token);
			if (!hit.ok) {
				failures.push({ line: `${book} ${cols[0]} => ${token}`, reason: hit.reason });
				continue;
			}
			const key = `${hit.volume}|${hit.pageStart}|${hit.pageEnd ?? ''}|${hit.note ?? ''}`;
			if (seen.has(key)) {
				duplicateHits += 1;
				continue;
			}
			seen.add(key);
			const p = passage.passage;
			const notes = [...p.notes, ...(hit.note ? [hit.note] : [])];
			rows.push({
				bible_book: book,
				chapter_start: p.chapter_start,
				verse_start: p.verse_start,
				chapter_end: p.chapter_end,
				verse_end: p.verse_end,
				volume: hit.volume,
				page_start: hit.pageStart,
				page_end: hit.pageEnd,
				review_note: notes.length > 0 ? notes.join('; ') : null,
				needs_review: p.needsReview
			});
			if (p.spill) {
				rows.push({
					bible_book: p.spill.book,
					chapter_start: 1,
					verse_start: null,
					chapter_end: p.spill.chapter,
					verse_end: null,
					volume: hit.volume,
					page_start: hit.pageStart,
					page_end: hit.pageEnd,
					review_note: notes.join('; ') || null,
					needs_review: true
				});
			}
		}
	}
	return { rows, failures, duplicateHits };
}

export function parseHit(
	raw: string
):
	| { ok: true; volume: string; pageStart: string; pageEnd: string | null; note: string | null }
	| { ok: false; reason: string } {
	const m = raw
		.trim()
		.match(new RegExp(`^([1-4])\\.(\\d{1,4})(?:${DASH}(\\d{1,4}))?(?:n(\\d+))?$`));
	if (!m) return { ok: false, reason: `unparsed hit ${raw}` };
	const start = m[2]!;
	let end: string | null = null;
	if (m[3]) {
		// `3.24–5` style abbreviations keep the leading digits of the start page.
		end = m[3].length < start.length ? start.slice(0, start.length - m[3].length) + m[3] : m[3];
		if (Number(end) <= Number(start)) return { ok: false, reason: `page range backwards ${raw}` };
	}
	return {
		ok: true,
		volume: m[1]!,
		pageStart: start,
		pageEnd: end,
		note: m[4] ? `n${m[4]}` : null
	};
}

function parsePassage(
	book: string,
	raw: string
): { ok: true; passage: Passage } | { ok: false; reason: string } {
	// 1 Kings "17–2 Kings 13": runs into the next book. Two rows, both flagged.
	const cross = raw.trim().match(new RegExp(`^(\\d+)${DASH}(\\d?\\s?[A-Z][A-Za-z]+)\\s+(\\d+)$`));
	if (!cross) return parsePassageInner(book, raw, [], false);
	const next = cross[2]!.trim();
	const last = LAST_CHAPTER[book];
	if (!last || !KNOWN_BOOKS.has(next)) return { ok: false, reason: `cross-book range ${raw}` };
	const res = parsePassageInner(book, `${cross[1]}\u2013${last}`, [raw.trim()], true);
	if (!res.ok) return res;
	return {
		ok: true,
		passage: { ...res.passage, spill: { book: next, chapter: Number(cross[3]) } }
	};
}

function parsePassageInner(
	book: string,
	raw: string,
	notes: string[],
	needsReview: boolean
): { ok: true; passage: Passage } | { ok: false; reason: string } {
	let core = raw.trim();

	const tag = core.match(/^(.*?)\s*(MT|LXX)$/);
	if (tag) {
		notes.push(tag[2]!);
		core = tag[1]!.trim();
	}

	let m = core.match(new RegExp(`^(\\d+):(\\d+)${DASH}(\\d+):(\\d+)$`));
	if (m) {
		return build({ c: m[1]!, v: m[2]! }, { c: m[3]!, v: m[4]! }, notes, needsReview, core);
	}
	m = core.match(new RegExp(`^(\\d+):(\\d+)${DASH}(\\d+)$`));
	if (m) return build({ c: m[1]!, v: m[2]! }, { c: m[1]!, v: m[3]! }, notes, needsReview, core);
	m = core.match(/^(\d+):(\d+)$/);
	if (m) return build({ c: m[1]!, v: m[2]! }, null, notes, needsReview, core);
	m = core.match(new RegExp(`^(\\d+)${DASH}(\\d+)$`));
	if (m) {
		if (SINGLE_CHAPTER_BOOKS.has(book)) {
			return build({ c: '1', v: m[1]! }, { c: '1', v: m[2]! }, notes, needsReview, core);
		}
		return build({ c: m[1]!, v: null }, { c: m[2]!, v: null }, notes, needsReview, core);
	}
	m = core.match(/^(\d+)$/);
	if (m) {
		if (SINGLE_CHAPTER_BOOKS.has(book))
			return build({ c: '1', v: m[1]! }, null, notes, needsReview, core);
		return build({ c: m[1]!, v: null }, null, notes, needsReview, core);
	}
	return { ok: false, reason: `unparsed passage ${raw}` };
}

type Point = { c: string; v: string | null };

function build(
	a: Point,
	b: Point | null,
	notes: string[],
	needsReview: boolean,
	core: string
): { ok: true; passage: Passage } | { ok: false; reason: string } {
	const ca = Number(a.c);
	const va = a.v == null ? null : Number(a.v);
	if (!ok(ca) || (va != null && !ok(va))) return { ok: false, reason: `bad passage ${core}` };
	if (!b) {
		return {
			ok: true,
			passage: {
				chapter_start: ca,
				verse_start: va,
				chapter_end: null,
				verse_end: null,
				notes,
				needsReview
			}
		};
	}
	const cb = Number(b.c);
	const vb = b.v == null ? null : Number(b.v);
	if (!ok(cb) || (vb != null && !ok(vb))) return { ok: false, reason: `bad passage ${core}` };
	if (cb < ca || (cb === ca && va != null && vb != null && vb < va)) {
		return { ok: false, reason: `passage backwards ${core}` };
	}
	if (cb === ca && va == null) {
		return {
			ok: true,
			passage: {
				chapter_start: ca,
				verse_start: null,
				chapter_end: null,
				verse_end: null,
				notes,
				needsReview
			}
		};
	}
	// verse_end is ignored unless chapter_end is set (compute_verse_abs).
	return {
		ok: true,
		passage: {
			chapter_start: ca,
			verse_start: va,
			chapter_end: cb,
			verse_end: vb,
			notes,
			needsReview
		}
	};
}

function ok(n: number): boolean {
	return Number.isInteger(n) && n >= 1 && n <= 200;
}
