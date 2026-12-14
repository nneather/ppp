/**
 * First-paint helper for the PWA launch screen.
 *
 * SvelteKit puts its stylesheets in <head> as `<link rel="stylesheet">`, which blocks the first
 * paint, so the crest splash in `app.html` only appeared after the CSS finished downloading. This
 * rewrites those links to `rel="preload"` (fetched at high priority, not render-blocking) and
 * flips them to real stylesheets on load. `hooks.client.ts` waits for the `data-ppp-css-ready`
 * marker before the app hydrates, so the app never renders unstyled; the boot shell covers the
 * page until then. `<noscript>` keeps a normal blocking link for no-JS clients.
 */
const STYLESHEET_LINK = /<link\b[^>]*\brel="stylesheet"[^>]*>/g;

const MARK_READY =
	"this.onload=null;this.rel='stylesheet';this.setAttribute('data-ppp-css-ready','')";
const MARK_FAILED =
	"this.onerror=null;this.rel='stylesheet';this.setAttribute('data-ppp-css-ready','')";

export function makeStylesheetsNonBlocking(html: string): string {
	return html.replace(STYLESHEET_LINK, (tag) => {
		const href = /\bhref="([^"]+)"/.exec(tag)?.[1];
		if (!href) return tag;
		return (
			'<link rel="preload" as="style" href="' +
			href +
			'" data-ppp-css onload="' +
			MARK_READY +
			'" onerror="' +
			MARK_FAILED +
			'">' +
			'<noscript><link rel="stylesheet" href="' +
			href +
			'"></noscript>'
		);
	});
}
