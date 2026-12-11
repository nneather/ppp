/**
 * Import the Baker *Reformed Dogmatics* combined scripture index (OT + NT
 * Logos exports) into scripture_references on the four Bavinck volumes.
 *
 *   npm run bavinck:import -- --docx "OT.docx" --docx "NT.docx"           # dry run
 *   npm run bavinck:import -- --docx "OT.docx" --docx "NT.docx" --apply   # write
 *
 * Env (.env / .env.local): PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
 * POS_OWNER_ID. Refuses to write when a line does not parse. Re-runs skip live
 * twins and leave soft-deleted twins deleted; live rows with no twin in the
 * file (the hand-seeded smoke row) are retired.
 */
import { execFileSync } from 'node:child_process';
import { getPppMcpClient } from '../ppp-mcp/client.ts';
import { paragraphsFromDocumentXml } from './calvin-index-parse.ts';
import { parseBavinckParagraphs } from './bavinck-index-parse.ts';
import {
	BAVINCK_SERIES_NAME,
	formatBavinckPlan,
	planBavinckImport,
	resolveBavinckVolumes,
	type BavinckExistingRef,
	type BavinckVolumeBookRow
} from './bavinck-index-plan.ts';

const APPLY = process.argv.includes('--apply');
const PAGE = 1000;
const INSERT_CHUNK = 500;

function docxPaths(): string[] {
	const paths: string[] = [];
	process.argv.forEach((arg, i) => {
		if (arg === '--docx' && process.argv[i + 1]) paths.push(process.argv[i + 1]!.trim());
	});
	if (paths.length === 0) throw new Error('Pass --docx "/path/OT.docx" --docx "/path/NT.docx".');
	return paths;
}

function readDocumentXml(path: string): string {
	return execFileSync('unzip', ['-p', path, 'word/document.xml'], {
		encoding: 'utf8',
		maxBuffer: 32 * 1024 * 1024
	});
}

async function main(): Promise<number> {
	const paras = docxPaths().flatMap((p) => paragraphsFromDocumentXml(readDocumentXml(p)));
	const parsed = parseBavinckParagraphs(paras);
	console.log(
		`docx rows: ${parsed.rows.length}  duplicate hits dropped: ${parsed.duplicateHits}  parse failures: ${parsed.failures.length}`
	);
	for (const failure of parsed.failures.slice(0, 30)) {
		console.error(`  ${failure.reason}: ${failure.line}`);
	}
	if (parsed.failures.length > 0) return 1;

	const { supabase, ownerId } = await getPppMcpClient();
	console.log(`owner asserted: ${ownerId}`);

	const { data: series, error: seriesErr } = await supabase
		.from('series')
		.select('id')
		.eq('name', BAVINCK_SERIES_NAME)
		.is('deleted_at', null);
	if (seriesErr) throw new Error(`series lookup: ${seriesErr.message}`);
	if (!series || series.length !== 1) {
		console.error(
			`Expected one live series "${BAVINCK_SERIES_NAME}", found ${series?.length ?? 0}.`
		);
		return 1;
	}

	const { data: books, error: booksErr } = await supabase
		.from('books')
		.select('id, volume_number, deleted_at')
		.eq('series_id', series[0]!.id);
	if (booksErr) throw new Error(`books lookup: ${booksErr.message}`);
	const resolved = resolveBavinckVolumes((books ?? []) as BavinckVolumeBookRow[]);
	if (!resolved.ok) {
		console.error(resolved.message);
		return 1;
	}
	for (const v of resolved.volumes) console.log(`vol ${v.volumeNumber} → ${v.bookId}`);

	const { data: vocab, error: vocabErr } = await supabase.from('bible_books').select('name');
	if (vocabErr) throw new Error(`bible_books lookup: ${vocabErr.message}`);
	const knownBibleBooks = new Set((vocab ?? []).map((b) => b.name));

	const volumeBookIds = resolved.volumes.map((v) => v.bookId);
	const existing: BavinckExistingRef[] = [];
	for (let from = 0; ; from += PAGE) {
		const { data, error } = await supabase
			.from('scripture_references')
			.select(
				'id, book_id, bible_book, chapter_start, verse_start, chapter_end, verse_end, page_start, page_end, deleted_at'
			)
			.in('book_id', volumeBookIds)
			.order('id')
			.range(from, from + PAGE - 1);
		if (error) throw new Error(`scripture_references lookup: ${error.message}`);
		existing.push(...((data ?? []) as BavinckExistingRef[]));
		if (!data || data.length < PAGE) break;
	}
	console.log(`existing scripture_references on volumes: ${existing.length} (incl. deleted)`);

	const plan = planBavinckImport({
		rows: parsed.rows,
		volumes: resolved.volumes,
		existing,
		knownBibleBooks,
		ownerId
	});
	console.log('');
	for (const line of formatBavinckPlan(plan, parsed.rows.length)) console.log(line);
	if (plan.failures.length > 0) return 1;

	if (!APPLY) {
		console.log('\nDry run — nothing written. Re-run with --apply to insert.');
		return 0;
	}

	const startedAt = new Date().toISOString();
	console.log(`\nApplying at ${startedAt} …`);
	let inserted = 0;
	for (let i = 0; i < plan.inserts.length; i += INSERT_CHUNK) {
		const chunk = plan.inserts.slice(i, i + INSERT_CHUNK);
		const { data, error } = await supabase.from('scripture_references').insert(chunk).select('id');
		if (error) {
			console.error(`insert failed at chunk ${i / INSERT_CHUNK + 1}: ${error.message}`);
			console.error(`inserted so far: ${inserted}. Re-run is safe — inserted rows are skipped.`);
			return 1;
		}
		inserted += data?.length ?? 0;
	}

	let retired = 0;
	for (let i = 0; i < plan.retireIds.length; i += INSERT_CHUNK) {
		const ids = plan.retireIds.slice(i, i + INSERT_CHUNK);
		const { data, error } = await supabase
			.from('scripture_references')
			.update({ deleted_at: startedAt })
			.in('id', ids)
			.in('book_id', volumeBookIds)
			.is('deleted_at', null)
			.select('id');
		if (error) {
			console.error(`retire failed: ${error.message}`);
			return 1;
		}
		retired += data?.length ?? 0;
	}
	console.log(`Inserted ${inserted}, retired ${retired}. Run started ${startedAt}.`);
	return 0;
}

main().then(
	(code) => process.exit(code),
	(err: unknown) => {
		console.error(err instanceof Error ? err.message : err);
		process.exit(1);
	}
);
