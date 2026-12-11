/**
 * Period-based due helpers for dashboard + MCP (pure; unit-tested).
 * Due = active, scheduled frequency (Q/S/A), unfulfilled current period, not skipped.
 * Current = the inverse for scheduled actives (meet or skip this period).
 * Suggestion order = oldest last meet first. Couples collapse to one household
 * row; due-row Log/Skip fans out via dueFanoutContactIds.
 */

import {
	activePeriodForFrequency,
	daysLeftInPeriod,
	isScheduledFrequency,
	touchFulfillsPeriod,
	type PeriodWindow
} from '#lib/contacts/period.ts';
import {
	CONTACT_FREQUENCY_SHORT_LABELS,
	type ContactDueRow,
	type ContactFrequency,
	type ContactsPaceSummary,
	type GivingGrade,
	type RelationshipGrade
} from '#lib/types/contacts.ts';

export type ContactDueCandidate = {
	id: string;
	display_name: string;
	frequency: ContactFrequency;
	last_touched_on: string | null;
	household_id: string | null;
	household_name: string | null;
	status: 'active' | 'retired';
	/** Period keys this contact has skipped (live). */
	skipped_period_keys: readonly string[];
	giving_grade: GivingGrade | null;
	relationship_grade: RelationshipGrade | null;
};

/** Civil-day delta: `a - b` in days (positive when a is after b). */
export function daysBetweenYmd(laterYmd: string, earlierYmd: string): number {
	const later = Date.parse(`${laterYmd}T12:00:00Z`);
	const earlier = Date.parse(`${earlierYmd}T12:00:00Z`);
	if (!Number.isFinite(later) || !Number.isFinite(earlier)) return 0;
	return Math.round((later - earlier) / 86_400_000);
}

/**
 * @deprecated Rolling cadence — prefer period helpers.
 * Days past the cadence window (today − (last_touch + cadence)).
 */
export function daysOverdueForContact(
	lastTouchedOn: string | null,
	effectiveCadenceDays: number,
	todayYmd: string
): number | null {
	if (lastTouchedOn == null) return null;
	const dueMs = Date.parse(`${lastTouchedOn}T12:00:00Z`) + effectiveCadenceDays * 86_400_000;
	const todayMs = Date.parse(`${todayYmd}T12:00:00Z`);
	if (!Number.isFinite(dueMs) || !Number.isFinite(todayMs)) return null;
	return Math.round((todayMs - dueMs) / 86_400_000);
}

export function isContactDueForPeriod(opts: {
	status: 'active' | 'retired';
	frequency: ContactFrequency;
	last_touched_on: string | null;
	skipped_period_keys: readonly string[];
	todayYmd: string;
}): { due: boolean; period: PeriodWindow | null } {
	if (opts.status !== 'active') return { due: false, period: null };
	if (!isScheduledFrequency(opts.frequency)) return { due: false, period: null };
	const period = activePeriodForFrequency(opts.frequency, opts.todayYmd);
	if (opts.skipped_period_keys.includes(period.key)) return { due: false, period };
	if (touchFulfillsPeriod(opts.last_touched_on, period)) return { due: false, period };
	return { due: true, period };
}

/**
 * Roster “up to date”: active Q/S/A whose current period is already met or skipped.
 * Common / none / retired never show a check — they have no period obligation.
 */
export function isContactCurrentForPeriod(opts: {
	status: 'active' | 'retired';
	frequency: ContactFrequency;
	last_touched_on: string | null;
	skipped_period_keys: readonly string[];
	todayYmd: string;
}): boolean {
	if (opts.status !== 'active') return false;
	if (!isScheduledFrequency(opts.frequency)) return false;
	return !isContactDueForPeriod(opts).due;
}

