import type { SupabaseClient } from '@supabase/supabase-js';
import { ymdInChicago } from '$lib/invoicing/chicago-date';
import type { WeekView, WeekendItemRow } from '$lib/types/weekends';
import {
	addWeeks,
	busyLevel,
	rollingSundays,
	sundaysBetween,
	sundaysInYear,
	weekKeyFor
} from '$lib/weekends/weeks';

export const UPCOMING_WEEKS = 8;

export type WeekendsPageData = {
	/** null = rolling view (recent past + ~6 months ahead). */
	year: number | null;
	years: number[];
	today: string;
	currentWeek: string;
	weeks: WeekView[];
	upcoming: WeekView[];
	loadError: string | null;
};

type WeekendDbRow = {
	id: string;
	week_of: string;
	note: string | null;
	weekend_items: (WeekendItemRow & { deleted_at: string | null })[] | null;
};

async function fetchWeeks(
	supabase: SupabaseClient,
	from: string,
	to: string
): Promise<{ rows: WeekendDbRow[]; error: string | null }> {
	const { data, error } = await supabase
		.from('weekends')
		.select(
			'id, week_of, note, weekend_items(id, weekend_id, text, is_tentative, sort_order, starts_on, ends_on, deleted_at)'
		)
		.gte('week_of', from)
		.lte('week_of', to)
		.is('deleted_at', null)
		.order('week_of', { ascending: true });
	if (error) {
		console.error('[weekends] load', error);
		return { rows: [], error: 'Could not load weekends.' };
	}
	return { rows: (data ?? []) as unknown as WeekendDbRow[], error: null };
}

/** Fill every Sunday in the range; weeks with no row come back open. */
export function buildWeekViews(
	sundays: readonly string[],
	rows: readonly WeekendDbRow[],
	firstWeek: string | null = null
): WeekView[] {
	const byWeek = new Map(rows.map((r) => [r.week_of, r]));
	return sundays.map((week_of) => {
		const row = byWeek.get(week_of);
		const items = (row?.weekend_items ?? [])
			.filter((i) => i.deleted_at == null)
			.sort((a, b) => a.sort_order - b.sort_order || a.text.localeCompare(b.text))
			.map(({ deleted_at: _d, ...rest }) => rest);
		return {
			week_of,
			id: row?.id ?? null,
			note: row?.note ?? null,
			items,
			level: busyLevel(items),
			no_data: row == null && (firstWeek == null || week_of < firstWeek)
		};
	});
}

export async function loadWeekendsPage(
	supabase: SupabaseClient,
	opts: { year: number | null }
): Promise<WeekendsPageData> {
	const today = ymdInChicago();
	const currentWeek = weekKeyFor(today);
	const thisYear = Number(today.slice(0, 4));

	const sundays = opts.year != null ? sundaysInYear(opts.year) : rollingSundays(today);
	const upcomingSundays = sundaysBetween(currentWeek, addWeeks(currentWeek, UPCOMING_WEEKS - 1));

	const from = [sundays[0], upcomingSundays[0]].sort()[0];
	const to = [sundays[sundays.length - 1], upcomingSundays[upcomingSundays.length - 1]].sort()[1];

	const [weeksRes, firstRes] = await Promise.all([
		fetchWeeks(supabase, from, to),
		supabase
			.from('weekends')
			.select('week_of')
			.is('deleted_at', null)
			.order('week_of', { ascending: true })
			.limit(1)
			.maybeSingle()
	]);

	const firstWeek = firstRes.data?.week_of ? String(firstRes.data.week_of) : null;
	const firstYear = firstRes.data?.week_of
		? Number(String(firstRes.data.week_of).slice(0, 4))
		: thisYear;
	const lastYear = Math.max(thisYear + 1, opts.year ?? thisYear);
	const years: number[] = [];
	for (let y = Math.min(firstYear, opts.year ?? firstYear); y <= lastYear; y++) years.push(y);

	return {
		year: opts.year,
		years,
		today,
		currentWeek,
		weeks: buildWeekViews(sundays, weeksRes.rows, firstWeek),
		upcoming: buildWeekViews(upcomingSundays, weeksRes.rows, firstWeek),
		loadError: weeksRes.error
	};
}
