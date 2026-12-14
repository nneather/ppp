import { describe, expect, it } from 'vitest';
import { makeStylesheetsNonBlocking } from './non-blocking-css.ts';

describe('makeStylesheetsNonBlocking', () => {
	it('turns stylesheet links into non-blocking preloads with a noscript fallback', () => {
		const out = makeStylesheetsNonBlocking(
			'<head><link href="./_app/immutable/assets/0.abc.css" rel="stylesheet"><link href="./x.js" rel="modulepreload"></head>'
		);
		expect(out).toContain('rel="preload" as="style" href="./_app/immutable/assets/0.abc.css"');
		expect(out).toContain('data-ppp-css');
		expect(out).toContain("setAttribute('data-ppp-css-ready','')");
		expect(out).toContain(
			'<noscript><link rel="stylesheet" href="./_app/immutable/assets/0.abc.css"></noscript>'
		);
		expect(out).toContain('<link href="./x.js" rel="modulepreload">');
		expect(out).not.toMatch(/<link href="[^"]+\.css" rel="stylesheet">/);
	});

	it('handles several links and leaves other markup alone', () => {
		const html =
			'<link href="a.css" rel="stylesheet"><link rel="stylesheet" href="b.css"><p>hi</p>';
		const out = makeStylesheetsNonBlocking(html);
		expect(out.match(/data-ppp-css /g)).toHaveLength(2);
		expect(out).toContain('<p>hi</p>');
	});

	it('is a no-op without stylesheets', () => {
		expect(makeStylesheetsNonBlocking('<p>x</p>')).toBe('<p>x</p>');
	});
});
