/**
 * Look up citation guidance for a list of books / essays ([387]).
 *
 * At most two round trips per 200 ids (books by id; essays with the parent
 * book's guidance). Used by paper source suggestion paths that only know ids:
 * set import, prior-paper import, and sermon default attach.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import {
	citationGuidanceNote,
	parseCitationGuidance,
	type CitationGuidance
} from '#lib/library/citation-guidance.ts';

export type GuidanceRef = { bookId: string | null; essayId: string | null };
export type GuidanceInfo = { guidance: CitationGuidance; note: string | null };

const CHUNK = 200;

/** `b:<id>` / `e:<id>`, the same shape as `refKey` / `catalogKey`. */
export function guidanceRefKey(ref: GuidanceRef): string {
	if (ref.essayId) return `e:${ref.essayId}`;
	if (ref.bookId) return `b:${ref.bookId}`;
	return '';
}

type GuidanceCols = { citation_guidance?: string | null; citation_guidance_note?: string | null };
type BookRow = GuidanceCols & { id: string };
type EssayRow = GuidanceCols & { id: string; books: GuidanceCols | GuidanceCols[] | null };

function chunks<T>(list: readonly T[]): T[][] {
	const out: T[][] = [];
	for (let i = 0; i < list.length; i += CHUNK) out.push(list.slice(i, i + CHUNK));
	return out;
}

/**
 * Effective guidance per ref key (an essay's own, else its parent book's).
 * Refs with no guidance are absent from the map. On a query error the error
 * is logged and those refs read as no guidance, so suggestions still load.
 */
export async function loadCitationGuidanceByRef(
	supabase: SupabaseClient,
	refs: readonly GuidanceRef[]
): Promise<Map<string, GuidanceInfo>> {
	const bookIds = [...new Set(refs.filter((r) => !r.essayId && r.bookId).map((r) => r.bookId!))];
	const essayIds = [...new Set(refs.filter((r) => r.essayId).map((r) => r.essayId!))];
	const out = new Map<string, GuidanceInfo>();

	const bookQueries = chunks(bookIds).map((ids) =>
		supabase.from('books').select('id, citation_guidance, citation_guidance_note').in('id', ids)
	);
	const essayQueries = chunks(essayIds).map((ids) =>
		supabase
			.from('essays')
			.select(
				`id, citation_guidance, citation_guidance_note,
				books!essays_parent_book_id_fkey ( citation_guidance, citation_guidance_note )`
			)
			.in('id', ids)
	);
	const [bookResults, essayResults] = await Promise.all([
		Promise.all(bookQueries),
		Promise.all(essayQueries)
	]);

	for (const res of bookResults) {
		if (res.error) {
			console.error('[citation-guidance] books', res.error);
			continue;
		}
		for (const row of (res.data ?? []) as unknown as BookRow[]) {
			const guidance = parseCitationGuidance(row.citation_guidance);
			if (guidance) {
				out.set(`b:${row.id}`, {
					guidance,
					note: citationGuidanceNote(row.citation_guidance_note)
				});
			}
		}
	}
	for (const res of essayResults) {
		if (res.error) {
			console.error('[citation-guidance] essays', res.error);
			continue;
		}
		for (const row of (res.data ?? []) as unknown as EssayRow[]) {
			const own = parseCitationGuidance(row.citation_guidance);
			if (own) {
				out.set(`e:${row.id}`, {
					guidance: own,
					note: citationGuidanceNote(row.citation_guidance_note)
				});
				continue;
			}
			const parent = Array.isArray(row.books) ? (row.books[0] ?? null) : row.books;
			const inherited = parseCitationGuidance(parent?.citation_guidance);
			if (inherited) {
				out.set(`e:${row.id}`, {
					guidance: inherited,
					note: citationGuidanceNote(parent?.citation_guidance_note)
				});
			}
		}
	}
	return out;
}
