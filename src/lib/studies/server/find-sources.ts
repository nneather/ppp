/**
 * Evidence gathering for "Find sources" on a paper.
 *
 * Runs only when the drawer opens (`/studies/find-sources.json`), so the paper
 * page itself never waits on it. Round trips, all in parallel where possible:
 *   1. paper row, structured passages, attached sources
 *   2. per passage: `search_scripture_refs` (same RPC as /library/search-passage)
 *   3. commentary shelves for every Bible book on the paper
 *   4. essay titles and outline labels that share a topic word
 *   5. one lookup each for the books / essays the index rows point at
 * Ranking and wording live in `#lib/studies/find-sources.ts` (pure, tested).
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { authorsLabelForBook } from '#lib/library/authors-label.ts';
import { citationGuidanceNote, parseCitationGuidance } from '#lib/library/citation-guidance.ts';
import { uniqueBibleBooks } from '#lib/sermons/commentary-books.ts';
import { loadCommentaryShelves } from '#lib/sermons/server/commentary-shelf.ts';
import {
	FIND_RESULT_LIMIT,
	NON_RESEARCH_GENRES,
	classifyScriptureRow,
	formatScriptureRow,
	matchedKeywords,
	pageLabel,
	rankFindHits,
	targetKey,
	topicKeywords,
	type FindEvidence,
	type FindHit,
	type FindSourcesResult,
	type FindTarget
} from '#lib/studies/find-sources.ts';
import { studyPassageRanges, type StudyPassageRange } from '#lib/studies/passage-ranges.ts';
import { loadPrimaryStudyPassages } from '#lib/studies/server/passage-section-suggest.ts';
import type { PersonRow } from '#lib/types/library.ts';

const MAX_RANGES = 12;
const TEXT_ROW_LIMIT = 600;

type RefRow = {
	book_id: string | null;
	essay_id: string | null;
	book_title: string | null;
	book_volume_number: string | null;
	bible_book: string;
	chapter_start: number | null;
	verse_start: number | null;
	chapter_end: number | null;
	verse_end: number | null;
	page_start: string | null;
};

type SeriesEmbed = { abbreviation: string | null; deleted_at: string | null };
type BookInfo = {
	id: string;
	title: string | null;
	volume_number: string | null;
	genre: string | null;
	owned: boolean;
	deleted_at: string | null;
	citation_guidance?: string | null;
	citation_guidance_note?: string | null;
	series: SeriesEmbed | SeriesEmbed[] | null;
};
type EssayInfo = {
	id: string;
	essay_title: string;
	page_start: string | null;
	deleted_at: string | null;
	citation_guidance?: string | null;
	citation_guidance_note?: string | null;
	books: BookInfo | BookInfo[] | null;
};
type OutlineRow = {
	book_id: string;
	label: string | null;
	locator: string | null;
	page_start: number | string | null;
	books: BookInfo | BookInfo[] | null;
};

function one<T>(value: T | T[] | null | undefined): T | null {
	if (value == null) return null;
	return Array.isArray(value) ? (value[0] ?? null) : value;
}

function volumeLabel(book: BookInfo): string | null {
	const series = one(book.series);
	const abbr = series && !series.deleted_at ? series.abbreviation?.trim() : null;
	const vol = book.volume_number?.trim();
	if (abbr) return vol ? `${abbr} ${vol}` : abbr;
	return vol ? `vol. ${vol}` : null;
}

const BOOK_SELECT = `id, title, volume_number, genre, owned, deleted_at, citation_guidance, citation_guidance_note, series ( abbreviation, deleted_at )`;
const ESSAY_SELECT = `id, essay_title, page_start, deleted_at, citation_guidance, citation_guidance_note,
	books!essays_parent_book_id_fkey ( ${BOOK_SELECT} )`;

type GuidanceCols = { citation_guidance?: string | null; citation_guidance_note?: string | null };

/** Guidance fields for a target: the essay's own, else the parent book's ([387]). */
function guidanceFields(
	own: GuidanceCols | null,
	parent?: GuidanceCols | null
): Pick<FindTarget, 'citationGuidance' | 'citationGuidanceNote'> {
	for (const row of [own, parent]) {
		const guidance = parseCitationGuidance(row?.citation_guidance);
		if (guidance) {
			return { citationGuidance: guidance, citationGuidanceNote: citationGuidanceNote(row?.citation_guidance_note) };
		}
	}
	return {};
}

