import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'svelte/compiler';
import { describe, expect, it } from 'vitest';

/**
 * Lightweight checks for docs/ui-guidelines.md. Parses every .svelte file with
 * Svelte's own parser (no regex on markup) and flags:
 *  - icon-only <button>/<Button> with no aria-label, aria-labelledby, title or label
 *  - a route page with more than one <h1> (PageHeader renders the page's h1)
 *  - skipped heading levels within one file (h2 → h4)
 *
 * Existing offenders live in the allow-lists below with a TODO. The lists only
 * shrink: a fixed file must come off its list (the "stale" tests fail otherwise).
 */

/** TODO(ui-guidelines): give these icon-only buttons an aria-label. */
const ICON_BUTTON_ALLOW: string[] = [];
/** TODO(ui-guidelines): one h1 per page. */
const MULTI_H1_ALLOW: string[] = [];
/** TODO(ui-guidelines): don't skip heading levels. */
const HEADING_SKIP_ALLOW: string[] = [];

type Node = {
	type: string;
	name?: string;
	data?: string;
	attributes?: Attr[];
	[key: string]: unknown;
};
type Attr = { type: string; name?: string };
type Fragment = { nodes: Node[] };

function svelteFiles(dir: string): string[] {
	const out: string[] = [];
	for (const name of readdirSync(dir)) {
		const p = join(dir, name);
		if (statSync(p).isDirectory()) out.push(...svelteFiles(p));
		else if (name.endsWith('.svelte')) out.push(p);
	}
	return out;
}

function isFragment(v: unknown): v is Fragment {
	return !!v && typeof v === 'object' && Array.isArray((v as Fragment).nodes);
}

/** Child fragments of a node in source order (if/else, each, await, snippets, elements). */
function childFragments(node: Node): Fragment[] {
	const keys = [
		'fragment',
		'consequent',
		'alternate',
		'body',
		'fallback',
		'pending',
		'then',
		'catch'
	];
	return keys.map((k) => node[k]).filter(isFragment);
}

function walk(fragment: Fragment, visit: (node: Node) => void) {
	for (const node of fragment.nodes) {
		visit(node);
		for (const child of childFragments(node)) walk(child, visit);
	}
}

function lucideIcons(source: string): Set<string> {
	const names = new Set<string>();
	for (const m of source.matchAll(
		/import\s+(\w+)\s+from\s+['"]@lucide\/svelte\/icons\/[^'"]+['"]/g
	))
		names.add(m[1]);
	return names;
}

const NAME_ATTRS = new Set(['aria-label', 'aria-labelledby', 'title']);

function hasNameAttr(node: Node): boolean {
	return (node.attributes ?? []).some(
		(a) =>
			a.type === 'SpreadAttribute' ||
			(a.type === 'Attribute' &&
				(NAME_ATTRS.has(a.name ?? '') || (node.type === 'Component' && a.name === 'label')))
	);
}

/** True when the content reads as text: literal text, an expression, a render tag, or a non-icon component. */
function contentKind(
	fragment: Fragment | undefined,
	icons: Set<string>
): { text: boolean; icon: boolean } {
	const kind = { text: false, icon: false };
	if (!fragment) return kind;
	for (const node of fragment.nodes) {
		if (node.type === 'Text' && (node.data ?? '').trim()) kind.text = true;
		else if (['ExpressionTag', 'RenderTag', 'HtmlTag'].includes(node.type)) kind.text = true;
		else if (node.type === 'Component') {
			if (icons.has(node.name ?? '')) kind.icon = true;
			else kind.text = true;
		} else if (node.type === 'RegularElement' && node.name === 'svg') kind.icon = true;
		else if (node.type === 'RegularElement' && node.name === 'img') {
			if ((node.attributes ?? []).some((a) => a.name === 'alt')) kind.text = true;
			else kind.icon = true;
		}
		for (const child of childFragments(node)) {
			if (node.type === 'RegularElement' && node.name === 'svg') continue;
			const inner = contentKind(child, icons);
			kind.text ||= inner.text;
			kind.icon ||= inner.icon;
		}
	}
	return kind;
}

function headingLevel(node: Node): number | null {
	if (node.type === 'RegularElement' && /^h[1-6]$/.test(node.name ?? ''))
		return Number(node.name!.slice(1));
	if (node.type === 'Component' && node.name === 'PageHeader') return 1;
	return null;
}

/** Most h1s that can render at once: if/else branches take the max, an h1 in a loop counts as many. */
function h1Count(fragment: Fragment | null | undefined): number {
	if (!fragment) return 0;
	let n = 0;
	for (const node of fragment.nodes) {
		if (headingLevel(node) === 1) n += 1;
		if (node.type === 'IfBlock')
			n += Math.max(
				h1Count(node.consequent as Fragment),
				h1Count(node.alternate as Fragment | null)
			);
		else if (node.type === 'EachBlock') n += h1Count(node.body as Fragment) * 2;
		else if (node.type === 'AwaitBlock')
			n += Math.max(
				h1Count(node.pending as Fragment),
				h1Count(node.then as Fragment),
				h1Count(node.catch as Fragment)
			);
		else if (node.type === 'SnippetBlock') continue;
		else for (const child of childFragments(node)) n += h1Count(child);
	}
	return n;
}

const root = process.cwd();
const files = svelteFiles(join(root, 'src'));
const parsed = files.map((file) => {
	const source = readFileSync(file, 'utf8');
	const ast = parse(source, { modern: true }) as unknown as { fragment: Fragment };
	return { file: relative(root, file), source, ast };
});

const iconOnly: string[] = [];
const multiH1: string[] = [];
const skips: string[] = [];
for (const { file, source, ast } of parsed) {
	const icons = lucideIcons(source);
	const levels: number[] = [];
	walk(ast.fragment, (node) => {
		const isButton =
			(node.type === 'RegularElement' && node.name === 'button') ||
			(node.type === 'Component' && node.name === 'Button');
		if (isButton && !hasNameAttr(node)) {
			const kind = contentKind(node.fragment as Fragment, icons);
			if (kind.icon && !kind.text) iconOnly.push(file);
		}
		const level = headingLevel(node);
		if (level) levels.push(level);
	});
	for (let i = 1; i < levels.length; i++) {
		if (levels[i] > levels[i - 1] + 1) {
			skips.push(file);
			break;
		}
	}
	if (file.endsWith('+page.svelte') && h1Count(ast.fragment) > 1) multiH1.push(file);
}
const uniq = (xs: string[]) => [...new Set(xs)].sort();

describe('ui guidelines (docs/ui-guidelines.md)', () => {
	it('parses the app', () => {
		expect(parsed.length).toBeGreaterThan(100);
	});
	it('icon-only buttons have a name', () => {
		expect(uniq(iconOnly).filter((f) => !ICON_BUTTON_ALLOW.includes(f))).toEqual([]);
	});
	it('one h1 per route page', () => {
		expect(uniq(multiH1).filter((f) => !MULTI_H1_ALLOW.includes(f))).toEqual([]);
	});
	it('no skipped heading levels', () => {
		expect(uniq(skips).filter((f) => !HEADING_SKIP_ALLOW.includes(f))).toEqual([]);
	});
	it('allow-lists hold no fixed files', () => {
		expect(ICON_BUTTON_ALLOW.filter((f) => !iconOnly.includes(f))).toEqual([]);
		expect(MULTI_H1_ALLOW.filter((f) => !multiH1.includes(f))).toEqual([]);
		expect(HEADING_SKIP_ALLOW.filter((f) => !skips.includes(f))).toEqual([]);
	});
});
