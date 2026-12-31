/**
 * In-place updates for study sources ([414]).
 *
 * Taps on a source card (gut feel, usage, research group, notes, Cite) save
 * with a form action and then patch the card locally instead of re-running
 * the whole paper or sermon load. Two rules keep the page still:
 *
 * 1. **Content follows your taps.** `applySourcePatches` overlays local
 *    patches on the loaded sources, so chips, badges, counts, and the
 *    bibliography show the new value at once. A patch is dropped once the
 *    loaded data agrees with it (`pruneSourcePatches`).
 * 2. **Layout follows the last load or your sort choice.** `reconcileSourceLayout`
 *    remembers the order, the research group each card sits under, and which
 *    cards Hide Skip hides. A tap never moves a card. The list re-sorts when
 *    the page loads, when the sort or Hide Skip changes, or when the active
 *    sort is tapped again. Sources added or removed in between are inserted
 *    or dropped without moving the others.
 */
import type { PaperSourceView } from './paper-sources';
import { filterStudySources, sortStudySources, type StudySourceSortMode } from './source-sort';
import type { StudyUsage } from './source-usage';

export type StudySourcePatch = Partial<
	Pick<PaperSourceView, 'usage' | 'triageRating' | 'groupId' | 'notes'>
>;

export type StudySourcePatches = Record<string, StudySourcePatch>;

const PATCH_FIELDS = ['usage', 'triageRating', 'groupId', 'notes'] as const;

/** Loaded sources with local patches applied. Unpatched sources keep their identity. */
export function applySourcePatches<T extends PaperSourceView>(
	sources: readonly T[],
	patches: StudySourcePatches
): T[] {
	return sources.map((source) => {
		const patch = patches[source.sourceId];
		if (!patch) return source;
		return { ...source, ...patch } as T;
	});
}

/** Merge one patch in; returns a new map. */
export function withSourcePatch(
	patches: StudySourcePatches,
	sourceId: string,
	patch: StudySourcePatch
): StudySourcePatches {
	return { ...patches, [sourceId]: { ...patches[sourceId], ...patch } };
}

/** Undo the named fields of one source's patch (a save failed). */
export function withoutSourcePatchFields(
	patches: StudySourcePatches,
	sourceId: string,
	fields: readonly (keyof StudySourcePatch)[]
): StudySourcePatches {
	const current = patches[sourceId];
	if (!current) return patches;
	const next: StudySourcePatch = { ...current };
	for (const field of fields) delete next[field];
	const out = { ...patches };
	if (Object.keys(next).length === 0) delete out[sourceId];
	else out[sourceId] = next;
	return out;
}

/**
 * Drop patch fields the loaded data already shows, and patches for sources
 * that are gone. Returns the same object when nothing changed.
 */
export function pruneSourcePatches(
	sources: readonly PaperSourceView[],
	patches: StudySourcePatches
): StudySourcePatches {
	const byId = new Map(sources.map((source) => [source.sourceId, source]));
	let changed = false;
	const out: StudySourcePatches = {};
	for (const [sourceId, patch] of Object.entries(patches)) {
		const source = byId.get(sourceId);
		if (!source) {
			changed = true;
			continue;
		}
		const kept: StudySourcePatch = {};
		for (const field of PATCH_FIELDS) {
			if (!(field in patch)) continue;
			const loaded = field === 'triageRating' ? (source.triageRating ?? null) : source[field];
			if (loaded === patch[field]) {
				changed = true;
				continue;
			}
			(kept as Record<string, unknown>)[field] = patch[field];
		}
		if (Object.keys(kept).length > 0) out[sourceId] = kept;
	}
	return changed ? out : patches;
}

/** A reading note or quote moves a candidate to consulted (server `promoteCandidate`). */
export function usageAfterNote(usage: StudyUsage): StudyUsage {
	return usage === 'candidate' ? 'consulted' : usage;
}

/** Cite and the Footnote / Short buttons mark the source cited; never demote. */
export function usageAfterCite(_usage: StudyUsage): StudyUsage {
	return 'cited';
}

export type StudySourceLayout = {
	/** Every source id in display order. */
	order: string[];
	/** Research group each card is shown under (null = Ungrouped). */
	groupOf: Record<string, string | null>;
	/** Ids hidden by Hide Skip at layout time. */
	hidden: string[];
};

/** Fresh layout from the current data and view choices. */
export function freshSourceLayout(
	sources: readonly PaperSourceView[],
	mode: StudySourceSortMode,
	hideSkip: boolean
): StudySourceLayout {
	const sorted = sortStudySources(sources, mode);
	const shown = new Set(filterStudySources(sorted, { hideSkip }).map((source) => source.sourceId));
	const groupOf: Record<string, string | null> = {};
	for (const source of sorted) groupOf[source.sourceId] = source.groupId;
	return {
		order: sorted.map((source) => source.sourceId),
		groupOf,
		hidden: sorted.filter((source) => !shown.has(source.sourceId)).map((source) => source.sourceId)
	};
}

/**
 * Keep `previous` where it still applies. Ids that disappeared are dropped;
 * new ids go after the nearest id that precedes them in the fresh order (or
 * first), and take their fresh group and hidden state. Existing cards keep
 * their place, group, and visibility.
 */
export function reconcileSourceLayout(
	previous: StudySourceLayout | null,
	sources: readonly PaperSourceView[],
	mode: StudySourceSortMode,
	hideSkip: boolean
): StudySourceLayout {
	const fresh = freshSourceLayout(sources, mode, hideSkip);
	if (!previous) return fresh;
	const present = new Set(fresh.order);
	const order = previous.order.filter((id) => present.has(id));
	const known = new Set(order);
	const freshHidden = new Set(fresh.hidden);
	const hidden = new Set(previous.hidden.filter((id) => present.has(id)));
	const groupOf: Record<string, string | null> = {};
	for (const id of order) groupOf[id] = previous.groupOf[id] ?? null;

	fresh.order.forEach((id, index) => {
		if (known.has(id)) return;
		let insertAt = 0;
		for (let i = index - 1; i >= 0; i -= 1) {
			const before = order.indexOf(fresh.order[i]!);
			if (before >= 0) {
				insertAt = before + 1;
				break;
			}
		}
		order.splice(insertAt, 0, id);
		known.add(id);
		groupOf[id] = fresh.groupOf[id] ?? null;
		if (freshHidden.has(id)) hidden.add(id);
	});

	return { order, groupOf, hidden: [...hidden] };
}

/**
 * Sources to render, in layout order, each paired with the group it is shown
 * under. The source object itself is the live (patched) one, so the card shows
 * its current group in the select even while it stays in its old place.
 */
export function layoutSources<T extends PaperSourceView>(
	layout: StudySourceLayout,
	sources: readonly T[]
): { source: T; groupId: string | null }[] {
	const byId = new Map(sources.map((source) => [source.sourceId, source]));
	const hidden = new Set(layout.hidden);
	const out: { source: T; groupId: string | null }[] = [];
	for (const id of layout.order) {
		if (hidden.has(id)) continue;
		const source = byId.get(id);
		if (!source) continue;
		out.push({ source, groupId: layout.groupOf[id] ?? null });
	}
	return out;
}
