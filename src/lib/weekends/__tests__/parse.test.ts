import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
	detectLabelDay,
	duplicateWeeks,
	itemDates,
	normalizeTypedItem,
	parseItemsText,
	parseLeadingDate,
	parseWeekLine,
	parseWeekList
} from '../parse';

const items = (raw: string) => parseItemsText(raw).map((i) => [i.text, i.is_tentative]);

describe('parseItemsText', () => {
	it('splits on " / " and "//" but not on slashes inside words', () => {
		expect(items('Marissa / Fall Break / Pancake Day')).toEqual([
			['Marissa', false],
			['Fall Break', false],
			['Pancake Day', false]
		]);
		expect(items('Marissa // SLSO')).toEqual([
			['Marissa', false],
			['SLSO', false]
		]);
		expect(items('15 Commencement (Nashville/Knoxville) / Chris in STL')).toEqual([
			['15 Commencement (Nashville/Knoxville)', false],
			['Chris in STL', false]
		]);
	});

	it('makes a whole parenthesized item tentative and strips the parentheses', () => {
		expect(items('(Crossroads Picnic)')).toEqual([['Crossroads Picnic', true]]);
		expect(items('(Res Pres?)(Pipes at Thomas)')).toEqual([
			['Res Pres?', true],
			['Pipes at Thomas', true]
		]);
		expect(items('(Timothy) (Nashville)')).toEqual([
			['Timothy', true],
			['Nashville', true]
		]);
	});

	it('keeps Bible passages attached and firm', () => {
		expect(items('Coulterville Illinois (John 2:2-11)')).toEqual([
			['Coulterville Illinois (John 2:2-11)', false]
		]);
		expect(items('Mt. Zion (Mark 9:2-13) (7 AMP)')).toEqual([
			['Mt. Zion (Mark 9:2-13)', false],
			['7 AMP', true]
		]);
		expect(items('Mt. Zion (Mark 14:1-42)(Jacob White 6-13)')).toEqual([
			['Mt. Zion (Mark 14:1-42)', false],
			['Jacob White 6-13', true]
		]);
	});

	it('keeps day and one-word qualifiers attached', () => {
		expect(items('Thanksgiving (26)')).toEqual([['Thanksgiving (26)', false]]);
		expect(items('Mt. Zion, Gma, and Mom (8-11)')).toEqual([
			['Mt. Zion, Gma, and Mom (8-11)', false]
		]);
		expect(items('Restoration (Silas)')).toEqual([['Restoration (Silas)', false]]);
	});

	it('turns "(17-19) ETS" into a tentative "17-19 ETS"', () => {
		expect(items('Grandcoate (17-19) ETS')).toEqual([
			['Grandcoate', false],
			['17-19 ETS', true]
		]);
	});

	it('splits a run of parenthesized visits after an item', () => {
		expect(items("Hannah's Graduation (Timothy) (18 Bible project) (15 Jared)")).toEqual([
			["Hannah's Graduation", false],
			['Timothy', true],
			['18 Bible project', true],
			['15 Jared', true]
		]);
	});

	it('starts a new firm item for text after a parenthesized event', () => {
		expect(items('(17 Ticia wedding) Marissa')).toEqual([
			['17 Ticia wedding', true],
			['Marissa', false]
		]);
		expect(items("Grandcoate Presbyterian (3/7 Gibbs move) Mar 9- Gloria's birthday")).toEqual([
			['Grandcoate Presbyterian', false],
			['3/7 Gibbs move', true],
			["Mar 9- Gloria's birthday", false]
		]);
	});

	it('splits a second leading day and treats a trailing "?" as tentative', () => {
		expect(items('18 Picnic 19 Cards?')).toEqual([
			['18 Picnic', false],
			['19 Cards?', true]
		]);
		expect(items('(19 Mulaney) (20 Magic Flute) TN?')).toEqual([
			['19 Mulaney', true],
			['20 Magic Flute', true],
			['TN?', true]
		]);
	});

	it('does not split numbers that are not leading days', () => {
		expect(items('Jonah 2 and Madison')).toEqual([['Jonah 2 and Madison', false]]);
		expect(items('Jacob in town 6-13')).toEqual([['Jacob in town 6-13', false]]);
	});

	it('returns nothing for blank text', () => {
		expect(parseItemsText('   ')).toEqual([]);
	});
});

