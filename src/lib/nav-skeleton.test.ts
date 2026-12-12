import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { skeletonNavTarget } from './nav-skeleton.ts';

describe('skeletonNavTarget', () => {
	const to = { url: new URL('https://x.test/library?q=Owen') };
	it('returns null when nothing is navigating', () => {
		expect(skeletonNavTarget({ to: null }, '/library')).toBeNull();
	});
	it('keeps the page mounted for same-path (query-string / shallow) navigations', () => {
		expect(skeletonNavTarget({ to }, '/library')).toBeNull();
	});
	it('returns the target when moving to a different page', () => {
		expect(skeletonNavTarget({ to }, '/dashboard')).toBe(to);
	});
});

/** Pages without <title> keep the previous page's tab title after client-side navigation. */
describe('route titles', () => {
	function pages(dir: string): string[] {
		const out: string[] = [];
		for (const name of readdirSync(dir)) {
			const p = join(dir, name);
			if (statSync(p).isDirectory()) out.push(...pages(p));
			else if (name === '+page.svelte') out.push(p);
		}
		return out;
	}
	const all = pages(join(process.cwd(), 'src/routes'));
	it('finds route pages', () => {
		expect(all.length).toBeGreaterThan(20);
	});
	it('every +page.svelte sets a <title>', () => {
		const missing = all.filter((p) => !/<title>[^<]*\S[^<]*<\/title>/.test(readFileSync(p, 'utf8')));
		expect(missing).toEqual([]);
	});
});
