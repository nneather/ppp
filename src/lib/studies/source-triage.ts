/**
 * Gut-feel triage rating on a study source ([411]). A quick owner judgement
 * while skimming: Key, Maybe, Skip, or unrated (null). Independent of
 * `usage` ([243]), which tracks candidate → consulted → cited and drives the
 * compiled bibliography. Triage never changes the bibliography.
 */
export const STUDY_TRIAGE_RATINGS = ['key', 'maybe', 'skip'] as const;
export type StudyTriageRating = (typeof STUDY_TRIAGE_RATINGS)[number];

export const STUDY_TRIAGE_LABELS: Record<StudyTriageRating, string> = {
	key: 'Key',
	maybe: 'Maybe',
	skip: 'Skip'
};

/** Stored value → rating. Anything unknown (or null) reads as unrated. */
export function parseStudyTriageRating(raw: string | null | undefined): StudyTriageRating | null {
	if (raw === 'key' || raw === 'maybe' || raw === 'skip') return raw;
	return null;
}

/**
 * Form value → rating for the save action. Blank clears to unrated.
 * Returns `{ ok: false }` for anything else so the action can reject it.
 */
export function readStudyTriageInput(
	raw: FormDataEntryValue | null | undefined
): { ok: true; rating: StudyTriageRating | null } | { ok: false } {
	if (raw === null || raw === undefined) return { ok: true, rating: null };
	if (typeof raw !== 'string') return { ok: false };
	const trimmed = raw.trim().toLowerCase();
	if (trimmed === '') return { ok: true, rating: null };
	const rating = parseStudyTriageRating(trimmed);
	return rating ? { ok: true, rating } : { ok: false };
}

/** One tap sets a rating; tapping the active chip again clears it. */
export function toggleStudyTriage(
	current: StudyTriageRating | null | undefined,
	tapped: StudyTriageRating
): StudyTriageRating | null {
	return current === tapped ? null : tapped;
}

/** Gut-feel sort rank: Key → Maybe → unrated → Skip. */
export function studyTriageRank(rating: StudyTriageRating | null | undefined): number {
	switch (rating) {
		case 'key':
			return 0;
		case 'maybe':
			return 1;
		case 'skip':
			return 3;
		default:
			return 2;
	}
}
