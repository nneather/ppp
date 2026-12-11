import type { SupabaseClient } from '@supabase/supabase-js';
import { ymdInChicago } from '#lib/invoicing/chicago-date.ts';
import type { WeekSermon, WeekView, WeekendItemRow } from '#lib/types/weekends.ts';
import {
	addWeeks,
	addDays,
	busyLevel,
	firmItemsBesideSermons,
	rollingSundays,
	sundaysBetween,
	sundaysInYear,
	weekKeyFor,
	weekKeyForEvent,
	type BusyLevel
} from '#lib/weekends/weeks.ts';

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
	busy_override?: BusyLevel | null;
	weekend_items: (WeekendItemRow & { deleted_at: string | null })[] | null;
};

const LEVELS: readonly string[] = ['open', 'light', 'busy'];

/** Sermons in [from, to] through the caller's client (sermons RLS applies). */
async function fetchSermons(
	supabase: SupabaseClient,
	from: string,
	to: string
): Promise<WeekSermon[]> {
	const { data, error } = await supabase
		.from('sermons')
		.select('id, preached_on, topic, passage_display, sermon_venues(name)')
		.gte('preached_on', from)
		.lte('preached_on', to)
		.is('deleted_at', null)
		.order('preached_on', { ascending: true });
	if (error) {
		console.error('[weekends] sermons', error);
		return [];
	}
	return (
		(data ?? []) as unknown as {
			id: string;
			preached_on: string;
			topic: string | null;
			passage_display: string | null;
			sermon_venues: { name: string } | { name: string }[] | null;
		}[]
	).map((r) => {
		const v = Array.isArray(r.sermon_venues) ? r.sermon_venues[0] : r.sermon_venues;
		return {
			id: r.id,
			preached_on: r.preached_on,
			topic: r.topic,
			passage_display: r.passage_display,
			venue_name: v?.name ?? null
		};
	});
}

async function fetchWeeks(
	supabase: SupabaseClient,
	from: string,
	to: string
): Promise<{ rows: WeekendDbRow[]; error: string | null }> {
	const { data, error } = await supabase
		.from('weekends')
		.select(
			'id, week_of, note, busy_override, weekend_items(id, weekend_id, text, is_tentative, sort_order, starts_on, ends_on, whole_weekend, deleted_at)'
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
	firstWeek: string | null = null,
	sermons: readonly WeekSermon[] = []
): WeekView[] {
	const byWeek = new Map(rows.map((r) => [r.week_of, r]));
	const sermonsByWeek = new Map<string, WeekSermon[]>();
	for (const s of sermons) {
		const k = weekKeyForEvent(s.preached_on);
		sermonsByWeek.set(k, [...(sermonsByWeek.get(k) ?? []), s]);
	}
	return sundays.map((week_of) => {
		const row = byWeek.get(week_of);
		const items = (row?.weekend_items ?? [])
			.filter((i) => i.deleted_at == null)
			.sort((a, b) => a.sort_order - b.sort_order || a.text.localeCompare(b.text))
			.map(({ deleted_at: _d, ...rest }) => ({
				...rest,
				whole_weekend: rest.whole_weekend ?? false
			}));
		const weekSermons = sermonsByWeek.get(week_of) ?? [];
		const auto_level = busyLevel(items, { sunday: week_of, sermons: weekSermons });
		const raw = row?.busy_override ?? null;
		const override = raw && LEVELS.includes(raw) ? raw : null;
		return {
			week_of,
			id: row?.id ?? null,
			note: row?.note ?? null,
			items,
			sermons: weekSermons,
			merged_item_ids: firmItemsBesideSermons(items, weekSermons).merged.map((i) => i.id),
			auto_level,
			override,
			level: override ?? auto_level,
			no_data: row == null && weekSermons.length === 0 && (firstWeek == null || week_of < firstWeek)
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

	const [weeksRes, firstRes, sermons] = await Promise.all([
		fetchWeeks(supabase, from, to),
		supabase
			.from('weekends')
			.select('week_of')
			.is('deleted_at', null)
			.order('week_of', { ascending: true })
			.limit(1)
			.maybeSingle(),
		// Mon after the first Sunday's week start … Wed after the last Sunday.
		fetchSermons(supabase, addDays(from, -3), addDays(to, 3))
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
		weeks: buildWeekViews(sundays, weeksRes.rows, firstWeek, sermons),
		upcoming: buildWeekViews(upcomingSundays, weeksRes.rows, firstWeek, sermons),
		loadError: weeksRes.error
	};
}
