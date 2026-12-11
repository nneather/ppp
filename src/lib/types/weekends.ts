/** Weekends module view-models (decision 369). */
import type { BusyLevel } from '#lib/weekends/weeks.ts';

export type WeekendItemRow = {
	id: string;
	weekend_id: string;
	text: string;
	is_tentative: boolean;
	sort_order: number;
	starts_on: string | null;
	ends_on: string | null;
	whole_weekend: boolean;
};

/** A sermon (from the sermons table) shown read-only on its week. */
export type WeekSermon = {
	id: string;
	preached_on: string;
	venue_name: string | null;
	topic: string | null;
	passage_display: string | null;
};

/** One week in the strip. `id` is null when the week has no row yet (open). */
export type WeekView = {
	week_of: string;
	id: string | null;
	note: string | null;
	items: WeekendItemRow[];
	sermons: WeekSermon[];
	/** Firm items counted as the same plan as a sermon (not deleted, just not double counted). */
	merged_item_ids: string[];
	/** Computed from the rules; `level` is this unless overridden. */
	auto_level: BusyLevel;
	/** Parker's manual override (weekends.busy_override), or null for auto. */
	override: BusyLevel | null;
	level: BusyLevel;
	/** Before the first week ever recorded: no data, not a free weekend. */
	no_data: boolean;
};

export type ImportPreviewWeek = {
	week_of: string;
	label_date: string;
	items: {
		text: string;
		is_tentative: boolean;
		starts_on: string | null;
		ends_on: string | null;
	}[];
	warning?: string;
	/** The week already has items in PPP; saving leaves it alone. */
	existing: boolean;
};
