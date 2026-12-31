/**
 * Study source notes (`study_sources.notes`) — the per-source reading-notes box
 * (decision 410). Client-safe. The stored text is kept exactly as typed: no
 * trimming, no line-ending rewrite. Only an empty or all-whitespace box clears it.
 */

/** Longest stored note. Far past a long reading session; stops a runaway paste. */
export const SOURCE_NOTES_MAX = 50000;

/** Form value → column value. Blank or whitespace-only → null; anything else verbatim. */
export function sourceNotesValue(raw: FormDataEntryValue | string | null | undefined): string | null {
	if (raw === null || raw === undefined || typeof raw !== 'string') return null;
	return raw.trim().length > 0 ? raw : null;
}

/**
 * What the textarea shows for a stored note. Browsers normalize textarea values
 * to `\n`, so the baseline is normalized the same way; otherwise a stored `\r\n`
 * would look like an edit the moment the editor opens.
 */
export function sourceNotesEditorText(stored: string | null | undefined): string {
	return (stored ?? '').replace(/\r\n?/g, '\n');
}

/** True only when saving would change the stored value. */
export function sourceNotesChanged(baseline: string, draft: string): boolean {
	if (draft === baseline) return false;
	return sourceNotesValue(draft) !== sourceNotesValue(baseline);
}

export type NotesSaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';

export const NOTES_SAVE_LABELS: Record<NotesSaveState, string> = {
	idle: '',
	dirty: 'Unsaved',
	saving: 'Saving…',
	saved: 'Saved',
	error: 'Not saved'
};

/** Debounce between the last keystroke and the autosave. */
export const NOTES_AUTOSAVE_MS = 800;
