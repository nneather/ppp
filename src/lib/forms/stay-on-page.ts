import type { SubmitFunction } from '$app/forms';

/**
 * SvelteKit 3 `use:enhance` navigates to the action's URL when it differs from the current one
 * (e.g. `?/save` on a page that has filters in its query string, or a cross-page action).
 * PPP's forms expect the SvelteKit 2 behaviour: apply the result on the current page.
 * Use this instead of a bare `use:enhance`; custom callbacks call `update({ navigate: false })`.
 */
export const stayOnPage: SubmitFunction =
	() =>
	async ({ update }) =>
		update({ navigate: false });
