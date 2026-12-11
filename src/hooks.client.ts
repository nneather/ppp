import type { HandleClientError } from '@sveltejs/kit/hooks';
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
