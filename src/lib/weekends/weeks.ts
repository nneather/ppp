/**
 * Weekends module — civil-date week math and the busy-level rule.
 *
 * A "week" is keyed by its Sunday (YYYY-MM-DD), matching Parker's paper list
 * ("Dec 13: Finals Week"). All math runs on UTC-noon Dates so DST never shifts
 * a day. Nothing here is year-specific: the strip rolls forward forever.
 */

export type BusyLevel = 'open' | 'light' | 'busy';

export type WeekItemLike = { is_tentative: boolean };

/**
 * Busy level for one week (decision 369):
 * - open  — no items
 * - light — exactly one firm item, or only tentative items
 * - busy  — two or more firm items
 */
export function busyLevel(items: readonly WeekItemLike[]): BusyLevel {
	if (items.length === 0) return 'open';
	const firm = items.filter((i) => !i.is_tentative).length;
	return firm >= 2 ? 'busy' : 'light';
}

export const BUSY_LEVEL_LABELS: Record<BusyLevel, string> = {
	open: 'Open',
	light: 'Light',
	busy: 'Busy'
};

const YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseYmd(ymd: string): Date | null {
	const m = YMD_RE.exec(ymd.trim());
	if (!m) return null;
	const y = Number(m[1]);
	const mo = Number(m[2]);
	const d = Number(m[3]);
	const dt = new Date(Date.UTC(y, mo - 1, d, 12));
	if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d)
		return null;
	return dt;
}

export function toYmd(d: Date): string {
	const y = d.getUTCFullYear();
	const mo = String(d.getUTCMonth() + 1).padStart(2, '0');
	const day = String(d.getUTCDate()).padStart(2, '0');
	return `${y}-${mo}-${day}`;
}

export function addDays(ymd: string, days: number): string {
	const d = parseYmd(ymd);
	if (!d) return ymd;
	d.setUTCDate(d.getUTCDate() + days);
	return toYmd(d);
}

export function addWeeks(ymd: string, weeks: number): string {
	return addDays(ymd, weeks * 7);
}

/** True when the civil date is a Sunday. */
export function isSunday(ymd: string): boolean {
	const d = parseYmd(ymd);
	return d != null && d.getUTCDay() === 0;
}

/**
 * The Sunday that labels the week containing `ymd`. Weeks run Monday–Sunday,
 * so a Friday/Saturday rolls forward to its weekend's Sunday (Fri Dec 11 → Sun
 * Dec 13) and the Sunday itself is its own key.
 */
export function weekKeyFor(ymd: string): string {
	const d = parseYmd(ymd);
	if (!d) return ymd;
	const dow = d.getUTCDay();
	return addDays(ymd, dow === 0 ? 0 : 7 - dow);
}

/**
 * Week key for a dated plan (how Parker's lists file things): Thu–Sun go to
 * that weekend's Sunday; Mon–Wed go back to the previous Sunday. A multi-day
 * plan uses its first day. Thu Jan 7 → Sun Jan 10; Mon Jun 14 → Sun Jun 13.
 */
export function weekKeyForEvent(ymd: string): string {
	const d = parseYmd(ymd);
	if (!d) return ymd;
	const dow = d.getUTCDay();
	if (dow === 0) return ymd;
	return dow >= 4 ? addDays(ymd, 7 - dow) : addDays(ymd, -dow);
}

/** Every Sunday from `startSunday` through `endSunday` inclusive. */
export function sundaysBetween(startSunday: string, endSunday: string): string[] {
	const out: string[] = [];
	let cur = weekKeyFor(startSunday);
	const end = weekKeyFor(endSunday);
	let guard = 0;
	while (cur <= end && guard < 1000) {
		out.push(cur);
		cur = addWeeks(cur, 1);
		guard++;
	}
	return out;
}

/** Sundays whose date falls in `year`. */
export function sundaysInYear(year: number): string[] {
	const first = weekKeyFor(`${year}-01-01`);
	const last = weekKeyFor(`${year}-12-31`);
	return sundaysBetween(first, last).filter((s) => s.startsWith(`${year}-`));
}

/** Default rolling window: a few weeks back, about six months ahead. */
export const ROLLING_WEEKS_BACK = 8;
export const ROLLING_WEEKS_AHEAD = 26;

export function rollingSundays(todayYmd: string): string[] {
	const cur = weekKeyFor(todayYmd);
	return sundaysBetween(addWeeks(cur, -ROLLING_WEEKS_BACK), addWeeks(cur, ROLLING_WEEKS_AHEAD));
}

const MONTH_SHORT = [
	'Jan',
	'Feb',
	'Mar',
	'Apr',
	'May',
	'Jun',
	'Jul',
	'Aug',
	'Sep',
	'Oct',
	'Nov',
	'Dec'
] as const;

export function monthShort(monthIndex: number): string {
	return MONTH_SHORT[monthIndex] ?? '';
}

export type MonthRow = { key: string; label: string; year: number; sundays: string[] };

/** Group Sundays into month rows by the Sunday's month ("Dec 2026"). */
export function groupByMonth(sundays: readonly string[]): MonthRow[] {
	const rows: MonthRow[] = [];
	for (const s of sundays) {
		const key = s.slice(0, 7);
		let row = rows[rows.length - 1];
		if (!row || row.key !== key) {
			const year = Number(s.slice(0, 4));
			row = { key, label: monthShort(Number(s.slice(5, 7)) - 1), year, sundays: [] };
			rows.push(row);
		}
		row.sundays.push(s);
	}
	return rows;
}

/** "Dec 13" */
export function formatSunday(ymd: string): string {
	const d = parseYmd(ymd);
	if (!d) return ymd;
	return `${monthShort(d.getUTCMonth())} ${d.getUTCDate()}`;
}

/** "Dec 13, 2026" */
export function formatSundayLong(ymd: string): string {
	const d = parseYmd(ymd);
	if (!d) return ymd;
	return `${monthShort(d.getUTCMonth())} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
}

/** "Dec 7–13" or "Nov 30–Dec 6": the Monday–Sunday span the row covers. */
export function formatWeekSpan(sunday: string): string {
	const sun = parseYmd(sunday);
	const mon = parseYmd(addDays(sunday, -6));
	if (!sun || !mon) return sunday;
	const a = `${monthShort(mon.getUTCMonth())} ${mon.getUTCDate()}`;
	const b =
		mon.getUTCMonth() === sun.getUTCMonth()
			? `${sun.getUTCDate()}`
			: `${monthShort(sun.getUTCMonth())} ${sun.getUTCDate()}`;
	return `${a}–${b}`;
}

/** Parse `?year=` — any 4-digit year in a sane range, else null (rolling view). */
export function parseYearParam(raw: string | null): number | null {
	if (!raw || !/^\d{4}$/.test(raw)) return null;
	const y = Number(raw);
	return y >= 1990 && y <= 2200 ? y : null;
}

/** "Dec 12–13" or "Jan 31–Feb 1": the Saturday–Sunday weekend for a Sunday key. */
export function formatWeekend(sunday: string): string {
	const sun = parseYmd(sunday);
	const sat = parseYmd(addDays(sunday, -1));
	if (!sun || !sat) return sunday;
	const a = `${monthShort(sat.getUTCMonth())} ${sat.getUTCDate()}`;
	const b =
		sat.getUTCMonth() === sun.getUTCMonth()
			? `${sun.getUTCDate()}`
			: `${monthShort(sun.getUTCMonth())} ${sun.getUTCDate()}`;
	return `${a}–${b}`;
}
