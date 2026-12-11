import { describe, expect, it } from 'vitest';
import {
	busyLevel,
	formatWeekSpan,
	formatWeekend,
	groupByMonth,
	isSunday,
	parseYearParam,
	rollingSundays,
	sundaysInYear,
	weekKeyFor,
	weekKeyForEvent
} from '../weeks';

describe('busyLevel', () => {
	const firm = { is_tentative: false };
	const maybe = { is_tentative: true };

	it('is open with no items', () => {
		expect(busyLevel([])).toBe('open');
	});
	it('is light with one firm item or only tentative items', () => {
		expect(busyLevel([firm])).toBe('light');
		expect(busyLevel([maybe])).toBe('light');
		expect(busyLevel([maybe, maybe, maybe])).toBe('light');
		expect(busyLevel([firm, maybe, maybe])).toBe('light');
	});
	it('is busy with two or more firm items', () => {
		expect(busyLevel([firm, firm])).toBe('busy');
		expect(busyLevel([firm, maybe, firm, firm])).toBe('busy');
	});
});

describe('week keys', () => {
	it('maps Monday–Sunday to the Sunday that ends the week', () => {
		expect(weekKeyFor('2026-12-11')).toBe('2026-12-13'); // Friday
		expect(weekKeyFor('2026-12-13')).toBe('2026-12-13'); // Sunday
		expect(weekKeyFor('2026-12-14')).toBe('2026-12-20'); // Monday
		expect(weekKeyFor('2027-12-31')).toBe('2028-01-02'); // across years
	});
	it('files dated plans: Thu–Sun forward, Mon–Wed back', () => {
		expect(weekKeyForEvent('2027-01-07')).toBe('2027-01-10'); // Thu
		expect(weekKeyForEvent('2027-01-23')).toBe('2027-01-24'); // Sat
		expect(weekKeyForEvent('2027-02-28')).toBe('2027-02-28'); // Sun
		expect(weekKeyForEvent('2027-04-05')).toBe('2027-04-04'); // Mon
		expect(weekKeyForEvent('2027-06-16')).toBe('2027-06-13'); // Wed
	});
	it('detects Sundays', () => {
		expect(isSunday('2026-11-15')).toBe(true);
		expect(isSunday('2026-11-16')).toBe(false);
	});
	it('lists every Sunday in any year', () => {
		expect(sundaysInYear(2026)).toHaveLength(52);
		expect(sundaysInYear(2026)[0]).toBe('2026-01-04');
		expect(sundaysInYear(2028)).toHaveLength(53);
		expect(sundaysInYear(2031).every(isSunday)).toBe(true);
	});
	it('rolls 8 weeks back and 26 ahead of the current week', () => {
		const s = rollingSundays('2026-12-11');
		expect(s).toHaveLength(35);
		expect(s[0]).toBe('2026-10-18');
		expect(s[8]).toBe('2026-12-13');
		expect(s[s.length - 1]).toBe('2027-06-13');
	});
});

describe('display helpers', () => {
	it('groups Sundays into month rows', () => {
		const rows = groupByMonth(['2026-11-29', '2026-12-06', '2026-12-13', '2027-01-03']);
		expect(rows.map((r) => [r.label, r.year, r.sundays.length])).toEqual([
			['Nov', 2026, 1],
			['Dec', 2026, 2],
			['Jan', 2027, 1]
		]);
	});
	it('formats the Monday–Sunday span', () => {
		expect(formatWeekSpan('2026-12-13')).toBe('Dec 7–13');
		expect(formatWeekSpan('2026-12-06')).toBe('Nov 30–Dec 6');
	});
	it('formats the Saturday–Sunday weekend', () => {
		expect(formatWeekend('2025-12-07')).toBe('Dec 6–7');
		expect(formatWeekend('2026-11-01')).toBe('Oct 31–Nov 1');
	});
	it('parses ?year=', () => {
		expect(parseYearParam('2026')).toBe(2026);
		expect(parseYearParam('26')).toBeNull();
		expect(parseYearParam(null)).toBeNull();
	});
});
