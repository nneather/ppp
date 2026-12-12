/**
 * Which in-progress navigation should swap the page for the module skeleton.
 *
 * Kit 3: `goto(url, { shallow: true })` now fires a navigation (it sets `navigating`),
 * where Kit 2's `replaceState` did not. Showing the skeleton for it unmounts and remounts
 * the current page, wiping its local state (e.g. text typed into the library search box,
 * which then snaps back to the server's unfiltered list). `navigating` from `$app/state`
 * does not expose `shallow` at runtime (3.5.2), so we skip the skeleton for any navigation
 * that stays on the same path — query-string updates keep the page mounted.
 */
export function skeletonNavTarget<T extends { url: URL }>(
	nav: { to: T | null },
	currentPathname: string
): T | null {
	const to = nav.to;
	if (!to) return null;
	return to.url.pathname === currentPathname ? null : to;
}