function rangeLabel(range: StudyPassageRange): string {
	const row = {
		chapter_start: range.chapter,
		verse_start: range.verse,
		chapter_end: range.chapterEnd,
		verse_end: range.verseEnd
	};
	return formatScriptureRow(range.bibleBook, row);
}

function orFilter(column: string, keywords: readonly string[]): string {
	// Keywords are lowercase letters only (see topicKeywords), so no escaping is needed.
	return keywords.map((keyword) => `${column}.ilike.%${keyword}%`).join(',');
}

export async function loadFindSources(
	supabase: SupabaseClient,
	paperId: string,
	typedWords: string | null
): Promise<FindSourcesResult | null> {
	const parent = { kind: 'paper' as const, id: paperId };
	const [paperRes, passageRows, attachedRes] = await Promise.all([
		supabase
			.from('papers')
			.select('id, title, topic, passage_display')
			.eq('id', paperId)
			.is('deleted_at', null)
			.maybeSingle(),
		loadPrimaryStudyPassages(supabase, parent),
		supabase
			.from('study_sources')
			.select('book_id, essay_id')
			.eq('paper_id', paperId)
			.is('deleted_at', null)
	]);
	const paper = paperRes.data as {
		title: string;
		topic: string | null;
		passage_display: string | null;
	} | null;
	if (!paper) return null;
	if (attachedRes.error) console.error('[find-sources] attached', attachedRes.error);

	const attachedKeys = new Set<string>();
	for (const row of (attachedRes.data ?? []) as { book_id: string | null; essay_id: string | null }[]) {
		if (row.book_id) attachedKeys.add(targetKey('book', row.book_id));
		if (row.essay_id) attachedKeys.add(targetKey('essay', row.essay_id));
	}

	const ranges = studyPassageRanges(paper.passage_display, passageRows).slice(0, MAX_RANGES);
	const passageLabel = ranges.length > 0 ? ranges.map(rangeLabel).join('; ') : null;
	const keywords = topicKeywords(typedWords?.trim() ? typedWords : (paper.topic ?? ''));

	if (ranges.length === 0 && keywords.length === 0) {
		return { hits: [], keywords, passageLabel, attachedHidden: 0, error: null };
	}

	const bibleBooks = uniqueBibleBooks(ranges.map((range) => range.bibleBook));
	const errors: string[] = [];

	const [refResults, shelvesRes, essayRes, outlineRes] = await Promise.all([
		Promise.all(
			ranges.map(async (range) => {
				const { data, error } = await supabase.rpc('search_scripture_refs', {
					p_bible_book: range.bibleBook,
					p_chapter: range.chapter ?? undefined,
					p_verse: range.verse ?? undefined,
					p_chapter_end: range.chapterEnd ?? undefined,
					p_verse_end: range.verseEnd ?? undefined
				});
				if (error) errors.push(error.message);
				return { range, rows: (data ?? []) as RefRow[] };
			})
		),
		bibleBooks.length > 0
			? loadCommentaryShelves(supabase, bibleBooks)
			: Promise.resolve({ shelves: [], error: null }),
		keywords.length > 0
			? supabase
					.from('essays')
					.select(ESSAY_SELECT)
					.is('deleted_at', null)
					.or(orFilter('essay_title', keywords))
					.limit(TEXT_ROW_LIMIT)
			: Promise.resolve({ data: [], error: null }),
		keywords.length > 0
			? supabase
					.from('book_outline_sections')
					.select(`book_id, label, locator, page_start, books!inner ( ${BOOK_SELECT} )`)
					.is('deleted_at', null)
					.or(orFilter('label', keywords))
					.limit(TEXT_ROW_LIMIT)
			: Promise.resolve({ data: [], error: null })
	]);
	if (shelvesRes.error) console.error('[find-sources] shelves', shelvesRes.error);
	if (essayRes.error) errors.push(essayRes.error.message);
	if (outlineRes.error) errors.push(outlineRes.error.message);

	// Index rows point at books and essays by id only. Look both up once.
	const refBookIds = new Set<string>();
	const refEssayIds = new Set<string>();
	for (const { rows } of refResults) {
		for (const row of rows) {
			if (row.book_id) refBookIds.add(row.book_id);
			else if (row.essay_id) refEssayIds.add(row.essay_id);
		}
	}
	const [refBooksRes, refEssaysRes] = await Promise.all([
		refBookIds.size
			? supabase.from('books').select(BOOK_SELECT).in('id', [...refBookIds]).is('deleted_at', null)
			: Promise.resolve({ data: [], error: null }),
		refEssayIds.size
			? supabase
					.from('essays')
					.select(ESSAY_SELECT)
					.in('id', [...refEssayIds])
					.is('deleted_at', null)
			: Promise.resolve({ data: [], error: null })
	]);
	if (refBooksRes.error) errors.push(refBooksRes.error.message);
	if (refEssaysRes.error) errors.push(refEssaysRes.error.message);
	const refBooks = new Map(((refBooksRes.data ?? []) as unknown as BookInfo[]).map((b) => [b.id, b]));
	const refEssays = new Map(
		((refEssaysRes.data ?? []) as unknown as EssayInfo[]).map((e) => [e.id, e])
	);

	const evidence: FindEvidence[] = [];

	function bookTarget(book: BookInfo): FindTarget {
		return {
			kind: 'book',
			id: book.id,
			title: (book.title ?? '').trim() || 'Untitled',
			subtitle: volumeLabel(book),
			...guidanceFields(book)
		};
	}
	function essayTarget(essay: EssayInfo, parent: BookInfo | null): FindTarget {
		const where = parent ? [parent.title?.trim(), parent.volume_number ? `vol. ${parent.volume_number}` : null] : [];
		return {
			kind: 'essay',
			id: essay.id,
			title: essay.essay_title,
			subtitle: where.filter(Boolean).join(', ') || null,
			...guidanceFields(essay, parent)
		};
	}

	// 1. Scripture index: exact verse vs whole chapter.
	for (const { range, rows } of refResults) {
		const passage = rangeLabel(range);
		for (const row of rows) {
			const kind = classifyScriptureRow(row, range);
			const ref = `${formatScriptureRow(row.bible_book, row)}${pageLabel(row.page_start)}`;
			if (row.book_id) {
				const book = refBooks.get(row.book_id);
				if (!book || !book.owned) continue;
				evidence.push({ target: bookTarget(book), reason: kind, distinct: passage, detail: ref });
			} else if (row.essay_id) {
				const essay = refEssays.get(row.essay_id);
				const parent = one(essay?.books);
				if (!essay || !parent || parent.deleted_at || !parent.owned) continue;
				evidence.push({ target: essayTarget(essay, parent), reason: kind, distinct: passage, detail: ref });
			}
		}
	}

	// 2. Commentary shelf for every Bible book on the paper.
	for (const shelf of shelvesRes.shelves) {
		for (const hit of shelf.commentaries) {
			if (hit.shelfDismissed) continue;
			const label = [hit.seriesLabel, hit.authorShort].filter(Boolean).join(' · ');
			const guidance = hit.citationGuidance ? { citationGuidance: hit.citationGuidance } : {};
			const target: FindTarget =
				hit.kind === 'essay' && hit.essayId
					? { kind: 'essay', id: hit.essayId, title: hit.title, subtitle: label || null, ...guidance }
					: { kind: 'book', id: hit.bookId, title: hit.title, subtitle: label || null, ...guidance };
			evidence.push({
				target,
				reason: 'commentary',
				distinct: shelf.bibleBook,
				detail: shelf.bibleBook
			});
		}
	}

	// 3. Article titles that start with a topic word.
	for (const essay of (essayRes.data ?? []) as unknown as EssayInfo[]) {
		const parent = one(essay.books);
		if (!parent || parent.deleted_at || !parent.owned) continue;
		if (parent.genre && NON_RESEARCH_GENRES.has(parent.genre)) continue;
		const matched = matchedKeywords(essay.essay_title, keywords);
		if (matched.length === 0) continue;
		const where = `${volumeLabel(parent) ?? parent.title ?? ''}${pageLabel(essay.page_start)}`.trim();
		for (const word of matched) {
			evidence.push({
				target: essayTarget(essay, parent),
				reason: 'title',
				distinct: word,
				detail: word === matched[0] ? `“${matched.join('”, “')}”${where ? ` (${where})` : ''}` : ''
			});
		}
	}

	// 4. Outline labels that start with a topic word.
	for (const row of (outlineRes.data ?? []) as unknown as OutlineRow[]) {
		const book = one(row.books);
		if (!book || book.deleted_at || !book.owned || !row.label) continue;
		if (book.genre && NON_RESEARCH_GENRES.has(book.genre)) continue;
		const matched = matchedKeywords(row.label, keywords);
		if (matched.length === 0) continue;
		const short = row.label.length > 70 ? `${row.label.slice(0, 67)}…` : row.label;
		const loc = row.locator ? `${row.locator} ` : '';
		for (const word of matched) {
			evidence.push({
				target: bookTarget(book),
				reason: 'outline',
				distinct: word,
				detail: `${loc}${short}${row.page_start != null ? ` p. ${row.page_start}` : ''}`
			});
		}
	}

	const { hits, attachedHidden, avoidedHidden } = rankFindHits(evidence, attachedKeys, FIND_RESULT_LIMIT);

	// Authors for the book hits that survive ranking: one extra round trip.
	const bookHitIds = hits.filter((hit) => hit.kind === 'book').map((hit) => hit.id);
	if (bookHitIds.length > 0) {
		const authorsRes = await supabase
			.from('book_authors')
			.select('book_id, person_id, sort_order, role')
			.in('book_id', bookHitIds);
		if (authorsRes.error) console.error('[find-sources] authors', authorsRes.error);
		const rows = (authorsRes.data ?? []) as {
			book_id: string;
			person_id: string;
			sort_order: number;
			role: string;
		}[];
		const personIds = [...new Set(rows.map((row) => row.person_id))];
		const peopleRes = personIds.length
			? await supabase
					.from('people')
					.select('id, first_name, middle_name, last_name, suffix, aliases')
					.in('id', personIds)
					.is('deleted_at', null)
			: { data: [], error: null };
		const people = new Map<string, PersonRow>();
		for (const p of (peopleRes.data ?? []) as {
			id: string;
			first_name: string | null;
			middle_name: string | null;
			last_name: string;
			suffix: string | null;
			aliases: string[] | null;
		}[]) {
			people.set(p.id, { ...p, aliases: Array.isArray(p.aliases) ? p.aliases : [] });
		}
		for (const hit of hits) {
			if (hit.kind !== 'book') continue;
			const label = authorsLabelForBook(
				rows.filter((row) => row.book_id === hit.id),
				people
			);
			if (label) hit.subtitle = [label, hit.subtitle].filter(Boolean).join(' · ');
		}
	}

	return {
		hits,
		keywords,
		passageLabel,
		attachedHidden,
		avoidedHidden,
		error: errors.length > 0 ? errors[0]! : null
	};
}