describe('parseLeadingDate', () => {
	it('resolves a bare day to the nearest matching date around the Sunday', () => {
		expect(parseLeadingDate('24 = Jeremiah and Sophie', '2026-07-26').starts_on).toBe('2026-07-24');
		expect(parseLeadingDate('31 Abby', '2026-08-02').starts_on).toBe('2026-07-31');
		expect(parseLeadingDate('1 B&AMP', '2026-08-02').starts_on).toBe('2026-08-01');
	});

	it('resolves ranges, including across a month end', () => {
		expect(parseLeadingDate('22-26 GA', '2026-06-21')).toEqual({
			starts_on: '2026-06-22',
			ends_on: '2026-06-26'
		});
		expect(parseLeadingDate('28-4 Leo', '2026-03-01')).toEqual({
			starts_on: '2026-02-28',
			ends_on: '2026-03-04'
		});
	});

	it('handles M/D and month-name prefixes', () => {
		expect(parseLeadingDate('3/7 Gibbs move', '2026-03-08').starts_on).toBe('2026-03-07');
		expect(parseLeadingDate('8/20ish Tanner in town', '2026-08-16').starts_on).toBe('2026-08-20');
		expect(parseLeadingDate('Jan 27-31 Sam in MO', '2026-02-01')).toEqual({
			starts_on: '2026-01-27',
			ends_on: '2026-01-31'
		});
		expect(parseLeadingDate("Mar 9- Gloria's birthday", '2026-03-08').starts_on).toBe('2026-03-09');
	});

	it('works across a year boundary', () => {
		expect(parseLeadingDate('31 Party', '2027-01-03').starts_on).toBe('2026-12-31');
		expect(parseLeadingDate('30-2 Trip', '2027-01-03')).toEqual({
			starts_on: '2026-12-30',
			ends_on: '2027-01-02'
		});
	});

	it('ignores text without a leading day', () => {
		expect(parseLeadingDate('Mt. Zion (Mark 9:2-13)', '2026-02-08')).toEqual({
			starts_on: null,
			ends_on: null
		});
		expect(parseLeadingDate('10 Mahler’s 5th', '2026-04-12').starts_on).toBe('2026-04-10');
	});

	it('falls back to a trailing day detail', () => {
		expect(itemDates('Thanksgiving (26)', '2026-11-29').starts_on).toBe('2026-11-26');
	});
});

describe('parseWeekLine / parseWeekList', () => {
	it('parses a labeled line, ignoring bullets and checkmarks', () => {
		const w = parseWeekLine('✓\tNov 15: Grandcoate (17-19) ETS', 2026);
		expect(w?.week_of).toBe('2026-11-15');
		expect(w?.items).toEqual([
			{ text: 'Grandcoate', is_tentative: false, starts_on: null, ends_on: null },
			{ text: '17-19 ETS', is_tentative: true, starts_on: '2026-11-17', ends_on: '2026-11-19' }
		]);
	});

	it('keeps empty weeks as rows with no items', () => {
		expect(parseWeekLine('Nov 1: ', 2026)).toEqual({
			week_of: '2026-11-01',
			label_date: '2026-11-01',
			items: []
		});
	});

	it('skips the heading line', () => {
		expect(parseWeekLine('Dates 26', 2026)).toBeNull();
	});

	it('parses the whole 2026 list: 52 Sundays, 6 empty weeks', () => {
		const text = readFileSync('scripts/weekends/list-2026.txt', 'utf8');
		const weeks = parseWeekList(text, 2026);
		expect(weeks).toHaveLength(52);
		expect(weeks.every((w) => new Date(`${w.week_of}T12:00:00Z`).getUTCDay() === 0)).toBe(true);
		expect(weeks.filter((w) => w.items.length === 0).map((w) => w.week_of)).toEqual([
			'2026-01-04',
			'2026-05-31',
			'2026-06-28',
			'2026-07-12',
			'2026-08-23',
			'2026-11-01'
		]);
		expect(weeks.reduce((n, w) => n + w.items.length, 0)).toBe(82);
	});
});

describe('normalizeTypedItem', () => {
	it('treats a fully parenthesized entry as tentative', () => {
		expect(normalizeTypedItem(' (Crossroads  Picnic) ', false)).toEqual({
			text: 'Crossroads Picnic',
			is_tentative: true
		});
		expect(normalizeTypedItem('Texas', true)).toEqual({ text: 'Texas', is_tentative: true });
		expect(normalizeTypedItem('Restoration (Silas)', false)).toEqual({
			text: 'Restoration (Silas)',
			is_tentative: false
		});
	});
});

