import { describe, expect, it } from 'vitest';
import type { BookAuthorAssignment } from '#lib/types/library.ts';
import type { BookCitationInput } from '#lib/library/turabian/index.ts';
import type { PaperSourceView } from '../paper-sources';
import type { StudyTriageRating } from '../source-triage';
import {
	applySourcePatches,
	freshSourceLayout,
	layoutSources,
	pruneSourcePatches,
	reconcileSourceLayout,
	usageAfterCite,
	usageAfterNote,
	withSourcePatch,
	withoutSourcePatchFields
} from '../source-live';

function person(last: string): BookAuthorAssignment {
	return {
		person_id: `p-${last}`,
		person_label: `Test ${last}`,
		first_name: 'Test',
		middle_name: null,
		last_name: last,
		suffix: null,
		role: 'author',
		sort_order: 0
	};
}

function citation(id: string, title: string, last: string): BookCitationInput {
	return {
		id,
		title,
		subtitle: null,
		publisher: 'Test Press',
		publisher_location: 'Chicago',
		year: 2001,
		edition: null,
		total_volumes: null,
		original_year: null,
		reprint_publisher: null,
		reprint_location: null,
		reprint_year: null,
		series_name: null,
		series_abbreviation: null,
		volume_number: null,
		genre: null,
		work_type: 'monograph',
		language: 'english',
		authors: [person(last)]
	};
}

function book(
	last: string,
	extra: { triage?: StudyTriageRating | null; groupId?: string | null } = {}
): PaperSourceView {
	return {
		kind: 'book',
		sourceId: last,
		groupId: extra.groupId ?? null,
		usage: 'candidate',
		triageRating: extra.triage ?? null,
		notes: null,
		citation: citation(`b-${last}`, `${last} title`, last),
		owned: true,
		authorsLabel: null
	};
}

const ids = (rows: { source: PaperSourceView }[]) => rows.map((row) => row.source.sourceId);

describe('source patches', () => {
	it('overlays patches and keeps unpatched identity', () => {
		const a = book('Adams');
		const b = book('Baker');
		const out = applySourcePatches([a, b], { Baker: { triageRating: 'key', usage: 'cited' } });
		expect(out[0]).toBe(a);
		expect(out[1]).toMatchObject({ sourceId: 'Baker', triageRating: 'key', usage: 'cited' });
		expect(b.triageRating).toBeNull();
	});

	it('merges and removes fields', () => {
		let patches = withSourcePatch({}, 'Adams', { triageRating: 'key' });
		patches = withSourcePatch(patches, 'Adams', { usage: 'cited' });
		expect(patches.Adams).toEqual({ triageRating: 'key', usage: 'cited' });
		patches = withoutSourcePatchFields(patches, 'Adams', ['triageRating']);
		expect(patches.Adams).toEqual({ usage: 'cited' });
		patches = withoutSourcePatchFields(patches, 'Adams', ['usage']);
		expect(patches).toEqual({});
	});

	it('prunes fields the loaded data already shows, and gone sources', () => {
		const patches = {
			Adams: { triageRating: 'key' as const, usage: 'cited' as const },
			Gone: { notes: 'x' }
		};
		const loaded = [book('Adams', { triage: 'key' })];
		expect(pruneSourcePatches(loaded, patches)).toEqual({ Adams: { usage: 'cited' } });
	});

	it('treats a missing triage rating as unrated when pruning', () => {
		const loaded = [{ ...book('Adams'), triageRating: undefined }];
		expect(pruneSourcePatches(loaded, { Adams: { triageRating: null } })).toEqual({});
	});

	it('returns the same object when nothing changed', () => {
		const patches = { Adams: { triageRating: 'key' as const } };
		expect(pruneSourcePatches([book('Adams')], patches)).toBe(patches);
	});

	it('follows the server usage rules', () => {
		expect(usageAfterNote('candidate')).toBe('consulted');
		expect(usageAfterNote('cited')).toBe('cited');
		expect(usageAfterCite('candidate')).toBe('cited');
		expect(usageAfterCite('consulted')).toBe('cited');
	});
});

describe('source layout', () => {
	it('starts from the sort', () => {
		const layout = freshSourceLayout(
			[book('Cole'), book('Adams', { triage: 'skip' }), book('Baker', { triage: 'key' })],
			'triage',
			true
		);
		expect(layout.order).toEqual(['Baker', 'Cole', 'Adams']);
		expect(layout.hidden).toEqual(['Adams']);
	});

	it('does not move a card when its rating changes', () => {
		const loaded = [book('Adams'), book('Baker'), book('Cole')];
		const first = reconcileSourceLayout(null, loaded, 'triage', false);
		const patched = applySourcePatches(loaded, { Cole: { triageRating: 'key' } });
		const next = reconcileSourceLayout(first, patched, 'triage', false);
		expect(next.order).toEqual(['Adams', 'Baker', 'Cole']);
		// A fresh layout (page load, sort change) puts it first.
		expect(freshSourceLayout(patched, 'triage', false).order).toEqual(['Cole', 'Adams', 'Baker']);
	});

	it('keeps a Skip card visible under Hide Skip until the next layout', () => {
		const loaded = [book('Adams'), book('Baker')];
		const first = reconcileSourceLayout(null, loaded, 'author', true);
		const patched = applySourcePatches(loaded, { Baker: { triageRating: 'skip' } });
		const next = reconcileSourceLayout(first, patched, 'author', true);
		expect(ids(layoutSources(next, patched))).toEqual(['Adams', 'Baker']);
	});

	it('keeps a card under its old group after a group change and shows the live source', () => {
		const loaded = [book('Adams'), book('Baker')];
		const first = reconcileSourceLayout(null, loaded, 'author', false);
		const patched = applySourcePatches(loaded, { Baker: { groupId: 'g1' } });
		const next = reconcileSourceLayout(first, patched, 'author', false);
		const rows = layoutSources(next, patched);
		expect(rows[1]).toMatchObject({ groupId: null });
		expect(rows[1]!.source.groupId).toBe('g1');
	});

	it('inserts new sources in sort position and drops removed ones without reordering', () => {
		const loaded = [book('Adams'), book('Cole'), book('Evans')];
		const first = reconcileSourceLayout(null, loaded, 'triage', false);
		// Evans became Key locally (no move), then a new source arrives and Cole is removed.
		const patched = applySourcePatches([...loaded, book('Dunn')], { Evans: { triageRating: 'key' } }).filter(
			(source) => source.sourceId !== 'Cole'
		);
		const next = reconcileSourceLayout(first, patched, 'triage', false);
		// Fresh order would be Evans, Adams, Dunn; Dunn goes after Adams, Evans stays last.
		expect(next.order).toEqual(['Adams', 'Dunn', 'Evans']);
	});

	it('puts a new source first when nothing precedes it', () => {
		const first = reconcileSourceLayout(null, [book('Cole')], 'author', false);
		const next = reconcileSourceLayout(first, [book('Cole'), book('Adams')], 'author', false);
		expect(next.order).toEqual(['Adams', 'Cole']);
	});
});
