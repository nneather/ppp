/**
 * Open/closed state for a collapsible section, remembered on this device
 * (localStorage). Call during component init. The stored value is read after
 * mount so server and client render the same first frame.
 */
export function persistedOpen(storageKey: string, initial: boolean) {
	let value = $state(initial);
	$effect(() => {
		try {
			const stored = localStorage.getItem(storageKey);
			if (stored === '1') value = true;
			else if (stored === '0') value = false;
		} catch {
			// Private mode or storage disabled: keep the default.
		}
	});
	return {
		get open() {
			return value;
		},
		set open(next: boolean) {
			value = next;
			try {
				localStorage.setItem(storageKey, next ? '1' : '0');
			} catch {
				// ignore
			}
		}
	};
}
