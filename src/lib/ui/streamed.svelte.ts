/**
 * Render a streamed load promise without flashing back to "Loading…" ([414]).
 *
 * `{#await data.promise}` drops to its pending branch every time the load
 * re-runs (any `invalidate`), which unmounts the resolved section, shrinks the
 * page, and clamps the `<main>` scroll position. This keeps the last resolved
 * value on screen until the new promise settles, then swaps it in place, so
 * components below get new props instead of being remounted.
 *
 * Call during component init. On the server (no effects) it stays pending,
 * which matches what `{#await}` rendered there.
 */
export type StreamedState<T> = {
	readonly value: T | undefined;
	/** True until the first promise settles. Later reloads keep the old value. */
	readonly pending: boolean;
	/** Set when the first promise rejects and there is no value to show. */
	readonly failed: boolean;
};

export function streamed<T>(
	getPromise: () => Promise<T> | null | undefined,
	/** Identity of what is loaded (e.g. the study id). A new key drops the old value. */
	getKey: () => unknown = () => null
): StreamedState<T> {
	let value = $state<T | undefined>(undefined);
	let settled = $state(false);
	let failed = $state(false);
	let lastKey: unknown = undefined;
	let hasKey = false;

	$effect(() => {
		const promise = getPromise();
		const key = getKey();
		if (hasKey && key !== lastKey) {
			// Another paper or sermon: never show its predecessor's data.
			value = undefined;
			settled = false;
			failed = false;
		}
		lastKey = key;
		hasKey = true;
		if (!promise) return;
		let live = true;
		promise.then(
			(next) => {
				if (!live) return;
				value = next;
				settled = true;
				failed = false;
			},
			() => {
				if (!live) return;
				// A failed reload keeps the last good value.
				if (!settled) failed = true;
				settled = true;
			}
		);
		return () => {
			live = false;
		};
	});

	return {
		get value() {
			return value;
		},
		get pending() {
			return !settled;
		},
		get failed() {
			return failed && value === undefined;
		}
	};
}
