/**
 * Live view of a paper's or sermon's sources and notes ([414]).
 *
 * The page creates one with getters for the loaded `data.sources` /
 * `data.notes` and hands it to `<StudyNotesPanel>` and `<StudySourcesPanel>`.
 * Card actions patch it in place instead of invalidating the page load:
 *
 * - `patchSource` — gut feel, usage, research group, notes text, cited.
 * - `refreshNotes` — refetch just the notes after a note or excerpt save.
 * - `refreshPage` — real structural changes (add / import a source, research
 *   groups, paper edit): invalidate the load, keeping the reader's place.
 *
 * A new page load wins: patches the loaded data already shows are dropped,
 * and a notes refetch is discarded once newer loaded notes arrive.
 */
import { invalidate } from '$app/navigation';
import { untrack } from 'svelte';
import type { PaperSourceView } from './paper-sources';
import {
	applySourcePatches,
	pruneSourcePatches,
	usageAfterCite,
	usageAfterNote,
	withSourcePatch,
	withoutSourcePatchFields,
	type StudySourcePatch,
	type StudySourcePatches
} from './source-live';
import type { StudyNoteView } from './study-note';
import { keepScrollAnchored } from '#lib/ui/scroll-anchor.ts';

export type StudyLive = {
	readonly sources: PaperSourceView[];
	readonly notes: StudyNoteView[];
	patchSource: (sourceId: string, patch: StudySourcePatch) => void;
	/** Drop fields from a source's patch (a save failed). */
	revertSource: (sourceId: string, fields: readonly (keyof StudySourcePatch)[]) => void;
	/** Mirror the server's usage rules after a note/quote ('note') or Cite ('cite'). */
	markSourceUsed: (sourceId: string, reason: 'note' | 'cite') => void;
	refreshNotes: () => Promise<void>;
	refreshPage: (anchor?: Element | null) => Promise<void>;
};

export function createStudyLive(opts: {
	sources: () => PaperSourceView[];
	notes: () => StudyNoteView[];
	parentKind: () => 'paper' | 'sermon';
	parentId: () => string;
	invalidateKey: () => string;
}): StudyLive {
	let patches = $state<StudySourcePatches>({});
	let fetchedNotes = $state<{ base: StudyNoteView[]; notes: StudyNoteView[] } | null>(null);
	let notesSeq = 0;

	$effect(() => {
		const loaded = opts.sources();
		untrack(() => {
			const next = pruneSourcePatches(loaded, patches);
			if (next !== patches) patches = next;
		});
	});

	const sources = $derived(applySourcePatches(opts.sources(), patches));
	const notes = $derived.by(() => {
		const loaded = opts.notes();
		return fetchedNotes && fetchedNotes.base === loaded ? fetchedNotes.notes : loaded;
	});

	async function refreshNotes() {
		const seq = ++notesSeq;
		const base = opts.notes();
		const params = new URLSearchParams({
			parent_kind: opts.parentKind(),
			parent_id: opts.parentId()
		});
		try {
			const res = await fetch(`/studies/study-notes.json?${params}`, { cache: 'no-store' });
			if (!res.ok) throw new Error(String(res.status));
			const body = (await res.json()) as { notes?: StudyNoteView[] };
			const notes = body.notes;
			if (seq !== notesSeq || !Array.isArray(notes)) return;
			// Note lists above the reader can grow or shrink; keep the place in <main>.
			await keepScrollAnchored(async () => {
				fetchedNotes = { base, notes };
			});
		} catch {
			// Signed out or offline: fall back to a full refresh, still in place.
			if (seq === notesSeq) await refreshPage();
		}
	}

	async function refreshPage(anchor?: Element | null) {
		await keepScrollAnchored(() => invalidate(opts.invalidateKey()), anchor);
	}

	return {
		get sources() {
			return sources;
		},
		get notes() {
			return notes;
		},
		patchSource(sourceId, patch) {
			patches = withSourcePatch(patches, sourceId, patch);
		},
		revertSource(sourceId, fields) {
			patches = withoutSourcePatchFields(patches, sourceId, fields);
		},
		markSourceUsed(sourceId, reason) {
			const current = sources.find((source) => source.sourceId === sourceId);
			if (!current) return;
			const usage =
				reason === 'cite' ? usageAfterCite(current.usage) : usageAfterNote(current.usage);
			if (usage !== current.usage) patches = withSourcePatch(patches, sourceId, { usage });
		},
		refreshNotes,
		refreshPage
	};
}
