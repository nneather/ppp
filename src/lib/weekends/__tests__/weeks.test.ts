import { describe, expect, it } from 'vitest';
import {
	busyLevel,
	coversWeekend,
	firmItemsBesideSermons,
	itemMatchesSermon,
	venueKeyword,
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
	it('rolls from the first week of this month through six month rows', () => {
		const s = rollingSundays('2026-12-11');
		expect(s[0]).toBe('2026-12-06');
		expect(s[s.length - 1]).toBe('2027-05-30');
		expect(new Set(s.map((x) => x.slice(0, 7))).size).toBe(6);
		// A month whose 1st is a Sunday starts on the 1st.
		expect(rollingSundays('2026-11-20')[0]).toBe('2026-11-01');
		// Across a year end.
		expect(rollingSundays('2027-09-02').at(-1)).toBe('2028-02-27');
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

describe('busyLevel v2: sermons, whole-weekend plans (decision 370)', () => {
	const firm = (text: string, starts_on: string | null = null, ends_on: string | null = null) => ({
		text,
		is_tentative: false,
		starts_on,
		ends_on
	});
	const maybe = (text: string, starts_on: string | null = null, ends_on: string | null = null) => ({
		...firm(text, starts_on, ends_on),
		is_tentative: true
	});

	it('one firm plan spanning the weekend is busy (Timothy Thu–Sun, NCAA Thu–Sat)', () => {
		expect(
			busyLevel([firm('Timothy (7-10)', '2027-01-07', '2027-01-10')], { sunday: '2027-01-10' })
		).toBe('busy');
		expect(
			busyLevel([firm('NCAA (18-20)', '2027-03-18', '2027-03-20')], { sunday: '2027-03-21' })
		).toBe('busy');
	});

	it('weekday-only spans stay light (TGC Mon–Wed, ETS Tue–Thu, GA Mon–Fri)', () => {
		expect(
			busyLevel([firm('TGC (5-7)', '2027-04-05', '2027-04-07')], { sunday: '2027-04-04' })
		).toBe('light');
		expect(
			busyLevel([firm('17-19 ETS', '2026-11-17', '2026-11-19')], { sunday: '2026-11-15' })
		).toBe('light');
		expect(
			busyLevel([firm('GA (14-18)', '2027-06-14', '2027-06-18')], { sunday: '2027-06-13' })
		).toBe('light');
		expect(coversWeekend(firm('one day', '2027-01-09', '2027-01-09'), '2027-01-10')).toBe(false);
		expect(coversWeekend(firm('single', '2027-01-09'), '2027-01-10')).toBe(false);
	});

	it('a tentative whole-weekend plan never makes a week busy', () => {
		expect(
			busyLevel([maybe('Timothy (8-11)', '2027-04-08', '2027-04-11')], { sunday: '2027-04-11' })
		).toBe('light');
	});

	it('the manual whole_weekend flag makes one firm plan busy', () => {
		expect(busyLevel([{ ...firm('Texas'), whole_weekend: true }], { sunday: '2026-12-20' })).toBe(
			'busy'
		);
		expect(busyLevel([{ ...maybe('Texas'), whole_weekend: true }], { sunday: '2026-12-20' })).toBe(
			'light'
		);
	});

	it('a sermon counts as one firm plan', () => {
		const s = [{ venue_name: 'Covenant Seminary' }];
		expect(busyLevel([], { sunday: '2025-02-02', sermons: s })).toBe('light');
		expect(busyLevel([firm("Jimmy's Wedding")], { sunday: '2025-02-23', sermons: s })).toBe('busy');
		expect(busyLevel([maybe('Cards?')], { sunday: '2025-02-23', sermons: s })).toBe('light');
	});

	it('does not double count a list item naming the sermon’s church', () => {
		const zion = [{ venue_name: 'Mt. Zion Presbyterian' }];
		expect(
			busyLevel([firm('Mt. Zion (Mark 9:2-13)')], { sunday: '2026-02-08', sermons: zion })
		).toBe('light');
		expect(
			busyLevel([firm('Mt. Zion (Mark 9:2-13)'), firm('Picnic')], {
				sunday: '2026-02-08',
				sermons: zion
			})
		).toBe('busy');
		const grand = [{ venue_name: 'Grandcote Presbyterian' }];
		expect(itemMatchesSermon(firm('Grandcoate Pres'), grand[0])).toBe(true);
		expect(itemMatchesSermon(firm('Preaching'), grand[0])).toBe(true);
		expect(itemMatchesSermon(firm('Res Pres Fall Break'), { venue_name: 'Res Pres Madison' })).toBe(
			true
		);
		expect(itemMatchesSermon(firm('Texas'), grand[0])).toBe(false);
		expect(
			firmItemsBesideSermons(
				[firm('Marissa'), maybe('Marissa?')],
				[{ venue_name: 'Marissa Presbyterian' }]
			)
		).toEqual({
			kept: [],
			merged: [firm('Marissa')]
		});
	});

	it('picks a distinctive venue keyword', () => {
		expect(venueKeyword('Mt. Zion Presbyterian')).toBe('zion');
		expect(venueKeyword('Res Pres Madison')).toBe('res');
		expect(venueKeyword('Lancaster, PA')).toBe('lancaster');
		expect(venueKeyword(null)).toBeNull();
	});

	it('maps sermon dates to weeks: Thu–Sun forward, Mon–Wed back', () => {
		expect(weekKeyForEvent('2027-02-28')).toBe('2027-02-28'); // Sunday sermon
		expect(weekKeyForEvent('2026-10-08')).toBe('2026-10-11'); // Thursday chapel
		expect(weekKeyForEvent('2026-10-06')).toBe('2026-10-04'); // Tuesday chapel
	});
});
