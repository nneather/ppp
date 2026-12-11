import type { SupabaseClient } from '@supabase/supabase-js';
import type { EssayContributor, EssaySearchKind, EssaySearchResult } from '#lib/types/library.ts';
import {
	ESSAY_SEARCH_KINDS,
	ESSAY_SEARCH_PAGE_SIZE,
	type EssaySearchParams
} from '#lib/library/essay-search.ts';

type RpcRow = {
	essay_id: string;
	essay_title: string;
	page_start: string | null;
	page_end: string | null;
	book_id: string;
	book_title: string | null;
	book_subtitle: string | null;
	volume_number: string | null;
	series_id: string | null;
	series_name: string | null;
	kind: string;
	contributors: EssayContributor[] | null;
	total_count: number | string;
};

export function mapEssaySearchRpcRow(r: RpcRow): EssaySearchResult {
	const kind = (ESSAY_SEARCH_KINDS as readonly string[]).includes(r.kind)
		? (r.kind as EssaySearchKind)
		: 'essay';
	return {
		id: r.essay_id,
		essay_title: r.essay_title,
		page_start: r.page_start,
		page_end: r.page_end,
		book_id: r.book_id,
		book_title: r.book_title,
		book_subtitle: r.book_subtitle,
		volume_number: r.volume_number,
		series_id: r.series_id,
		series_name: r.series_name,
		kind,
		contributors: Array.isArray(r.contributors) ? r.contributors : []
	};
}

/** One page of detailed essay search (`search_essays` RPC; RLS applies to the caller). */
export async function searchEssays(
	supabase: SupabaseClient,
	p: EssaySearchParams,
	pageSize = ESSAY_SEARCH_PAGE_SIZE
): Promise<{ results: EssaySearchResult[]; total: number }> {
	const { data, error } = await supabase.rpc('search_essays', {
		p_q: p.q || null,
		p_person: p.person || null,
		p_book_id: p.bookId,
		p_series_id: p.seriesId,
		p_kind: p.kind,
		p_include_unowned: p.includeUnowned,
		p_limit: pageSize,
		p_offset: (p.page - 1) * pageSize
	});
	if (error) {
		console.error('[searchEssays]', error);
		return { results: [], total: 0 };
	}
	const rows = (data ?? []) as RpcRow[];
	return {
		results: rows.map(mapEssaySearchRpcRow),
		total: rows.length > 0 ? Number(rows[0].total_count) : 0
	};
}

/**
 * How many essay / article rows match a main-search query — drives the
 * "N articles also match" hint on `/library`. Returns 0 on error or blank query.
 */
export async function countEssayMatches(
	supabase: SupabaseClient,
	qRaw: string,
	opts: { includeUnowned?: boolean } = {}
): Promise<number> {
	const q = qRaw.trim();
	if (!q) return 0;
	const { data, error } = await supabase.rpc('search_essays', {
		p_q: q,
		p_include_unowned: opts.includeUnowned === true,
		p_limit: 1,
		p_offset: 0
	});
	if (error) {
		console.error('[countEssayMatches]', error);
		return 0;
	}
	const rows = (data ?? []) as RpcRow[];
	return rows.length > 0 ? Number(rows[0].total_count) : 0;
}

export type EssaySeriesOption = { id: string; name: string; count: number };

export async function loadEssaySeriesOptions(
	supabase: SupabaseClient
): Promise<EssaySeriesOption[]> {
	const { data, error } = await supabase.rpc('essay_series_options');
	if (error) {
		console.error('[loadEssaySeriesOptions]', error);
		return [];
	}
	return (
		(data ?? []) as { series_id: string; series_name: string; essay_count: number | string }[]
	).map((r) => ({ id: r.series_id, name: r.series_name, count: Number(r.essay_count) }));
}
