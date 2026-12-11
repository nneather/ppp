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
