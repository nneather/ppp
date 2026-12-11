/**
 * Route parsed Bavinck index rows onto the four Baker volumes and dedupe
 * against live / soft-deleted rows. Pure — `import-bavinck-index.ts` does the DB work.
 */
import type { BavinckCitation } from './bavinck-index-parse.ts';
import { computeVerseAbs } from './turretin-import-plan.ts';

export const BAVINCK_SERIES_NAME = 'Reformed Dogmatics (Bavinck)';
export const BAVINCK_VOLUME_NUMBERS = ['1', '2', '3', '4'] as const;
export const BAVINCK_IMPORT_CONFIDENCE = 1;

export type BavinckVolumeBookRow = {
	id: string;
	volume_number: string | null;
	deleted_at: string | null;
};
export type BavinckVolume = { bookId: string; volumeNumber: string };

export type BavinckInsert = {
	book_id: string;
	essay_id: null;
	bible_book: string;
	chapter_start: number;
	verse_start: number | null;
	chapter_end: number | null;
	verse_end: number | null;
	page_start: string;
	page_end: string | null;
	needs_review: boolean;
	review_note: string | null;
	source_image_url: null;
	confidence_score: number;
	created_by: string;
};

export type BavinckExistingRef = {
	id: string;
	book_id: string;
	bible_book: string;
	chapter_start: number | null;
	verse_start: number | null;
	chapter_end: number | null;
	verse_end: number | null;
	page_start: string;
	page_end: string | null;
	deleted_at: string | null;
};

export type BavinckPlan = {
	inserts: BavinckInsert[];
	retireIds: string[];
	retireSamples: BavinckExistingRef[];
	skippedLive: number;
	skippedDeleted: number;
	duplicateInFile: number;
	failures: { reason: string; line: string }[];
	byVolume: Record<string, number>;
	needsReview: number;
};

export function resolveBavinckVolumes(
	books: readonly BavinckVolumeBookRow[]
): { ok: true; volumes: BavinckVolume[] } | { ok: false; message: string } {
	const live = books.filter((b) => b.deleted_at == null);
	const volumes: BavinckVolume[] = [];
	for (const label of BAVINCK_VOLUME_NUMBERS) {
		const hits = live.filter((b) => (b.volume_number ?? '').trim() === label);
		if (hits.length !== 1) {
			return {
				ok: false,
				message: `Expected one live Bavinck volume ${label}, found ${hits.length}.`
			};
		}
		volumes.push({ bookId: hits[0]!.id, volumeNumber: label });
	}
	return { ok: true, volumes };
}

export function bavinckNaturalKey(row: {
	book_id: string;
	bible_book: string;
	chapter_start: number | null;
	verse_start: number | null;
	chapter_end: number | null;
	verse_end: number | null;
	page_start: string;
	page_end: string | null;
}): string {
	const abs = computeVerseAbs(row);
	return [
		row.book_id,
		row.bible_book,
		abs.start,
		abs.end,
		row.page_start.trim(),
		(row.page_end ?? '').trim()
	].join('|');
}

/**
 * File is the source of truth. Live matches are kept, soft-deleted matches stay
 * deleted, live rows with no file twin are retired (the hand-seeded smoke row
 * if the file does not repeat it).
 */
export function planBavinckImport(input: {
	rows: readonly BavinckCitation[];
	volumes: readonly BavinckVolume[];
	existing: readonly BavinckExistingRef[];
	knownBibleBooks: ReadonlySet<string>;
	ownerId: string;
}): BavinckPlan {
	const failures: BavinckPlan['failures'] = [];
	const byVolume: Record<string, number> = { '1': 0, '2': 0, '3': 0, '4': 0 };
	let needsReview = 0;
	let duplicateInFile = 0;
	const routed: { key: string; payload: BavinckInsert }[] = [];
	const seenKeys = new Set<string>();

	for (const row of input.rows) {
		const label = `${row.bible_book} ${row.chapter_start}:${row.verse_start ?? ''} => ${row.volume}.${row.page_start}`;
		if (!input.knownBibleBooks.has(row.bible_book)) {
			failures.push({ reason: 'bible_book_not_in_vocab', line: label });
			continue;
		}
		const volume = input.volumes.find((v) => v.volumeNumber === row.volume);
		if (!volume) {
			failures.push({ reason: 'no_volume', line: label });
			continue;
		}
		const payload: BavinckInsert = {
			book_id: volume.bookId,
			essay_id: null,
			bible_book: row.bible_book,
			chapter_start: row.chapter_start,
			verse_start: row.verse_start,
			chapter_end: row.chapter_end,
			verse_end: row.verse_end,
			page_start: row.page_start,
			page_end: row.page_end,
			needs_review: row.needs_review,
			review_note: row.review_note,
			source_image_url: null,
			confidence_score: BAVINCK_IMPORT_CONFIDENCE,
			created_by: input.ownerId
		};
		const key = bavinckNaturalKey(payload);
		if (seenKeys.has(key)) {
			duplicateInFile += 1;
			continue;
		}
		seenKeys.add(key);
		routed.push({ key, payload });
		byVolume[row.volume] = (byVolume[row.volume] ?? 0) + 1;
		if (row.needs_review) needsReview += 1;
	}

	const empty = {
		inserts: [],
		retireIds: [],
		retireSamples: [],
		skippedLive: 0,
		skippedDeleted: 0,
		duplicateInFile,
		failures,
		byVolume,
		needsReview
	};
	if (failures.length > 0) return empty;

	const liveByKey = new Map<string, BavinckExistingRef[]>();
	const deletedKeys = new Set<string>();
	for (const ref of input.existing) {
		const key = bavinckNaturalKey(ref);
		if (ref.deleted_at) deletedKeys.add(key);
		else liveByKey.set(key, [...(liveByKey.get(key) ?? []), ref]);
	}

	const inserts: BavinckInsert[] = [];
	const matchedLive = new Set<string>();
	let skippedLive = 0;
	let skippedDeleted = 0;
	for (const { key, payload } of routed) {
		if (liveByKey.has(key)) {
			matchedLive.add(key);
			skippedLive += 1;
		} else if (deletedKeys.has(key)) skippedDeleted += 1;
		else inserts.push(payload);
	}
	const retire: BavinckExistingRef[] = [];
	for (const [key, refs] of liveByKey) {
		if (matchedLive.has(key)) retire.push(...refs.slice(1));
		else retire.push(...refs);
	}
	return {
		...empty,
		inserts,
		retireIds: retire.map((r) => r.id),
		retireSamples: retire,
		skippedLive,
		skippedDeleted
	};
}

export function formatBavinckPlan(plan: BavinckPlan, sourceRows: number): string[] {
	const lines = [
		`parsed rows: ${sourceRows}`,
		...['1', '2', '3', '4'].map((v) => `routed vol ${v}: ${plan.byVolume[v] ?? 0}`),
		`duplicate in file: ${plan.duplicateInFile}`,
		`needs review: ${plan.needsReview}`,
		`insert: ${plan.inserts.length}`,
		`already live: ${plan.skippedLive}`,
		`stay deleted: ${plan.skippedDeleted}`,
		`retire: ${plan.retireIds.length}`,
		`failures: ${plan.failures.length}`
	];
	for (const s of plan.retireSamples.slice(0, 12)) {
		lines.push(
			`  retire ${s.bible_book} ${s.chapter_start ?? ''}:${s.verse_start ?? ''} p.${s.page_start}`
		);
	}
	for (const f of plan.failures.slice(0, 10)) lines.push(`  ${f.reason}: ${f.line}`);
	return lines;
}
