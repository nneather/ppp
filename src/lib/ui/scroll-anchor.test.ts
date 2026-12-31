import { describe, expect, it } from 'vitest';
import { chooseAnchorIndex, keepScrollAnchored, scrollCorrection } from './scroll-anchor';

describe('chooseAnchorIndex', () => {
	const view = { top: 100, bottom: 900 };

	it('picks the first rect that reaches into the view', () => {
		expect(
			chooseAnchorIndex(
				[
					{ top: -400, bottom: 50 },
					{ top: 60, bottom: 300 },
					{ top: 310, bottom: 500 }
				],
				view
			)
		).toBe(1);
	});

	it('skips rects entirely above or below the view', () => {
		expect(
			chooseAnchorIndex(
				[
					{ top: 0, bottom: 100 },
					{ top: 900, bottom: 1000 }
				],
				view
			)
		).toBe(-1);
	});
});

describe('scrollCorrection', () => {
	it('returns how far the anchor moved', () => {
		expect(scrollCorrection(240, 40)).toBe(-200);
		expect(scrollCorrection(240, 600)).toBe(360);
	});

	it('ignores sub-pixel noise', () => {
		expect(scrollCorrection(240, 240.4)).toBe(0);
	});
});

describe('keepScrollAnchored', () => {
	it('just runs the refresh where there is no DOM', async () => {
		await expect(keepScrollAnchored(async () => 7)).resolves.toBe(7);
	});
});
