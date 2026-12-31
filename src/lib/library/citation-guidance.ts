/**
 * Citation guidance on a book or article (`books.citation_guidance`,
 * `essays.citation_guidance`). Says whether a source is still worth citing in a
 * new paper. Separate from the 1–5 star `books.rating`.
 *
 *   recommended    prefer it
 *   historic_only  cite only as a historic voice
 *   avoid          dated or unreliable; paper suggestions leave it out
 *
 * An article with no guidance of its own follows its parent book.
 * Client-safe: no database access here.
 */

export const CITATION_GUIDANCES = ['recommended', 'historic_only', 'avoid'] as const;
export type CitationGuidance = (typeof CITATION_GUIDANCES)[number];

export const CITATION_GUIDANCE_LABELS: Record<CitationGuidance, string> = {
	recommended: 'Recommended',
	historic_only: 'Historic use only',
	avoid: 'Dated: avoid for new papers'
};

/**
 * Choices in the owner editor sheet ([390]). `''` = None, which clears both
 * the label and the note.
 */
export const CITATION_GUIDANCE_EDITOR_OPTIONS: readonly {
	value: CitationGuidance | '';
	label: string;
}[] = [
	{ value: 'recommended', label: 'Recommended' },
	{ value: 'historic_only', label: 'Historic use only' },
	{ value: 'avoid', label: 'Dated: avoid' },
	{ value: '', label: 'None' }
];

/**
 * App-side cap on `citation_guidance_note` ([390]). The column is plain `text`
 * with no length CHECK; the longest note set by migration (ISBE, [387]) is
 * about 400 characters, so this leaves plenty of room for every existing note.
 */
export const CITATION_GUIDANCE_NOTE_MAX = 2000;

/** Tailwind classes for the small pill. Matches the "Needs review" pill shape. */
export const CITATION_GUIDANCE_BADGE_CLASSES: Record<CitationGuidance, string> = {
	recommended: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200',
	historic_only: 'border-sky-500/40 bg-sky-500/10 text-sky-800 dark:text-sky-200',
	avoid: 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200'
};

/** Database text → closed value. Anything unknown reads as no guidance. */
export function parseCitationGuidance(raw: unknown): CitationGuidance | null {
	if (typeof raw !== 'string') return null;
	const value = raw.trim();
	return (CITATION_GUIDANCES as readonly string[]).includes(value)
		? (value as CitationGuidance)
		: null;
}

export function citationGuidanceLabel(raw: unknown): string | null {
	const guidance = parseCitationGuidance(raw);
	return guidance ? CITATION_GUIDANCE_LABELS[guidance] : null;
}

/** Trimmed note, or null when blank. */
export function citationGuidanceNote(raw: unknown): string | null {
	if (typeof raw !== 'string') return null;
	const note = raw.trim();
	return note.length > 0 ? note : null;
}

/** The article's own guidance wins; otherwise the parent book's. */
export function effectiveCitationGuidance(own: unknown, parent?: unknown): CitationGuidance | null {
	return parseCitationGuidance(own) ?? parseCitationGuidance(parent);
}

/** True when paper suggestions should leave this source out. */
export function isCitationAvoided(own: unknown, parent?: unknown): boolean {
	return effectiveCitationGuidance(own, parent) === 'avoid';
}

/**
 * Guidance for a collapsed set of volumes (commentary shelf). The set is
 * `avoid` only when every member is; one usable volume keeps it suggested.
 * Any historic-only or avoided member marks the set historic-only so the
 * badge still warns. Otherwise `recommended` if any member is.
 */
export function collapsedCitationGuidance(
	members: readonly (CitationGuidance | null | undefined)[]
): CitationGuidance | null {
	if (members.length === 0) return null;
	if (members.every((g) => g === 'avoid')) return 'avoid';
	if (members.some((g) => g === 'historic_only' || g === 'avoid')) return 'historic_only';
	if (members.some((g) => g === 'recommended')) return 'recommended';
	return null;
}
