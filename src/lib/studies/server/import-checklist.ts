/**
 * One-set / one-paper / passage-section import checklist for the dialog JSON
 * endpoint. Kept off the paper page load so opening a set does not reload the study.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { loadCitationGuidanceByRef } from '#lib/library/server/citation-guidance.ts';
import {
	buildImportChecklist,
	importGroupName,
	splitAvoidedImportRows,
	withCitationGuidance,
	type ImportCandidate,
	type ImportChecklistRow
} from '#lib/studies/import-suggest.ts';
import type { PaperSourceView } from '#lib/studies/paper-sources.ts';
import {
	PASSAGE_SECTION_GROUP_NAME,
	passageSectionImportCandidates
} from '#lib/studies/passage-section-suggest.ts';
import { studyPassageRanges } from '#lib/studies/passage-ranges.ts';
import {
	loadOverlappingPassageSections,
	loadPrimaryStudyPassages
} from '#lib/studies/server/passage-section-suggest.ts';
import {
	authorLabelsForRefs,
	loadResourceSetDetail
} from '#lib/studies/server/resource-set-loaders.ts';
import { loadPaperDetail, loadStudySourceViews } from '#lib/studies/server/paper-loaders.ts';
import { citeableSetMembers, refKey } from '#lib/studies/resource-sets.ts';
import type { StudyParent } from '#lib/studies/study-parent.ts';

export type ImportChecklistPayload = {
	key: string;
	groupName: string;
	sourceLabel: string;
	copyNotes: boolean;
	rows: ImportChecklistRow[];
	/** Set exclude overrides — opt-in only; Select all ignores these. */
	notIncludedRows: ImportChecklistRow[];
	error: string | null;
};

function attachedIds(sources: {
	kind: string;
	citation?: { id: string };
	essayId?: string;
	articleId?: string;
}[]) {
	const attachedBookIds = sources
		.filter((source) => source.kind === 'book')
		.map((source) => source.citation!.id);
	const attachedEssayIds = sources
		.filter((source) => source.kind === 'essay')
		.map((source) => source.essayId!);
	const attachedArticleIds = sources
		.filter((source) => source.kind === 'article')
		.map((source) => source.articleId!);
	return { attachedBookIds, attachedEssayIds, attachedArticleIds };
}

function priorSourceCandidate(source: PaperSourceView): ImportCandidate {
	if (source.kind === 'essay') {
		return {
			bookId: null,
			essayId: source.essayId,
			articleId: null,
			title: source.essay.essay_title,
			notes: source.notes,
			authors: source.authorsLabel,
			seriesAbbreviation: source.volume.series_abbreviation,
			volumeCount:
				source.volume.total_volumes && source.volume.total_volumes > 1
					? source.volume.total_volumes
					: null
		};
	}
	if (source.kind === 'article') {
		return {
			bookId: null,
			essayId: null,
			articleId: source.articleId,
			title: source.article.title,
			notes: source.notes,
			authors: source.authorsLabel,
			hint: source.article.journal_title,
			seriesAbbreviation: null,
			volumeCount: null
		};
	}
	return {
		bookId: source.citation.id,
		essayId: null,
		articleId: null,
		title: source.citation.title ?? 'Untitled',
		notes: source.notes,
		authors: source.authorsLabel,
		seriesAbbreviation: source.citation.series_abbreviation,
		volumeCount:
			source.citation.total_volumes && source.citation.total_volumes > 1
				? source.citation.total_volumes
				: null
	};
}