/** @deprecated Use isContactDueForPeriod */
export function isContactDue(opts: {
	status: 'active' | 'retired';
	no_reminders: boolean;
	last_touched_on: string | null;
	effective_cadence_days: number;
	todayYmd: string;
}): boolean {
	if (opts.status !== 'active') return false;
	if (opts.no_reminders) return false;
	const overdue = daysOverdueForContact(
		opts.last_touched_on,
		opts.effective_cadence_days,
		opts.todayYmd
	);
	if (overdue === null) return true;
	return overdue >= 0;
}

function gradeRank(g: string | null | undefined): number {
	if (!g) return 99;
	return g.charCodeAt(0) - 64; // A=1 … E=5
}

/**
 * Filter + sort due contacts, collapsing households to one row.
 * Sort: oldest last_touched first (nulls = never = oldest), then relationship, giving, name.
 */
export function selectContactsDue(
	candidates: readonly ContactDueCandidate[],
	opts: { todayYmd: string; limit?: number | null }
): ContactDueRow[] {
	const dueRaw: {
		c: ContactDueCandidate;
		period: PeriodWindow;
	}[] = [];

	for (const c of candidates) {
		const { due, period } = isContactDueForPeriod({
			status: c.status,
			frequency: c.frequency,
			last_touched_on: c.last_touched_on,
			skipped_period_keys: c.skipped_period_keys,
			todayYmd: opts.todayYmd
		});
		if (!due || !period) continue;
		dueRaw.push({ c, period });
	}

	// Collapse by household_id (null household = own row)
	const collapsed = new Map<string, { c: ContactDueCandidate; period: PeriodWindow }>();
	for (const row of dueRaw) {
		const key = row.c.household_id ?? `contact:${row.c.id}`;
		const prev = collapsed.get(key);
		if (!prev) {
			collapsed.set(key, row);
			continue;
		}
		// Keep the one with older last_touched (null wins as oldest)
		const a = row.c.last_touched_on;
		const b = prev.c.last_touched_on;
		if (a == null && b != null) collapsed.set(key, row);
		else if (a != null && b != null && a < b) collapsed.set(key, row);
		else if (a == null && b == null) {
			// Prefer better relationship grade as representative
			if (gradeRank(row.c.relationship_grade) < gradeRank(prev.c.relationship_grade)) {
				collapsed.set(key, row);
			}
		}
	}

	const out: ContactDueRow[] = [];
	for (const { c, period } of collapsed.values()) {
		const daysLeft = daysLeftInPeriod(period, opts.todayYmd);
		const overdue =
			opts.todayYmd > period.end ? daysBetweenYmd(opts.todayYmd, period.end) : null;
		const display =
			c.household_id && c.household_name ? c.household_name : c.display_name;
		out.push({
			id: c.household_id ?? c.id,
			display_name: display,
			contact_id: c.id,
			household_id: c.household_id,
			household_name: c.household_name,
			frequency: c.frequency,
			period_key: period.key,
			period_end: period.end,
			last_touched_on: c.last_touched_on,
			days_overdue: overdue,
			days_left: daysLeft,
			effective_cadence_days: 0
		});
	}

	out.sort((a, b) => {
		const aTouch = a.last_touched_on;
		const bTouch = b.last_touched_on;
		if (aTouch == null && bTouch != null) return -1;
		if (aTouch != null && bTouch == null) return 1;
		if (aTouch != null && bTouch != null && aTouch !== bTouch) {
			return aTouch.localeCompare(bTouch);
		}
		return (
			a.display_name.localeCompare(b.display_name) ||
			a.contact_id.localeCompare(b.contact_id)
		);
	});

	if (opts.limit == null) return out;
	const limit = Math.min(Math.max(opts.limit, 1), 500);
	return out.slice(0, limit);
}

/** Most frequent first. Due rows are Q/S/A; common and none stay last if they appear. */
const DUE_FREQUENCY_ORDER: readonly ContactFrequency[] = [
	'quarterly',
	'semiannual',
	'annual',
	'common',
	'none'
];

/** Meet-more-often → meet-less-often. Up steps toward Quarterly; down toward Annual. */
const SCHEDULED_LADDER = ['quarterly', 'semiannual', 'annual'] as const;
export type ScheduledContactFrequency = (typeof SCHEDULED_LADDER)[number];
export type FrequencyNudgeDirection = 'up' | 'down';

