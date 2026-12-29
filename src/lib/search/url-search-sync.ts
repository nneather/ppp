/**
 * Debounced search input ⇄ URL `?q=` sync without the in-flight overwrite race.
 *
 * The bug this exists to prevent (iPhone PWA, Contacts, Dec 2026): a search box
 * that mirrors `?q=` from the URL *and* writes `?q=` after a debounce will
 * clobber the user's keystrokes whenever the URL catches up to an older value:
 *
 *   type "smi" → debounce writes ?q=smi → user keeps typing "smith"
 *   → navigation for "smi" lands → "URL changed, copy it into the input"
 *   → input snaps back to "smi" (letters removed), or, after a backspace,
 *     an older longer value reappears (letters added).
 *
 * Rule implemented here: the input is the source of truth while the user is
 * typing. A URL value is copied into the input only when it is a genuine
 * external change (back/forward, a reset link, a full navigation), never when
 * it is an echo of a value we wrote ourselves.
 *
 * Framework-free so it can be unit tested; Svelte pages hold the `$state` and
 * call `input()` / `observe()`.
 */

export function normalizeSearchQuery(raw: string | null | undefined): string {
	return (raw ?? '').trim();
}

/** Reads and normalizes `?{key}=` from a URL. */
export function searchQueryFromUrl(
	url: { readonly searchParams: Pick<URLSearchParams, 'get'> },
	key = 'q'
): string {
	return normalizeSearchQuery(url.searchParams.get(key));
}

/**
 * Same path/params/hash as `url`, with `?{key}=` set to `q` (or removed when
 * empty). Returns a root-relative href suitable for `goto`.
 */
export function hrefWithSearchQuery(url: { readonly href: string }, q: string, key = 'q'): string {
	const next = new URL(url.href);
	const norm = normalizeSearchQuery(q);
	if (norm) next.searchParams.set(key, norm);
	else next.searchParams.delete(key);
	const search = next.searchParams.toString();
	return `${next.pathname}${search ? `?${search}` : ''}${next.hash}`;
}

type TimerHandle = ReturnType<typeof setTimeout>;

export type UrlSearchSyncOptions = {
	/** Normalized `q` currently in the URL when the page mounts. */
	initialUrlQ: string;
	debounceMs: number;
	/** Write `q` (normalized; '' means remove) to the URL. Called after the debounce or on `clear()`. */
	commit: (q: string) => void;
	/** Injected for tests; default to the globals. */
	setTimer?: (fn: () => void, ms: number) => TimerHandle;
	clearTimer?: (handle: TimerHandle) => void;
};

/** Bound on remembered in-flight writes; stale entries are dropped oldest-first. */
const MAX_PENDING = 16;

export class UrlSearchSync {
	#commit: (q: string) => void;
	#debounceMs: number;
	#setTimer: (fn: () => void, ms: number) => TimerHandle;
	#clearTimer: (handle: TimerHandle) => void;

	#timer: TimerHandle | null = null;
	/** Values we wrote to the URL that have not been observed back yet, oldest first. */
	#pending: string[] = [];
	/** Last URL `q` passed to `observe()` — used to ignore effect re-runs where `q` did not change. */
	#observed: string;
	/** Last value the URL has, or is about to have (observed or written by us). */
	#target: string;

	constructor(opts: UrlSearchSyncOptions) {
		this.#commit = opts.commit;
		this.#debounceMs = opts.debounceMs;
		this.#setTimer = opts.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
		this.#clearTimer = opts.clearTimer ?? ((h) => clearTimeout(h));
		this.#observed = normalizeSearchQuery(opts.initialUrlQ);
		this.#target = this.#observed;
	}

	/** True while a debounced write is scheduled. */
	get hasPendingInput(): boolean {
		return this.#timer != null;
	}

	/** The user typed; schedule a debounced URL write. */
	input(raw: string): void {
		this.#cancelTimer();
		const q = normalizeSearchQuery(raw);
		// Trailing space, or typed back to what the URL already has: nothing to write.
		if (q === this.#target) return;
		this.#timer = this.#setTimer(() => {
			this.#timer = null;
			this.#write(q);
		}, this.#debounceMs);
	}

	/** Clear button: cancel any pending debounce and write '' immediately. */
	clear(): void {
		this.#cancelTimer();
		this.#write('');
	}

	/**
	 * Another code path (tab switch, sort change, filter chip) is about to put
	 * `q` into the URL itself. Cancels the debounce (its value is included in
	 * that navigation) and remembers `q` as our own write.
	 */
	markPushed(raw: string): void {
		this.#cancelTimer();
		this.#remember(normalizeSearchQuery(raw));
	}

	/**
	 * Reconcile the URL's current `q` with the input.
	 *
	 * @returns the value the input should be set to, or `null` to leave the input alone.
	 */
	observe(rawUrlQ: string, currentInput: string): string | null {
		const urlQ = normalizeSearchQuery(rawUrlQ);
		// The caller's effect re-ran for an unrelated URL change (tab, sort, …).
		if (urlQ === this.#observed) return null;
		this.#observed = urlQ;

		const idx = this.#pending.lastIndexOf(urlQ);
		if (idx !== -1) {
			// Echo of our own write (possibly an older one landing late). Anything
			// written before it is superseded. The input already holds what the
			// user typed since, so it must not be touched.
			this.#pending.splice(0, idx + 1);
			return null;
		}

		// Genuine external change (back/forward, reset link, full navigation):
		// it wins over whatever was half-typed and not yet written.
		this.#cancelTimer();
		this.#pending = [];
		this.#target = urlQ;
		if (normalizeSearchQuery(currentInput) === urlQ) return null;
		return urlQ;
	}

	/** Stop the debounce (component teardown). */
	destroy(): void {
		this.#cancelTimer();
	}

	#write(q: string): void {
		this.#remember(q);
		this.#commit(q);
	}

	#remember(q: string): void {
		this.#target = q;
		// URL already shows `q` and nothing else is in flight: no observation will
		// follow, so don't leave a stale entry behind.
		if (q === this.#observed && this.#pending.length === 0) return;
		this.#pending.push(q);
		if (this.#pending.length > MAX_PENDING) {
			this.#pending.splice(0, this.#pending.length - MAX_PENDING);
		}
	}

	#cancelTimer(): void {
		if (this.#timer != null) {
			this.#clearTimer(this.#timer);
			this.#timer = null;
		}
	}
}