export async function loadImportChecklistPayload(
	supabase: SupabaseClient,
	parent: StudyParent,
	target: { kind: 'set' | 'paper' | 'sections'; id: string },
	passageDisplay: string | null
): Promise<ImportChecklistPayload> {
	const sourcesRes = await loadStudySourceViews(supabase, parent);
	const { attachedBookIds, attachedEssayIds, attachedArticleIds } = attachedIds(sourcesRes.sources);

	if (target.kind === 'set') {
		const detail = await loadResourceSetDetail(supabase, target.id);
		if (!detail.set) {
			return {
				key: `set:${target.id}`,
				groupName: '',
				sourceLabel: '',
				copyNotes: false,
				rows: [],
				notIncludedRows: [],
				error: detail.error ?? 'Set not found.'
			};
		}
		const setCandidates: ImportCandidate[] = citeableSetMembers(detail.set.included).map((member) => ({
			bookId: member.bookId,
			essayId: member.essayId,
			title: member.title,
			notes: null,
			authors: member.authors,
			seriesAbbreviation: member.seriesAbbreviation,
			volumeCount: member.volumeCount
		}));
		// Dated (`avoid`) members move to the opt-in list ([387]).
		const guidance = await loadCitationGuidanceByRef(supabase, setCandidates);
		const split = splitAvoidedImportRows(
			buildImportChecklist(withCitationGuidance(setCandidates, guidance), attachedBookIds, attachedEssayIds)
		);
		const notIncludedRows = buildImportChecklist(
			detail.set.excluded.map((member) => ({
				bookId: member.bookId,
				essayId: member.essayId,
				title: member.title,
				notes: null,
				authors: member.authors,
				seriesAbbreviation: member.seriesAbbreviation,
				volumeCount: member.volumeCount,
				hint: 'Not included in this set'
			})),
			attachedBookIds,
			attachedEssayIds
		);
		return {
			key: `set:${detail.set.id}`,
			groupName: importGroupName('set', detail.set.name),
			sourceLabel: detail.set.name,
			copyNotes: false,
			rows: split.rows,
			notIncludedRows: [...notIncludedRows, ...split.avoided],
			error: null
		};
	}

	if (target.kind === 'paper') {
		if (parent.kind === 'paper' && target.id === parent.id) {
			return {
				key: `paper:${target.id}`,
				groupName: '',
				sourceLabel: '',
				copyNotes: true,
				rows: [],
				notIncludedRows: [],
				error: 'Pick a different paper.'
			};
		}
		const [priorPaper, priorSources] = await Promise.all([
			loadPaperDetail(supabase, target.id),
			loadStudySourceViews(supabase, { kind: 'paper', id: target.id })
		]);
		if (!priorPaper.paper) {
			return {
				key: `paper:${target.id}`,
				groupName: '',
				sourceLabel: '',
				copyNotes: true,
				rows: [],
				notIncludedRows: [],
				error: priorPaper.error ?? 'Paper not found.'
			};
		}
		const priorCandidates = priorSources.sources.map((source) => priorSourceCandidate(source));
		const guidance = await loadCitationGuidanceByRef(
			supabase,
			priorCandidates.filter((c) => !c.articleId)
		);
		const split = splitAvoidedImportRows(
			buildImportChecklist(
				withCitationGuidance(priorCandidates, guidance),
				attachedBookIds,
				attachedEssayIds,
				attachedArticleIds
			)
		);
		return {
			key: `paper:${priorPaper.paper.id}`,
			groupName: importGroupName('paper', priorPaper.paper.title),
			sourceLabel: priorPaper.paper.title,
			copyNotes: true,
			rows: split.rows,
			notIncludedRows: split.avoided,
			error: priorSources.error
		};
	}

	const passageRows = await loadPrimaryStudyPassages(supabase, parent);
	const ranges = studyPassageRanges(passageDisplay, passageRows);
	const sectionOverlap = await loadOverlappingPassageSections(supabase, ranges);
	const sectionCandidates = passageSectionImportCandidates(
		sectionOverlap.sections,
		sectionOverlap.coverages
	);
	const authorMap = await authorLabelsForRefs(
		supabase,
		sectionCandidates.map((c) => ({ bookId: c.bookId, essayId: c.essayId }))
	);
	// Section candidates already carry book guidance from the sections query.
	const split = splitAvoidedImportRows(
		buildImportChecklist(
			sectionCandidates.map((c) => ({
				...c,
				authors: authorMap.get(refKey(c))?.label ?? null
			})),
			attachedBookIds,
			attachedEssayIds
		)
	);
	return {
		key: 'sections',
		groupName: PASSAGE_SECTION_GROUP_NAME,
		sourceLabel: passageDisplay?.trim() || 'this passage',
		copyNotes: false,
		rows: split.rows,
		notIncludedRows: split.avoided,
		error: sectionOverlap.error
	};
}
