import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
	UrlSearchSync,
	hrefWithSearchQuery,
	normalizeSearchQuery,
	searchQueryFromUrl
} from '#lib/search/url-search-sync.ts';

const DEBOUNCE = 300;

/**
 * Simulates a page: an `<input>` value, a URL whose `?q=` updates only after
 * a navigation finishes (`navMs` later), and an effect that calls `observe()`
 * whenever the URL changes — the same wiring the Svelte pages use.
 */
function harness(opts: { initialUrlQ?: string; navMs?: number } = {}) {
	const navMs = opts.navMs ?? 150;
	const state = {
		input: opts.initialUrlQ ?? '',
		urlQ: opts.initialUrlQ ?? '',
		commits: [] as string[]
	};

	const setUrl = (q: string) => {
		if (q === state.urlQ) return;
		state.urlQ = q;
		const next = sync.observe(q, state.input);
		if (next !== null) state.input = next;
	};

	const sync: UrlSearchSync = new UrlSearchSync({
		initialUrlQ: state.urlQ,
		debounceMs: DEBOUNCE,
		commit: (q) => {
			state.commits.push(q);
			// navigation in flight; URL catches up later
			setTimeout(() => setUrl(q), navMs);
		}
	});

	return {
		state,
		sync,
		type(text: string) {
			state.input = text;
			sync.input(text);
		},
		/** Type one character at a time, `gapMs` apart. */
		typeChars(from: string, to: string, gapMs: number) {
			for (let i = from.length + 1; i <= to.length; i++) {
				this.type(to.slice(0, i));
				vi.advanceTimersByTime(gapMs);
			}
		},
		backspaceTo(target: string, gapMs: number) {
			while (state.input.length > target.length) {
				this.type(state.input.slice(0, -1));
				vi.advanceTimersByTime(gapMs);
			}
		},
		clear() {
			state.input = '';
			sync.clear();
		},
		/** Browser back/forward, reset link, etc. */
		externalNavigate(q: string) {
			setUrl(q);
		}
	};
}

describe('normalizeSearchQuery / URL helpers', () => {
	it('trims and handles nullish', () => {
		expect(normalizeSearchQuery('  smith ')).toBe('smith');
		expect(normalizeSearchQuery(null)).toBe('');
		expect(normalizeSearchQuery(undefined)).toBe('');
	});

	it('reads q from a URL', () => {
		expect(searchQueryFromUrl(new URL('https://x.test/contacts?q=%20jo%20&tab=households'))).toBe(
			'jo'
		);
		expect(searchQueryFromUrl(new URL('https://x.test/contacts'))).toBe('');
	});

	it('sets / removes q while keeping other params and hash', () => {
		const url = new URL('https://x.test/contacts?tab=households&sort=list&q=old#top');
		expect(hrefWithSearchQuery(url, ' new ')).toBe('/contacts?tab=households&sort=list&q=new#top');
		expect(hrefWithSearchQuery(url, '')).toBe('/contacts?tab=households&sort=list#top');
		expect(hrefWithSearchQuery(new URL('https://x.test/contacts?q=a'), '')).toBe('/contacts');
	});
});

