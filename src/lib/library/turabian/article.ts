import type { BookAuthorAssignment, EssayRow } from '#lib/types/library.ts';
import { resolveCitationSourceType } from './dispatch';
import { formatBibliography } from './format';
import {
	formatAuthorsBibliography,
	formatAuthorsNote,
	formatEditorsCreditNote,
	formatEditorsInlineBibliography,
	parseAuthorAssignment
} from './names';
import { formatPublicationFacts, formatSeriesSegment, formatTitleWithSubtitle } from './publication';
import { normalizeCitationText } from './text-normalize';
import type { BookCitationInput, CitationFormatted, CitationSourceType } from './types';

export { isUnsignedLexiconVolume, UNSIGNED_LEXICON_ABBREVS } from './lexicon';

/** Essay / dictionary article row (parent volume is the reference work). */
export type EssayCitationInput = {
	essay_title: string;
	page_start?: number | string | null;
	page_end?: number | string | null;
	/** Article-level authors — Session 1 formatters; optional in Phase 0 fixtures. */
	authors?: BookAuthorAssignment[];
};

/** Options for {@link formatEssayFootnote}. Never expose `ibid` in UI (065). */
export type EssayFormatOptions = {
	page?: string;
	shortForm?: 'short';
};

/** Map a hydrated essay row to formatter input (unsigned when authors empty). */
export function essayRowToCitationInput(row: EssayRow): EssayCitationInput {
	return {
		essay_title: row.essay_title,
		page_start: row.page_start,
		page_end: row.page_end,
		authors: row.authors.length > 0 ? row.authors : undefined
	};
}

