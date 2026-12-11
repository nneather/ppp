import type { BookAuthorAssignment } from '#lib/types/library.ts';

export type ParsedName = {
	first: string;
	middle: string;
	last: string;
	suffix: string;
	/** Full display as stored in person_label */
	label: string;
};

const NAME_SUFFIX_RE = /^(.*?)\s+(Jr\.?|Sr\.?|II|III|IV)$/i;

function splitSuffixFromLast(last: string): { last: string; suffix: string } {
	const m = last.trim().match(NAME_SUFFIX_RE);
	if (!m) return { last: last.trim(), suffix: '' };
	return { last: m[1]!.trim(), suffix: m[2]!.replace(/\.$/, '') === 'Jr' ? 'Jr.' : m[2]! };
}

/** Prefer structured `people` fields when present on the assignment. */
export function parseAuthorAssignment(a: BookAuthorAssignment): ParsedName {
	const label = a.person_label.trim();
	if (a.last_name?.trim()) {
		return {
			first: a.first_name?.trim() ?? '',
			middle: a.middle_name?.trim() ?? '',
			last: a.last_name.trim(),
			suffix: a.suffix?.trim() ?? '',
			label: label || a.last_name.trim()
		};
	}
	return parsePersonLabel(label);
}

/** Parse "Last, First Middle" or "First Middle Last" from person_label. */
export function parsePersonLabel(label: string): ParsedName {
	const t = label.trim();
	if (!t) return { first: '', middle: '', last: '', suffix: '', label: t };
	if (t.includes(',')) {
		const [lastPart, restPart] = t.split(',', 2);
		const rest = (restPart ?? '').trim();
		const restBits = rest.split(/\s+/).filter(Boolean);
		const first = restBits[0] ?? '';
		const middle = restBits.slice(1).join(' ');
		const { last, suffix } = splitSuffixFromLast((lastPart ?? '').trim());
		return {
			first,
			middle,
			last,
			suffix,
			label: t
		};
	}
	const parts = t.split(/\s+/).filter(Boolean);
	if (parts.length === 1) {
		return { first: '', middle: '', last: parts[0]!, suffix: '', label: t };
	}
	const { last, suffix } = splitSuffixFromLast(parts[parts.length - 1]!);
	const first = parts[0]!;
	const middle = parts.slice(1, -1).join(' ');
	return { first, middle, last, suffix, label: t };
}

export function noteNameOrder(p: ParsedName): string {
	const bits = [p.first, p.middle, p.last, p.suffix].filter((s) => s.length > 0);
	return bits.join(' ');
}

export function bibNameOrder(p: ParsedName): string {
	const firstBits = [p.first, p.middle].filter((s) => s.length > 0).join(' ');
	if (!p.last) return p.label;
	if (!firstBits) return p.last + (p.suffix ? ` ${p.suffix}` : '');
	return `${p.last}${p.suffix ? ` ${p.suffix}` : ''}, ${firstBits}`;
}

export function authorsByRole(
	authors: BookAuthorAssignment[],
	role: BookAuthorAssignment['role']
): BookAuthorAssignment[] {
	return authors.filter((a) => a.role === role).sort((a, b) => a.sort_order - b.sort_order);
}

/**
 * Turabian §16.2.2.1 / §17.1.1 note list: one to three names in full
 * ("A", "A and B", "A, B, and C"); four or more → first name + "et al.".
 */
export function joinNamesNote(parsed: ParsedName[], etAlThreshold = 4): string {
	if (parsed.length === 0) return '';
	if (parsed.length >= etAlThreshold) return `${noteNameOrder(parsed[0]!)} et al.`;
	const names = parsed.map(noteNameOrder);
	if (names.length === 1) return names[0]!;
	if (names.length === 2) return `${names[0]} and ${names[1]}`;
	return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
}

/** Turabian §17.1.1 bibliography: list up to ten; more than ten → first seven + "et al." */
const BIB_MAX_LISTED = 10;
const BIB_ET_AL_KEEP = 7;

/**
 * Bibliography name list. `invertFirst` for the entry lead
 * ("Last, First, and First Last"); credits ("Translated by A and B") stay in
 * natural order with no serial comma for two names.
 */