/**
 * One step on the due-list ladder.
 * Quarterly has no up; Annual has no down. Common and none do not step.
 */
export function stepScheduledFrequency(
	frequency: ContactFrequency,
	direction: FrequencyNudgeDirection
): ScheduledContactFrequency | null {
	if (!isScheduledFrequency(frequency)) return null;
	const index = SCHEDULED_LADDER.indexOf(frequency);
	const next = direction === 'up' ? index - 1 : index + 1;
	return SCHEDULED_LADDER[next] ?? null;
}

/**
 * Who a due-row up/down writes.
 * A household moves every fan-out member still on the row’s frequency.
 * A solo row moves that contact. No step (already Quarterly or Annual) → none.
 */
export function frequencyNudgeContactIds(
	posted: {
		contact_id: string;
		household_id: string | null;
		frequency: ContactFrequency;
	},
	members: readonly DueFanoutMember[],
	direction: FrequencyNudgeDirection
): string[] {
	if (!stepScheduledFrequency(posted.frequency, direction)) return [];
	if (!posted.household_id) return [posted.contact_id];
	return dueFanoutContactIds(
		{ contact_id: posted.contact_id, household_id: posted.household_id },
		members
	).filter((id) => members.find((m) => m.id === id)?.frequency === posted.frequency);
}

export type DueFrequencyGroup = {
	frequency: ContactFrequency;
	label: string;
	rows: ContactDueRow[];
};

/**
 * Bucket an already-sorted due list by frequency.
 * Order inside a bucket stays the caller’s order (oldest last meet first).
 */
export function groupContactsDueByFrequency(
	rows: readonly ContactDueRow[]
): DueFrequencyGroup[] {
	const buckets = new Map<ContactFrequency, ContactDueRow[]>();
	for (const row of rows) {
		const list = buckets.get(row.frequency);
		if (list) list.push(row);
		else buckets.set(row.frequency, [row]);
	}
	return DUE_FREQUENCY_ORDER.filter((frequency) => buckets.has(frequency)).map((frequency) => ({
		frequency,
		label: CONTACT_FREQUENCY_SHORT_LABELS[frequency],
		rows: buckets.get(frequency) ?? []
	}));
}

export type DueFanoutMember = {
	id: string;
	household_id: string | null;
	status: 'active' | 'retired';
	frequency: ContactFrequency;
};

/**
 * Due-row Log/Skip targets ([211]): collapsed household → every live
 * active scheduled member; otherwise the posted contact.
 */
export function dueFanoutContactIds(
	posted: { contact_id: string; household_id: string | null },
	members: readonly DueFanoutMember[]
): string[] {
	if (!posted.household_id) return [posted.contact_id];
	const ids = members
		.filter(
			(m) =>
				m.household_id === posted.household_id &&
				m.status === 'active' &&
				isScheduledFrequency(m.frequency)
		)
		.map((m) => m.id);
	return ids.length > 0 ? ids : [posted.contact_id];
}

/**
 * Remaining vs scheduled-household pool. Mixed Q/S/A cannot share one
 * clock — no ahead/behind ([211]).
 */
export function computePaceSummary(
	uncappedDue: readonly ContactDueRow[],
	totalObligations: number
): ContactsPaceSummary {
	const remaining = uncappedDue.length;
	const total = Math.max(totalObligations, remaining);
	return { remaining, total };
}

/**
 * C2 — Christmas card / list roster: a household stays on the card list only
 * while it has ≥1 live active member. Retired-only (or empty) households are
 * excluded from the effective roster; membership rows stay in DB so un-retire
 * restores them without re-add.
 */
export function householdEligibleForCardList(opts: {
	/** Live contacts on this household (any status). */
	liveMembers: readonly { status: 'active' | 'retired' }[];
}): boolean {
	return opts.liveMembers.some((m) => m.status === 'active');
}