function escapeHtml(s: string): string {
	return s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

function quotedTitle(article: string, mode: 'plain' | 'html'): string {
	const normalized = normalizeCitationText(article);
	if (mode === 'html') {
		return `&ldquo;${escapeHtml(normalized)},&rdquo;`;
	}
	return `"${normalized},"`;
}

function quotedTitleBib(article: string, mode: 'plain' | 'html'): string {
	const normalized = normalizeCitationText(article);
	if (mode === 'html') {
		return `&ldquo;${escapeHtml(normalized)}.&rdquo;`;
	}
	return `"${normalized}."`;
}

/** Note/short-form locus: typed override, else `[page]` — never the essay’s stored range (094 overturned for notes; bib still uses {@link bibPageSegment}). */
function notePageSegment(opts?: { page?: string }): string {
	const fromOpts = opts?.page?.trim();
	if (fromOpts) return fromOpts.replace(/^p\.?\s*/i, '');
	return '[page]';
}

/** Bibliography chapter/article span from stored `page_start`/`page_end`. */
function pageLabelText(page: number | string | null | undefined): string | null {
	if (page == null) return null;
	const t = String(page).trim();
	return t.length > 0 ? t : null;
}

function bibPageSegment(essay: EssayCitationInput): string {
	const start = pageLabelText(essay.page_start);
	if (start == null) return '[page]';
	const end = pageLabelText(essay.page_end);
	if (end != null && end !== start) return `${start}–${end}`;
	return start;
}

/** `vol:page`, unless the typed page already names a volume (`2:235`). */
function volumeLocus(volume: BookCitationInput, page: string): string {
	const vol = (volume.volume_number ?? '').trim();
	if (!vol || page.includes(':')) return page;
	return `${vol}:${page}`;
}

function hasEssayAuthors(essay: EssayCitationInput): boolean {
	return (essay.authors?.length ?? 0) > 0;
}

/**
 * A titled biblical book inside a commentary volume (Keil on Genesis in the
 * Pentateuch volume). Not an edited-volume contribution (Expositor's "Luke").
 * Notes name the part; the bibliography stays the volume (Turabian §17.1.8
 * when more than one part of the same book is cited).
 */
function isCommentaryVolumePart(volume: BookCitationInput): boolean {
	return (
		(volume.work_type ?? 'monograph') === 'monograph' &&
		resolveCitationSourceType(volume) === 'commentary-in-series'
	);
}

function commentaryPartAuthors(
	essay: EssayCitationInput,
	volume: BookCitationInput
): BookAuthorAssignment[] | null {
	if (hasEssayAuthors(essay)) return essay.authors!;
	const volumeAuthors = volume.authors.filter((a) => a.role === 'author');
	return volumeAuthors.length > 0 ? volumeAuthors : null;
}

/**
 * Signed article in a well-known abbreviated reference (Covenant §17.9.1 note 2):
 * `Author, "Entry," in ABD, 1:835.` / `… in TDNT, 4:100.`
 * Gate is series_abbreviation only — translator no longer required (065 gap).
 */
function volumeUsesAbbreviatedArticleCite(volume: BookCitationInput): boolean {
	return (volume.series_abbreviation ?? '').trim().length > 0;
}

function volumeLabelPlain(volume: BookCitationInput): string {
	const abbr = (volume.series_abbreviation ?? '').trim();
	if (abbr) return abbr;
	return formatTitleWithSubtitle(volume, 'plain');
}

function resolveEssaySourceType(volume: BookCitationInput): CitationSourceType {
	if (volume.work_type === 'edited_volume') return 'edited-volume';
	if (volume.work_type === 'reference_work') {
		const editors = volume.authors.filter((a) => a.role === 'editor');
		if (editors.length > 0 && volume.authors.filter((a) => a.role === 'author').length === 0) {
			return 'reference-work-edited';
		}
		return 'reference-work-single-author';
	}
	return 'edited-volume';
}

/** Unsigned well-known reference: `BDAG, s.v. "ἀγάπη," 12.` */
function formatUnsignedSvFootnote(
	essay: EssayCitationInput,
	volume: BookCitationInput,
	page: string,
	sourceType: CitationSourceType
): CitationFormatted {
	const article = essay.essay_title.trim();
	const label = volumeLabelPlain(volume);
	const plain = `${label}, s.v. ${quotedTitle(article, 'plain')} ${page}.`;
	const html = `${escapeHtml(label)}, s.v. ${quotedTitle(article, 'html')} ${escapeHtml(page)}.`;
	return { plain, html, sourceType };
}

/** Abbreviated signed article: `Wright, "אֶרֶץ," in NIDOTTE, 1:520.` (Covenant §17.9.1). */
function formatAbbreviatedArticleFootnote(
	essay: EssayCitationInput,
	volume: BookCitationInput,
	page: string,
	sourceType: CitationSourceType
): CitationFormatted {
	const article = essay.essay_title.trim();
	const author = formatAuthorsNote(essay.authors!);
	const abbr = (volume.series_abbreviation ?? '').trim();
	const volPage = volumeLocus(volume, page);
	const plain = `${author}, ${quotedTitle(article, 'plain')} in ${abbr}, ${volPage}.`;
	const html = `${escapeHtml(author)}, ${quotedTitle(article, 'html')} in ${escapeHtml(abbr)}, ${escapeHtml(volPage)}.`;
	return { plain, html, sourceType };
}

/**
 * Signed dictionary without series abbreviation — essay-in-book form (no s.v.).
 * Covenant: `…, "Title," in Encyclopedia…, ed. Name (Place: Pub, year), vol:page.`
 *
 * Chapter in edited volume uses the same shape (Covenant §17.1.8).
 */
function formatEssayInBookFootnote(
	essay: EssayCitationInput,
	volume: BookCitationInput,
	page: string,
	sourceType: CitationSourceType
): CitationFormatted {
	const article = essay.essay_title.trim();
	const author = formatAuthorsNote(essay.authors!);
	const edCredit = formatEditorsCreditNote(volume.authors);
	const volTitle = formatTitleWithSubtitle(volume, 'plain');
	const volTitleHtml = formatTitleWithSubtitle(volume, 'html');
	const pub = formatPublicationFacts(volume, 'note');
	const loc = volumeLocus(volume, page);
	const edPart = edCredit ? `, ${edCredit}` : '';
	const pubPart = pub.plain ? ` ${pub.plain}` : '';
	const plain = `${author}, ${quotedTitle(article, 'plain')} in ${volTitle}${edPart}${pubPart}, ${loc}.`;
	const htmlEd = edCredit ? `, ${escapeHtml(edCredit)}` : '';
	const html = `${escapeHtml(author)}, ${quotedTitle(article, 'html')} in ${volTitleHtml}${htmlEd}${pub.html ? ` ${pub.html}` : ''}, ${escapeHtml(loc)}.`;
	return { plain, html, sourceType };
}

/**
 * Subsequent-note short form for essays/articles.
 * Signed: `Sanders, "Canon," 836.`
 * Unsigned / TDNT abbreviated: reuse the already-compact first-reference forms.
 */
function formatShortEssayFootnote(
	essay: EssayCitationInput,
	volume: BookCitationInput,
	page: string,
	sourceType: CitationSourceType
): CitationFormatted {
	if (!hasEssayAuthors(essay)) {
		return formatUnsignedSvFootnote(essay, volume, page, sourceType);
	}
	if (volume.work_type === 'reference_work' && volumeUsesAbbreviatedArticleCite(volume)) {
		return formatAbbreviatedArticleFootnote(essay, volume, page, sourceType);
	}
	const article = essay.essay_title.trim();
	const lastName = parseAuthorAssignment(essay.authors![0]!).last;
	// Same locus as the first note, so a multi-volume work keeps `2:235`. A commentary
	// part's volume number is the series number, so its page stays bare.
	const loc = sourceType === 'commentary-in-series' ? page : volumeLocus(volume, page);
	const plain = `${lastName}, ${quotedTitle(article, 'plain')} ${loc}.`;
	const html = `${escapeHtml(lastName)}, ${quotedTitle(article, 'html')} ${escapeHtml(loc)}.`;
	return { plain, html, sourceType };
}

/**
 * Part of a commentary volume: `Delitzsch, "Proverbs," in Proverbs, Ecclesiastes,
 * Song of Songs, K&D 6 (Peabody, MA: Hendrickson, 1996), 45.`
 * Series number stays on the series label. Page is not `6:45`.
 */
function formatCommentaryPartFootnote(
	essay: EssayCitationInput,
	authors: BookAuthorAssignment[],
	volume: BookCitationInput,
	page: string
): CitationFormatted {
	const sourceType: CitationSourceType = 'commentary-in-series';
	const author = formatAuthorsNote(authors);
	const article = essay.essay_title.trim();
	const volTitle = formatTitleWithSubtitle(volume, 'plain');
	const volTitleHtml = formatTitleWithSubtitle(volume, 'html');
	const series = formatSeriesSegment(volume, 'note');
	const pub = formatPublicationFacts(volume, 'note');
	let plain = `${author}, ${quotedTitle(article, 'plain')} in ${volTitle}`;
	let html = `${escapeHtml(author)}, ${quotedTitle(article, 'html')} in ${volTitleHtml}`;
	if (series) {
		plain += `, ${series}`;
		html += `, ${escapeHtml(series)}`;
	}
	if (pub.plain) {
		plain += ` ${pub.plain}`;
		html += ` ${pub.html}`;
	}
	plain += `, ${page}.`;
	html += `, ${escapeHtml(page)}.`;
	return { plain, html, sourceType };
}

/**
 * Turabian dictionary / encyclopedia article or chapter in edited volume.
 * @see Turabian §14.112 (well-known reference works), §17.1.8 (chapters).
 */
export function formatEssayFootnote(
	essay: EssayCitationInput,
	volume: BookCitationInput,
	opts?: EssayFormatOptions
): CitationFormatted {
	const page = notePageSegment(opts);
	const sourceType = resolveEssaySourceType(volume);

	if (isCommentaryVolumePart(volume)) {
		const authors = commentaryPartAuthors(essay, volume);
		if (authors) {
			if (opts?.shortForm === 'short') {
				return formatShortEssayFootnote(
					{ ...essay, authors },
					volume,
					page,
					'commentary-in-series'
				);
			}
			return formatCommentaryPartFootnote(essay, authors, volume, page);
		}
	}

	if (opts?.shortForm === 'short') {
		return formatShortEssayFootnote(essay, volume, page, sourceType);
	}

	if (!hasEssayAuthors(essay)) {
		return formatUnsignedSvFootnote(essay, volume, page, sourceType);
	}

	if (volume.work_type === 'reference_work' && volumeUsesAbbreviatedArticleCite(volume)) {
		return formatAbbreviatedArticleFootnote(essay, volume, page, sourceType);
	}

	// Signed dictionary (no abbr) + chapter in edited volume — Covenant essay-in-book shape.
	return formatEssayInBookFootnote(essay, volume, page, sourceType);
}

/**
 * Turabian bibliography entry for a signed essay/chapter. Unsigned reference-work
 * articles (e.g. BDAG s.v.) return empty — well-known works omit bib entries.
 */
export function formatEssayBibliography(
	essay: EssayCitationInput,
	volume: BookCitationInput
): CitationFormatted {
	const sourceType = resolveEssaySourceType(volume);

	// Several biblical books share one volume. The bibliography cites the volume.
	if (isCommentaryVolumePart(volume) && commentaryPartAuthors(essay, volume)) {
		return formatBibliography(volume);
	}

	if (!hasEssayAuthors(essay)) {
		return { plain: '', html: '', sourceType };
	}

	const article = essay.essay_title.trim();
	const authorBib = formatAuthorsBibliography(essay.authors!);
	const authorLead = authorBib.endsWith('.') ? authorBib : `${authorBib}.`;
	const volTitle = formatTitleWithSubtitle(volume, 'plain');
	const volTitleHtml = formatTitleWithSubtitle(volume, 'html');
	const editors = formatEditorsInlineBibliography(volume.authors);
	const pub = formatPublicationFacts(volume, 'bib');

	const isChapter = volume.work_type === 'edited_volume';
	const isReferenceArticle = volume.work_type === 'reference_work';
	const page = bibPageSegment(essay);
	const vol = (volume.volume_number ?? '').trim();
	/** Chapter span, or dictionary locus (`4:100` / `835`). */
	const loc =
		page === '[page]'
			? ''
			: !(isChapter || isReferenceArticle)
				? ''
				: vol
					? `${vol}:${page}`
					: page;

	// Covenant encyclopedia bib: locus after editors, before imprint
	// (`… edited by Chadwick, 3:683–692. San Diego: Academic Press, 1998.`).
	// Note form still puts locus after `(Place: Pub, year)` in {@link formatEssayInBookFootnote}.
	let plain = `${authorLead} ${quotedTitleBib(article, 'plain')} In ${volTitle}`;
	let html = `${escapeHtml(authorLead)} ${quotedTitleBib(article, 'html')} In ${volTitleHtml}`;

	if (editors) {
		plain += `, ${editors}`;
		html += `, ${escapeHtml(editors)}`;
	}

	if (loc) {
		plain += `, ${loc}`;
		html += `, ${escapeHtml(loc)}`;
	}

	plain += '.';
	html += '.';

	if (pub.plain) {
		const pubPlain = pub.plain.endsWith('.') ? pub.plain : `${pub.plain}.`;
		plain += ` ${pubPlain}`;
		html += ` ${pub.html}`;
	}

	return { plain: plain.replace(/\s+/g, ' ').trim(), html: html.replace(/\s+/g, ' ').trim(), sourceType };
}