export function joinNamesBibliography(parsed: ParsedName[], invertFirst: boolean): string {
	if (parsed.length === 0) return '';
	const order = (p: ParsedName, i: number) =>
		i === 0 && invertFirst ? bibNameOrder(p) : noteNameOrder(p);
	if (parsed.length > BIB_MAX_LISTED) {
		const kept = parsed.slice(0, BIB_ET_AL_KEEP).map(order);
		return `${kept.join(', ')}, et al.`;
	}
	const names = parsed.map(order);
	if (names.length === 1) return names[0]!;
	if (names.length === 2) {
		// Inverted first name already ends in a comma-separated given name.
		return invertFirst ? `${names[0]}, and ${names[1]}` : `${names[0]} and ${names[1]}`;
	}
	return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
}

function parsedByRole(
	authors: BookAuthorAssignment[],
	role: BookAuthorAssignment['role']
): ParsedName[] {
	return authorsByRole(authors, role).map((a) => parseAuthorAssignment(a));
}

/** "ed." / "eds." — "et al." still counts as several. */
function edLabel(count: number): string {
	return count === 1 ? 'ed.' : 'eds.';
}

/** Avoid "et al.." when a sentence period follows. */
function withPeriod(s: string): string {
	return s.endsWith('.') ? s : `${s}.`;
}

export function formatAuthorsNote(
	authors: BookAuthorAssignment[],
	opts?: { etAlThreshold?: number }
): string {
	return joinNamesNote(parsedByRole(authors, 'author'), opts?.etAlThreshold ?? 4);
}

export function formatAuthorsBibliography(authors: BookAuthorAssignment[]): string {
	return joinNamesBibliography(parsedByRole(authors, 'author'), true);
}

export function formatEditorsNote(authors: BookAuthorAssignment[]): string {
	const parsed = parsedByRole(authors, 'editor');
	if (parsed.length === 0) return '';
	return `${joinNamesNote(parsed)}, ${edLabel(parsed.length)}`;
}

export function formatEditorsBibliography(authors: BookAuthorAssignment[]): string {
	const parsed = parsedByRole(authors, 'editor');
	if (parsed.length === 0) return '';
	return `${joinNamesBibliography(parsed, true)}, ${edLabel(parsed.length)}`;
}

/** Inline editor credit after title (author-present books). Note: "ed. Walter Hooper". */
export function formatEditorsCreditNote(authors: BookAuthorAssignment[]): string {
	const parsed = parsedByRole(authors, 'editor');
	if (parsed.length === 0) return '';
	return `${edLabel(parsed.length)} ${joinNamesNote(parsed)}`;
}

/** Essay/chapter bibliography: lowercase "edited by Name" (not "Edited by …."). */
export function formatEditorsInlineBibliography(authors: BookAuthorAssignment[]): string {
	const parsed = parsedByRole(authors, 'editor');
	if (parsed.length === 0) return '';
	return `edited by ${joinNamesBibliography(parsed, false)}`;
}

/** Inline editor credit in bibliography (author-present books). */
export function formatEditorsCreditBibliography(authors: BookAuthorAssignment[]): string {
	const parsed = parsedByRole(authors, 'editor');
	if (parsed.length === 0) return '';
	return withPeriod(`Edited by ${joinNamesBibliography(parsed, false)}`);
}

export function formatTranslatorsNote(authors: BookAuthorAssignment[]): string {
	const parsed = parsedByRole(authors, 'translator');
	if (parsed.length === 0) return '';
	return `trans. ${joinNamesNote(parsed)}`;
}

export function formatTranslatorsBibliography(authors: BookAuthorAssignment[]): string {
	const parsed = parsedByRole(authors, 'translator');
	if (parsed.length === 0) return '';
	return withPeriod(`Translated by ${joinNamesBibliography(parsed, false)}`);
}

/** First author last name for bibliography sort. */
export function bibliographySortLastName(authors: BookAuthorAssignment[]): string {
	const authorRows = authorsByRole(authors, 'author');
	const editorRows = authorsByRole(authors, 'editor');
	const primary = authorRows.length > 0 ? authorRows : editorRows;
	if (primary.length === 0) return '';
	return parseAuthorAssignment(primary[0]!).last.toLowerCase();
}
