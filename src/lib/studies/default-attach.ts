import { citeableSetMembers, type ResolvedMember } from '#lib/studies/resource-sets.ts';

export type DefaultAttachSource = {
	bookId: string | null;
	essayId: string | null;
};

/**
 * Auto-attach uses the resolved include list. Sticky excludes and reference-only
 * members (concordances) never become candidate rows.
 */
export function sourcesForDefaultAttach(included: ResolvedMember[]): DefaultAttachSource[] {
	const out: DefaultAttachSource[] = [];
	const seen = new Set<string>();
	for (const member of citeableSetMembers(included)) {
		const bookId = member.bookId;
		const essayId = member.essayId;
		if (essayId && bookId) continue;
		if (!essayId && !bookId) continue;
		const key = essayId ? `e:${essayId}` : `b:${bookId}`;
		if (seen.has(key)) continue;
		seen.add(key);
		out.push({ bookId: essayId ? null : bookId, essayId });
	}
	return out;
}

/**
 * Drop sources whose effective citation guidance is `avoid` ([387]).
 * `guidanceByKey` is keyed `b:<bookId>` / `e:<essayId>` (see
 * `loadCitationGuidanceByRef`); an essay's entry already folds in its parent.
 */
export function dropAvoidedDefaultAttach(
	sources: readonly DefaultAttachSource[],
	guidanceByKey: ReadonlyMap<string, { guidance: string }>
): DefaultAttachSource[] {
	return sources.filter((source) => {
		const key = source.essayId ? `e:${source.essayId}` : `b:${source.bookId}`;
		return guidanceByKey.get(key)?.guidance !== 'avoid';
	});
}
