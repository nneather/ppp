import { describe, expect, it } from 'vitest';
import { buildWeekViews } from '../server/loaders';

const item = (text: string, is_tentative = false, deleted_at: string | null = null) => ({
	id: text,
	weekend_id: 'w',
	text,
	is_tentative,
	sort_order: 1,
	starts_on: null,
	ends_on: null,
	whole_weekend: false,
	deleted_at
});

describe('buildWeekViews', () => {
	it('fills missing weeks as open, greys weeks before the first record, drops deleted items', () => {
		const views = buildWeekViews(
			['2022-05-08', '2022-05-15', '2022-05-22', '2022-05-29'],
			[
				{
					id: 'a',
					week_of: '2022-05-15',
					note: null,
					weekend_items: [item('X'), item('Y', false, '2026-01-01')]
				},
				{ id: 'b', week_of: '2022-05-29', note: null, weekend_items: [item('P'), item('Q')] }
			],
			'2022-05-15'
		);
		expect(views.map((v) => [v.week_of, v.level, v.no_data, v.items.length])).toEqual([
			['2022-05-08', 'open', true, 0],
			['2022-05-15', 'light', false, 1],
			['2022-05-22', 'open', false, 0],
			['2022-05-29', 'busy', false, 2]
		]);
	});
});

describe('buildWeekViews with sermons and overrides', () => {
	it('puts a sermon on its week, counts it, and lets an override win', () => {
		const views = buildWeekViews(
			['2026-02-08', '2026-02-15', '2026-02-22'],
			[
				{
					id: 'a',
					week_of: '2026-02-08',
					note: null,
					weekend_items: [item('Mt. Zion (Mark 9:2-13)')]
				},
				{ id: 'b', week_of: '2026-02-22', note: null, busy_override: 'busy', weekend_items: [] }
			],
			'2022-05-15',
			[
				{
					id: 's1',
					preached_on: '2026-02-08',
					venue_name: 'Mt. Zion Presbyterian',
					topic: null,
					passage_display: 'Mark 9:2-13'
				},
				{
					id: 's2',
					preached_on: '2026-02-10',
					venue_name: 'Covenant Seminary',
					topic: 'Chapel',
					passage_display: null
				}
			]
		);
		expect(views[0]).toMatchObject({ level: 'busy', merged_item_ids: ['Mt. Zion (Mark 9:2-13)'] });
		expect(views[0].sermons.map((s) => s.id)).toEqual(['s1', 's2']); // Tue Feb 10 → back to Sun Feb 8
		// Two sermons that week (Sunday + Tuesday chapel) → busy; the Mt. Zion list line is not a third.
		expect(views[1]).toMatchObject({ level: 'open', override: null });
		expect(views[2]).toMatchObject({ auto_level: 'open', override: 'busy', level: 'busy' });
	});
});