describe('UrlSearchSync', () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});
	afterEach(() => {
		vi.useRealTimers();
	});

	it('debounces: one URL write after typing pauses', () => {
		const h = harness();
		h.typeChars('', 'smith', 50);
		expect(h.state.commits).toEqual([]);
		vi.advanceTimersByTime(DEBOUNCE);
		expect(h.state.commits).toEqual(['smith']);
		vi.advanceTimersByTime(1000);
		expect(h.state.input).toBe('smith');
		expect(h.state.urlQ).toBe('smith');
	});

	it('keeps typed letters when an older URL write lands mid-typing (letters removed bug)', () => {
		const h = harness({ navMs: 150 });
		h.typeChars('', 'smi', 50);
		vi.advanceTimersByTime(DEBOUNCE); // commit "smi"; navigation in flight
		expect(h.state.commits).toEqual(['smi']);
		h.typeChars('smi', 'smith', 100); // "smi" URL lands during this
		expect(h.state.urlQ).toBe('smi');
		expect(h.state.input).toBe('smith');
		vi.advanceTimersByTime(2000);
		expect(h.state.commits).toEqual(['smi', 'smith']);
		expect(h.state.input).toBe('smith');
		expect(h.state.urlQ).toBe('smith');
	});

	it('rapid typing across many debounce boundaries never rewrites the input', () => {
		const h = harness({ navMs: 350 });
		const target = 'jonathan edwards';
		const seen: string[] = [];
		for (let i = 1; i <= target.length; i++) {
			h.type(target.slice(0, i));
			// alternate fast/slow keystrokes so debounces fire while navs are in flight
			vi.advanceTimersByTime(i % 3 === 0 ? DEBOUNCE + 20 : 60);
			seen.push(h.state.input);
			expect(h.state.input).toBe(target.slice(0, i));
		}
		vi.advanceTimersByTime(2000);
		expect(h.state.input).toBe(target);
		expect(h.state.urlQ).toBe(target);
		expect(h.state.commits.length).toBeGreaterThan(2);
	});

	it('keeps deletions when an older, longer URL value resolves (letters added bug)', () => {
		const h = harness({ navMs: 150 });
		h.type('smith');
		vi.advanceTimersByTime(DEBOUNCE); // commit "smith"
		h.backspaceTo('sm', 80); // "smith" lands while backspacing
		expect(h.state.urlQ).toBe('smith');
		expect(h.state.input).toBe('sm');
		vi.advanceTimersByTime(2000);
		expect(h.state.input).toBe('sm');
		expect(h.state.urlQ).toBe('sm');
	});

	it('ignores a stale echo arriving after a newer write was already observed', () => {
		const sync = new UrlSearchSync({ initialUrlQ: '', debounceMs: DEBOUNCE, commit: () => {} });
		sync.markPushed('ab');
		sync.markPushed('abc');
		// "ab" navigation was aborted; "abc" lands
		expect(sync.observe('abc', 'abcd')).toBeNull();
		// external change afterwards is still honoured
		expect(sync.observe('zzz', 'abcd')).toBe('zzz');
	});

	it('backspacing to empty writes an empty q', () => {
		const h = harness();
		h.type('al');
		vi.advanceTimersByTime(DEBOUNCE + 500);
		expect(h.state.urlQ).toBe('al');
		h.backspaceTo('', 40);
		vi.advanceTimersByTime(DEBOUNCE + 500);
		expect(h.state.input).toBe('');
		expect(h.state.urlQ).toBe('');
	});

	it('clear(): writes empty immediately and cancels a pending debounce', () => {
		const h = harness({ initialUrlQ: 'smith', navMs: 200 });
		h.type('smithe'); // debounce pending
		expect(h.sync.hasPendingInput).toBe(true);
		h.clear();
		expect(h.sync.hasPendingInput).toBe(false);
		expect(h.state.commits).toEqual(['']);
		vi.advanceTimersByTime(2000);
		expect(h.state.input).toBe('');
		expect(h.state.urlQ).toBe('');
		expect(h.state.commits).toEqual(['']);
	});

	it('clear() while an older write is in flight does not resurrect the old text', () => {
		const h = harness({ navMs: 400 });
		h.type('jones');
		vi.advanceTimersByTime(DEBOUNCE); // "jones" in flight
		h.clear();
		vi.advanceTimersByTime(2000);
		expect(h.state.input).toBe('');
		expect(h.state.urlQ).toBe('');
	});

	it('trailing space does not trigger a write or get stripped from the input', () => {
		const h = harness();
		h.type('john');
		vi.advanceTimersByTime(DEBOUNCE + 500);
		h.type('john ');
		vi.advanceTimersByTime(DEBOUNCE + 500);
		expect(h.state.commits).toEqual(['john']);
		expect(h.state.input).toBe('john ');
		h.typeChars('john ', 'john s', 10);
		vi.advanceTimersByTime(DEBOUNCE + 500);
		expect(h.state.input).toBe('john s');
		expect(h.state.urlQ).toBe('john s');
	});

	it('external URL change (back/forward) updates the input', () => {
		const h = harness({ initialUrlQ: 'smith' });
		h.externalNavigate('jones');
		expect(h.state.input).toBe('jones');
		h.externalNavigate('');
		expect(h.state.input).toBe('');
	});

	it('back/forward to a value we wrote earlier still updates the input', () => {
		const h = harness();
		h.type('ab');
		vi.advanceTimersByTime(DEBOUNCE + 500); // URL "ab" observed
		h.type('abc');
		vi.advanceTimersByTime(DEBOUNCE + 500); // URL "abc" observed
		h.externalNavigate('ab');
		expect(h.state.input).toBe('ab');
	});

	it('external change wins over a half-typed, not-yet-written value', () => {
		const h = harness({ initialUrlQ: 'smith', navMs: 100 });
		h.type('smithx'); // debounce pending
		h.externalNavigate(''); // e.g. reset link / back button
		expect(h.state.input).toBe('');
		vi.advanceTimersByTime(2000);
		// the pending debounce was cancelled; nothing re-wrote "smithx"
		expect(h.state.commits).toEqual([]);
		expect(h.state.input).toBe('');
		expect(h.state.urlQ).toBe('');
	});

	it('external change mid-flight is honoured after our own echo', () => {
		const h = harness({ navMs: 200 });
		h.type('ann');
		vi.advanceTimersByTime(DEBOUNCE + 300); // "ann" observed
		h.externalNavigate('bob');
		expect(h.state.input).toBe('bob');
		h.type('bobby');
		vi.advanceTimersByTime(DEBOUNCE + 300);
		expect(h.state.urlQ).toBe('bobby');
		expect(h.state.input).toBe('bobby');
	});

	it('observe() ignores effect re-runs where q did not change', () => {
		const sync = new UrlSearchSync({ initialUrlQ: 'a', debounceMs: DEBOUNCE, commit: () => {} });
		expect(sync.observe('a', 'abc')).toBeNull();
		expect(sync.observe(' a ', 'xyz')).toBeNull();
	});

	it('markPushed(): another navigation carrying q cancels the debounce and is treated as ours', () => {
		const commits: string[] = [];
		const sync = new UrlSearchSync({
			initialUrlQ: '',
			debounceMs: DEBOUNCE,
			commit: (q) => commits.push(q)
		});
		sync.input('jo');
		sync.markPushed('jo'); // e.g. tab switch built its URL with q=jo
		vi.advanceTimersByTime(DEBOUNCE * 2);
		expect(commits).toEqual([]);
		// the tab-switch navigation lands while the user has typed on
		expect(sync.observe('jo', 'jones')).toBeNull();
	});

	it('typing back to the URL value cancels the pending write', () => {
		const h = harness({ initialUrlQ: 'smith' });
		h.type('smit');
		h.type('smith');
		vi.advanceTimersByTime(DEBOUNCE * 2);
		expect(h.state.commits).toEqual([]);
	});

	it('destroy() cancels a pending write', () => {
		const h = harness();
		h.type('x');
		h.sync.destroy();
		vi.advanceTimersByTime(DEBOUNCE * 2);
		expect(h.state.commits).toEqual([]);
	});
});
