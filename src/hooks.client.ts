import type { ClientInit, HandleClientError } from '@sveltejs/kit/hooks';
import { installClientRecovery } from '#lib/pwa/client-recovery.ts';

installClientRecovery();

/**
 * Kit 3 calls this for every error, including expected `error(404, …)` and framework 404s.
 * Keep their own status/message (Kit 2 never passed them here); only mask unexpected errors.
 */
export const handleError: HandleClientError = ({ kind, error, event }) => {
	if (kind !== 'unknown') return;
	console.error('[client]', event.url.pathname, error);
	return {
		message: 'Something went wrong loading this page.'
	};
};

/**
 * The server ships stylesheets as non-blocking preloads (see `non-blocking-css.ts`) so the crest
 * splash can paint first. Hold hydration until they are applied (or 4 s pass) so the app never
 * renders unstyled. In dev there are no such links and this resolves immediately.
 */
export const init: ClientInit = () =>
	new Promise<void>((resolve) => {
		const links = () =>
			Array.from(document.querySelectorAll<HTMLLinkElement>('link[data-ppp-css]'));
		const pending = () =>
			links().filter(
				(l) => !l.hasAttribute('data-ppp-css-ready') && !(l.rel === 'stylesheet' && l.sheet)
			).length;
		if (pending() === 0) return resolve();
		const started = performance.now();
		let forced = false;
		const tick = () => {
			const elapsed = performance.now() - started;
			if (pending() === 0 || elapsed > 4000) return resolve();
			if (!forced && elapsed > 1500) {
				// onload never fired (odd WebKit builds): apply the sheets the normal way.
				forced = true;
				for (const l of links()) if (!l.hasAttribute('data-ppp-css-ready')) l.rel = 'stylesheet';
			}
			setTimeout(tick, 20);
		};
		tick();
	});
