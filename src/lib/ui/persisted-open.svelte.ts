/** Stored open/closed value for a section key, or null when unset or unreadable. */
export function readPersistedOpen(storageKey: string): boolean | null {
	try {
		const stored = localStorage.getItem(storageKey);
		if (stored === '1') return true;
		if (stored === '0') return false;
	} catch {
		// Private mode or storage disabled: keep the default.
	}
	return null;
}

export function writePersistedOpen(storageKey: string, open: boolean): void {
	try {
		localStorage.setItem(storageKey, open ? '1' : '0');
	} catch {
		// ignore
	}
}

/**
 * Open/closed state for a collapsible section, remembered on this device
 * (localStorage). Call during component init. The stored value is read after
 * mount so server and client render the same first frame.
 */
export function persistedOpen(storageKey: string, initial: boolean) {
	let value = $state(initial);
	$effect(() => {
		const stored = readPersistedOpen(storageKey);
		if (stored !== null) value = stored;
	});
	return {
		get open() {
			return value;
		},
		set open(next: boolean) {
			value = next;
			writePersistedOpen(storageKey, next);
		}
	};
}
