/** Weekends module view-models (decision 369). */
import type { BusyLevel } from '$lib/weekends/weeks';

export type WeekendItemRow = {
	id: string;
	weekend_id: string;
	text: string;
	is_tentative: boolean;
	sort_order: number;
	starts_on: string | null;
	ends_on: string | null;
};

/** One week in the strip. `id` is null when the week has no row yet (open). */
export type WeekView = {
	week_of: string;
	id: string | null;
	note: string | null;
	items: WeekendItemRow[];
	level: BusyLevel;
};