describe('Saturday-labeled lists (2022–2025)', () => {
	it('files a Saturday under the next day, the weekend’s Sunday', () => {
		const w = parseWeekLine('Dec 6: 5 Christmas Party', 2025);
		expect(w?.label_date).toBe('2025-12-06');
		expect(w?.week_of).toBe('2025-12-07');
		expect(w?.warning).toBeUndefined();
		expect(w?.items[0]).toMatchObject({ text: '5 Christmas Party', starts_on: '2025-12-05' });
	});

	it('rolls Sat Dec 31 into the next year’s first Sunday', () => {
		expect(parseWeekLine('Dec 31:', 2022)?.week_of).toBe('2023-01-01');
	});

	it('reads lines without a colon and full month names', () => {
		expect(parseWeekLine('Nov 15 18-20 ETS 14 Open Mic (14 Tree Planting)', 2025)?.items).toEqual([
			{ text: '18-20 ETS', is_tentative: false, starts_on: '2025-11-18', ends_on: '2025-11-20' },
			{ text: '14 Open Mic', is_tentative: false, starts_on: '2025-11-14', ends_on: null },
			{ text: '14 Tree Planting', is_tentative: true, starts_on: '2025-11-14', ends_on: null }
		]);
		expect(parseWeekLine('July 26: Birthday', 2025)?.week_of).toBe('2025-07-27');
		expect(parseWeekLine('Dec 13', 2025)).toMatchObject({ week_of: '2025-12-14', items: [] });
	});

	it('reads "2/" as a day prefix and drops a separator colon', () => {
		expect(items('2/ Mount Zion / Mom and Dad')).toEqual([
			['2 Mount Zion', false],
			['Mom and Dad', false]
		]);
		expect(items('5 Picnic: 7/ Mount Zion')).toEqual([
			['5 Picnic', false],
			['7 Mount Zion', false]
		]);
	});

	it('keeps date and day qualifiers attached', () => {
		expect(items('Gather (Feb 28)')).toEqual([['Gather (Feb 28)', false]]);
		expect(items('Timothy recruiting night (9th or 10th)')).toEqual([
			['Timothy recruiting night (9th or 10th)', false]
		]);
		expect(items('House Party (Sat) Matt & Barn Dance (Sun)')).toEqual([
			['House Party (Sat)', false],
			['Matt & Barn Dance (Sun)', false]
		]);
		expect(items('Jonathan and Sara (and Michael)')).toEqual([
			['Jonathan and Sara (and Michael)', false]
		]);
		expect(items('Visit Camp and Hike (fish?)')).toEqual([['Visit Camp and Hike (fish?)', false]]);
	});

	it('splits on ";" and keeps unknown prefixes and unbalanced text verbatim', () => {
		expect(items('Coffee with Gordon; Josiah and Leah (8/6 4PM)')).toEqual([
			['Coffee with Gordon', false],
			['Josiah and Leah (8/6 4PM)', false]
		]);
		expect(items('W) Work at House // Pack Garage')).toEqual([
			['W) Work at House', false],
			['Pack Garage', false]
		]);
		const odd = items('Germany (M: Shop, T: CG, W: Tune, R: LT, F: Din');
		expect(odd.map(([t]) => t).join(' ')).toBe('Germany (M: Shop, T: CG, W: Tune, R: LT, F: Din');
	});

	it('dates weekday and ordinal prefixes inside the Mon–Sun week', () => {
		expect(parseLeadingDate('Fri 16 = Lessons and Carols', '2022-12-18').starts_on).toBe(
			'2022-12-16'
		);
		expect(parseLeadingDate('Sat: Run', '2024-02-04').starts_on).toBe('2024-02-03');
		expect(parseLeadingDate('6th 🌶', '2022-11-06').starts_on).toBe('2022-11-06');
	});

	it('detects the label weekday, flags other weekdays, and finds duplicates', () => {
		const sat = parseWeekList('Dec 6: A\nNov 29: B', 2025);
		expect(detectLabelDay(sat)).toBe('saturday');
		expect(detectLabelDay(parseWeekList('Dec 13: A', 2026))).toBe('sunday');
		const odd = parseWeekLine('Dec 10: Party', 2025); // a Wednesday
		expect(odd?.warning).toMatch(/not a Saturday or Sunday/);
		expect(odd?.week_of).toBe('2025-12-14');
		expect(duplicateWeeks(parseWeekList('Dec 6: A\nDec 7: B', 2025))).toEqual(['2025-12-07']);
	});

	for (const year of [2022, 2023, 2024, 2025]) {
		it(`every ${year} label is a Saturday and maps to a unique Sunday`, () => {
			const weeks = parseWeekList(readFileSync(`scripts/weekends/list-${year}.txt`, 'utf8'), year);
			expect(detectLabelDay(weeks)).toBe('saturday');
			expect(weeks.every((w) => !w.warning)).toBe(true);
			expect(duplicateWeeks(weeks)).toEqual([]);
		});
	}

	it('year lists never claim the same week', () => {
		const all = [2022, 2023, 2024, 2025, 2026].flatMap((y) =>
			parseWeekList(readFileSync(`scripts/weekends/list-${y}.txt`, 'utf8'), y)
		);
		expect(duplicateWeeks(all)).toEqual([]);
		expect(all).toHaveLength(34 + 52 * 4);
	});
});
