<script lang="ts">
	import { browser } from '$app/env';
	import { enhance } from '$app/forms';
	import { beforeNavigate, goto, invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import type { SubmitFunction } from '$app/forms';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.js';
	import HotkeyLabel from '#lib/components/hotkey-label.svelte';
	import Pencil from '@lucide/svelte/icons/pencil';
	import ScanBarcode from '@lucide/svelte/icons/scan-barcode';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import AlertCircle from '@lucide/svelte/icons/alert-circle';
	import Plus from '@lucide/svelte/icons/plus';
	import MoreHorizontal from '@lucide/svelte/icons/more-horizontal';
	import Copy from '@lucide/svelte/icons/copy';
	import Quote from '@lucide/svelte/icons/quote';
	import PersonEditDialog from '#lib/components/person-edit-dialog.svelte';
	import {
		bookDetailToCitationInput,
		copyCitationToClipboard,
		formatBibliography,
		formatFootnote
	} from '#lib/library/turabian/index.ts';
	import {
		computeMissingImportant,
		incompleteCitationCaption
	} from '#lib/library/missing-important.ts';
	import { copyPublisherYearLine } from '#lib/library/book-copy-text.ts';
	import { formatHitRate } from '#lib/studies/hit-rate.ts';
	import { STUDY_USAGE_LABELS } from '#lib/studies/source-usage.ts';
	import {
		LIBRARY_ANCIENT_TEXTS_JSON,
		LIBRARY_PEOPLE_JSON,
		LIBRARY_TOPIC_COUNTS_JSON
	} from '#lib/library/vocab-cache-paths.ts';
	import {
		AUTHOR_ROLE_LABELS,
		LANGUAGE_LABELS,
		READING_STATUSES,
		READING_STATUS_LABELS,
		WORK_TYPE_LABELS
	} from '#lib/types/library.ts';
	import type {
		AlsoByAuthorShelf,
		AncientTextRow,
		BookListRow,
		BookSiblingRow,
		BookTopicRow,
		EssayRow,
		OutlineSectionRow,
		PassageSectionRow,
		PersonRow,
		ReadingStatus,
		TopicCount
	} from '#lib/types/library.ts';
	import { siblingBookLabel } from '#lib/library/book-detail-related.ts';
	import type { OutlineBookSpan } from '#lib/library/outline.ts';
	import type { SetVolumeBook } from '#lib/library/systematics-set-routing.ts';
	import {
		formatScriptureRefPageSummary,
		formatScriptureRefRangeDisplay
	} from '#lib/library/scripture-ref-format.ts';
	import {
		aggregateScriptureCounts,
		type BibleBookTally,
		type ScriptureCountRow,
		type ScriptureIndexScope
	} from '#lib/library/scripture-index.ts';
	import type { ScriptureIndexRefRow } from '#lib/library/server/scripture-index-loaders.ts';
	import ConfirmDialog from '#lib/components/confirm-dialog.svelte';
	import BookEssaysEditor from '#lib/components/book-essays-editor.svelte';
	import BookRatingScale from '#lib/components/book-rating-scale.svelte';
	import CitationGuidanceBadge from '#lib/components/citation-guidance-badge.svelte';
	import CitationGuidanceSheet, {
		type CitationGuidanceSaved
	} from '#lib/components/citation-guidance-sheet.svelte';
	import {
		citationGuidanceNote,
		parseCitationGuidance,
		type CitationGuidance
	} from '#lib/library/citation-guidance.ts';
	import Tag from '@lucide/svelte/icons/tag';
	import PassageSectionForm from '#lib/components/passage-section-form.svelte';
	import OutlineSectionForm from '#lib/components/outline-section-form.svelte';
	import OutlineSectionList from '#lib/components/outline-section-list.svelte';
	import ScriptureIndexSummary from '#lib/components/scripture-index-summary.svelte';
	import BookLoanCard from '#lib/components/book-loan-card.svelte';
	import { canCheckOutCopy } from '#lib/email/loans.ts';
	import PageHeader from '#lib/components/page-header.svelte';
	import { Label } from '#lib/components/ui/label/index.ts';
	import * as Sheet from '#lib/components/ui/sheet/index.ts';
	import type { PageProps } from './$types';
	import { cn } from '#lib/utils.js';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';

	let { data, form }: PageProps = $props();

	const bookInvalidateKey = $derived(`app:library:book:${data.book.id}`);
	async function invalidateBook() {
		await invalidate(bookInvalidateKey);
	}

	let bookActionsSheetOpen = $state(false);
	let loanCheckoutOpen = $state(false);
	const canCheckOut = $derived(
		canCheckOutCopy({
			owned: data.book.owned,
			copyCount: data.book.copy_count,
			openLoanCount: data.loans.length
		}) && data.isOwner
	);
	let personEditOpen = $state(false);
	let personEditTarget = $state<PersonRow | null>(null);
	let catalogPeople = $state<PersonRow[]>([]);
	let catalogCounts = $state<Record<string, number>>({});
	let catalogPeopleLoaded = $state(false);
	let catalogCountsLoaded = $state(false);
	let catalogFlight: Promise<void> | null = null;

	function authorAsPerson(personId: string): PersonRow | null {
		const author = data.book.authors.find((a) => a.person_id === personId);
		if (!author) return null;
		return {
			id: author.person_id,
			first_name: author.first_name ?? null,
			middle_name: author.middle_name ?? null,
			last_name: author.last_name ?? '',
			suffix: author.suffix ?? null,
			aliases: []
		};
	}

	function ensureCatalogPeople(withCounts: boolean): Promise<void> {
		if (catalogPeopleLoaded && (!withCounts || catalogCountsLoaded)) return Promise.resolve();
		if (catalogFlight) {
			return catalogFlight.then(() => ensureCatalogPeople(withCounts));
		}
		const wantCounts = withCounts && !catalogCountsLoaded;
		catalogFlight = (async () => {
			const res = await fetch(wantCounts ? `${LIBRARY_PEOPLE_JSON}?counts=1` : LIBRARY_PEOPLE_JSON);
			if (!res.ok) return;
			const body = (await res.json()) as {
				people?: PersonRow[];
				personBookCounts?: Record<string, number>;
			};
			catalogPeople = body.people ?? [];
			catalogPeopleLoaded = true;
			if (body.personBookCounts) {
				catalogCounts = body.personBookCounts;
				catalogCountsLoaded = true;
			}
		})().finally(() => {
			catalogFlight = null;
		});
		return catalogFlight;
	}

	async function openPersonEdit(personId: string) {
		await ensureCatalogPeople(false);
		const p = catalogPeople.find((x) => x.id === personId) ?? authorAsPerson(personId);
		if (!p) return;
		personEditTarget = p;
		personEditOpen = true;
	}

	async function onPersonEdited() {
		await invalidateBook();
		await invalidate('app:library:people').catch(() => {});
	}

	const showBookEyebrow = $derived(
		data.book.work_type !== 'monograph' || data.book.needs_review
	);

	const bookTitleLabel = $derived(
		data.book.title?.trim() ? data.book.title : '(untitled book)'
	);
	const bookTitleIsPlaceholder = $derived(!data.book.title?.trim());

	let deletePending = $state(false);
	let confirmDeleteBookOpen = $state(false);
	let bookDeleteFormEl = $state<HTMLFormElement | null>(null);
	let statusOptimistic = $state<ReadingStatus | null>(null);
	let ratingOptimistic = $state<number | null | undefined>(undefined);
	let ownedOptimistic = $state<boolean | undefined>(undefined);
	let notesDraft = $state('');
	let notesBaseline = $state('');
	let notesPending = $state(false);
	/** True while the caret is in the notes field. */
	let notesFocused = $state(false);
	/**
	 * True from notes focus until a settled blur (delayed) — survives the
	 * blur→mousedown gap when tapping Save so we don't mount heavy below-fold
	 * DOM mid-save.
	 */
	let notesEditing = $state(false);
	let notesTextareaEl = $state<HTMLTextAreaElement | null>(null);
	let notesBlurFlushTimer: ReturnType<typeof setTimeout> | null = null;
	let ratingFormEl = $state<HTMLFormElement | null>(null);
	let ratingHiddenEl = $state<HTMLInputElement | null>(null);
	let ownedFormEl = $state<HTMLFormElement | null>(null);
	let ownedHiddenEl = $state<HTMLInputElement | null>(null);
	let notesSyncedBookId = $state('');

	/** Queued while notes are focused — flush on blur / notes save to avoid iOS focus loss. */
	let pendingTopics: BookTopicRow[] | null = null;
	let pendingEssays: EssayRow[] | null = null;
	let coverageImportWanted = false;

	function mainScrollEl(): HTMLElement | null {
		if (!browser) return null;
		return document.querySelector('main');
	}

	function cancelNotesBlurFlush() {
		if (notesBlurFlushTimer != null) {
			clearTimeout(notesBlurFlushTimer);
			notesBlurFlushTimer = null;
		}
	}

	function flushDeferredBookStreams(opts?: { mountCoverage?: boolean }) {
		if (pendingTopics !== null) {
			topics = pendingTopics;
			pendingTopics = null;
		}
		if (pendingEssays !== null) {
			essays = pendingEssays;
			pendingEssays = null;
		}
		const mountCoverage = opts?.mountCoverage ?? !notesEditing;
		if (!mountCoverage) {
			coverageImportWanted = true;
			return;
		}
		coverageImportWanted = false;
		void ensureCoverageEditors();
	}

	function onNotesFocus() {
		cancelNotesBlurFlush();
		notesFocused = true;
		notesEditing = true;
	}

	function onNotesBlur() {
		notesFocused = false;
		cancelNotesBlurFlush();
		// Delay so tapping Save (blur then click) does not mount coverage chips
		// under the notes field before the submit handler runs.
		notesBlurFlushTimer = setTimeout(() => {
			notesBlurFlushTimer = null;
			if (notesFocused || notesTextareaEl === document.activeElement) return;
			notesEditing = false;
			flushDeferredBookStreams({ mountCoverage: true });
		}, 300);
	}

	$effect(() => {
		const id = data.book.id;
		const notes = data.book.personal_notes ?? '';
		if (id !== notesSyncedBookId) {
			notesSyncedBookId = id;
			notesDraft = notes;
			notesBaseline = notes;
			ratingOptimistic = undefined;
			ownedOptimistic = undefined;
			notesFocused = false;
			notesEditing = false;
			cancelNotesBlurFlush();
			pendingTopics = null;
			pendingEssays = null;
			coverageImportWanted = false;
		}
	});

	const effectiveStatus = $derived<ReadingStatus>(
		statusOptimistic ?? data.book.reading_status
	);
	const effectiveRating = $derived<number | null>(
		ratingOptimistic !== undefined ? ratingOptimistic : data.book.rating
	);
	const effectiveOwned = $derived<boolean>(
		ownedOptimistic !== undefined ? ownedOptimistic : data.book.owned
	);
	const notesDirty = $derived(notesDraft !== notesBaseline);

	const statusSubmit: SubmitFunction = ({ formData }) => {
		const next = formData.get('reading_status');
		if (typeof next === 'string') {
			statusOptimistic = next as ReadingStatus;
		}
		return async ({ update }) => {
			await update({ navigate: false, reset: false });
			statusOptimistic = null;
		};
	};

	const ratingSubmit: SubmitFunction = ({ formData }) => {
		const raw = String(formData.get('rating') ?? '').trim();
		ratingOptimistic = raw.length === 0 ? null : Number(raw);
		return async ({ update }) => {
			await update({ navigate: false, reset: false });
			await invalidateBook();
			ratingOptimistic = undefined;
		};
	};

	const ownedSubmit: SubmitFunction = ({ formData }) => {
		ownedOptimistic = String(formData.get('owned') ?? '') === 'true';
		return async ({ update }) => {
			await update({ navigate: false, reset: false });
			await invalidateBook();
			ownedOptimistic = undefined;
		};
	};

	const notesSubmit: SubmitFunction = () => {
		notesPending = true;
		cancelNotesBlurFlush();
		const keepFocus = notesEditing;
		const scrollTop = mainScrollEl()?.scrollTop ?? null;
		return async ({ update, result }) => {
			await update({ navigate: false, reset: false });
			await invalidateBook();
			notesPending = false;
			if (result.type === 'success') {
				notesBaseline = notesDraft;
			}
			flushDeferredBookStreams({ mountCoverage: !keepFocus });
			if (keepFocus && browser) {
				notesFocused = true;
				notesEditing = true;
				queueMicrotask(() => {
					const main = mainScrollEl();
					if (main != null && scrollTop != null) main.scrollTop = scrollTop;
					notesTextareaEl?.focus({ preventScroll: true });
				});
			}
		};
	};

	function submitRating(next: number | null) {
		if (!ratingFormEl || !ratingHiddenEl) return;
		ratingHiddenEl.value = next == null ? '' : String(next);
		ratingFormEl.requestSubmit();
	}

	function submitOwned(next: boolean) {
		if (!ownedFormEl || !ownedHiddenEl) return;
		ownedHiddenEl.value = next ? 'true' : 'false';
		ownedFormEl.requestSubmit();
	}

	function statusToneClasses(s: ReadingStatus): string {
		switch (s) {
			case 'in_progress':
				return 'border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-200';
			case 'read':
				return 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200';
			case 'reference':
				return 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-200';
			case 'n_a':
				return 'border-zinc-500/40 bg-zinc-500/10 text-zinc-700 dark:text-zinc-200';
			default:
				return 'border-border bg-muted text-muted-foreground';
		}
	}

	const deleteEnhance: SubmitFunction = () => {
		deletePending = true;
		return async ({ update }) => {
			await update({ navigate: false, reset: false });
			deletePending = false;
			confirmDeleteBookOpen = false;
		};
	};

	function confirmDeleteBook() {
		bookDeleteFormEl?.requestSubmit();
	}

	function fmtYearChunk(): string {
		return copyPublisherYearLine(data.book);
	}

	let copyToast = $state<string | null>(null);
	let copyToastTimer: ReturnType<typeof setTimeout> | null = null;

	function flashCopyToast(message: string) {
		copyToast = message;
		if (copyToastTimer != null) clearTimeout(copyToastTimer);
		copyToastTimer = setTimeout(() => {
			copyToast = null;
			copyToastTimer = null;
		}, 2500);
	}

	const citationInput = $derived(bookDetailToCitationInput(data.book));
	/** Page for Turabian note copy; empty → formatter default `[page]`. */
	let citationPage = $state('');
	/** Turabian §17.1.4 — bibliography as set (`N vols.`) when total_volumes > 1. */
	let citationCiteSet = $state(false);
	const citationCanCiteSet = $derived((data.book.total_volumes ?? 0) > 1);
	const citationPageOpts = $derived({
		page: citationPage.trim() || undefined
	});
	const citationFootnote = $derived(formatFootnote(citationInput, citationPageOpts));
	const citationShort = $derived(
		formatFootnote(citationInput, { ...citationPageOpts, shortForm: 'short' as const })
	);
	const citationBibliography = $derived(
		formatBibliography(citationInput, {
			citeSet: citationCanCiteSet && citationCiteSet
		})
	);
	const citationMissing = $derived(
		computeMissingImportant({
			title: data.book.title,
			genre: data.book.genre,
			work_type: data.book.work_type,
			year: data.book.year,
			publisher: data.book.publisher ?? data.book.publisher_canonical,
			authors: data.book.authors,
			no_attributed_author: data.book.no_attributed_author
		})
	);
	const citationIncompleteHint = $derived(
		incompleteCitationCaption(citationMissing, data.book.needs_review)
	);

	let seriesSiblings = $state<BookSiblingRow[]>([]);
	let alsoByAuthor = $state<AlsoByAuthorShelf>({
		books: [],
		hasMore: false,
		primaryPersonId: null
	});
	let bibleCoverageCount = $state(0);
	let ancientCoverageCount = $state(0);

	$effect(() => {
		void data.seriesSiblingsPromise.then((rows) => {
			seriesSiblings = rows;
		});
	});
	$effect(() => {
		void data.alsoByAuthorPromise.then((shelf) => {
			alsoByAuthor = shelf;
		});
	});
	$effect(() => {
		void data.bibleCoveragePromise.then((rows) => {
			bibleCoverageCount = rows.length;
		});
	});
	$effect(() => {
		void data.ancientCoveragePromise.then((rows) => {
			ancientCoverageCount = rows.length;
		});
	});

	const alsoByAuthorLabel = $derived.by(() => {
		const id = alsoByAuthor.primaryPersonId;
		if (!id) return null;
		const match = data.book.authors.find((a) => a.person_id === id);
		return match?.person_label ?? null;
	});

	const showOnTheShelf = $derived(seriesSiblings.length > 0 || alsoByAuthor.books.length > 0);

	let essays = $state<EssayRow[]>([]);
	const showEssaysSection = $derived(
		data.book.work_type === 'reference_work' ||
			data.book.work_type === 'edited_volume' ||
			essays.length > 0
	);
	$effect(() => {
		void data.essaysPromise.then((rows) => {
			if (notesFocused || notesEditing) {
				pendingEssays = rows;
				return;
			}
			essays = rows;
		});
	});

	$effect(() => {
		if (!browser || !showEssaysSection) return;
		void ensureCatalogPeople(true);
	});

	const essayFormMessage = $derived.by(() => {
		const f = form as {
			kind?: string;
			message?: string;
			essayId?: string;
			success?: boolean;
		} | null;
		if (!f) return null;
		if (
			f.kind === 'createEssay' ||
			f.kind === 'createEssaysBatch' ||
			f.kind === 'updateEssay' ||
			f.kind === 'softDeleteEssay'
		) {
			return f;
		}
		return null;
	});

	async function onEssaySaved() {
		await invalidateBook();
	}

	/**
	 * Citation guidance editor ([389]). Saves patch local state in place instead
	 * of invalidating the book, so a long article list (ISBE volumes have ~1,400)
	 * is not refetched and keeps its scroll position.
	 */
	let bookGuidanceSheetOpen = $state(false);
	let bookGuidanceOverride = $state<{
		bookId: string;
		guidance: CitationGuidance | null;
		note: string | null;
	} | null>(null);
	const bookGuidance = $derived(
		bookGuidanceOverride && bookGuidanceOverride.bookId === data.book.id
			? bookGuidanceOverride.guidance
			: parseCitationGuidance(data.book.citation_guidance)
	);
	const bookGuidanceNote = $derived(
		bookGuidanceOverride && bookGuidanceOverride.bookId === data.book.id
			? bookGuidanceOverride.note
			: citationGuidanceNote(data.book.citation_guidance_note)
	);
	// A fresh load of the book wins over the local patch.
	$effect(() => {
		void data.book;
		bookGuidanceOverride = null;
	});

	function patchEssayGuidance(rows: EssayRow[], saved: CitationGuidanceSaved): EssayRow[] {
		return rows.map((row) =>
			row.id === saved.id
				? {
						...row,
						citation_guidance: saved.citation_guidance,
						citation_guidance_note: saved.citation_guidance_note
					}
				: row
		);
	}

	function onCitationGuidanceSaved(saved: CitationGuidanceSaved) {
		if (saved.target === 'book') {
			bookGuidanceOverride = {
				bookId: saved.id,
				guidance: saved.citation_guidance,
				note: saved.citation_guidance_note
			};
		} else {
			essays = patchEssayGuidance(essays, saved);
			if (pendingEssays !== null) pendingEssays = patchEssayGuidance(pendingEssays, saved);
		}
		flashCopyToast('Citation guidance saved.');
	}

	async function copyTurabian(kind: 'footnote' | 'bibliography' | 'short') {
		if (!browser) return;
		const citation =
			kind === 'footnote'
				? citationFootnote
				: kind === 'short'
					? citationShort
					: citationBibliography;
		if (!citation.plain) {
			flashCopyToast('Nothing to copy.');
			return;
		}
		try {
			await copyCitationToClipboard(citation);
			flashCopyToast(kind === 'short' ? 'Copied short form.' : `Copied ${kind}.`);
		} catch {
			flashCopyToast('Clipboard unavailable.');
		}
	}

	// -------------------------------------------------------------------------
	// Outline sections (TOC — systematics-by-passage)
	// -------------------------------------------------------------------------
	let outlineSections = $state<OutlineSectionRow[]>([]);
	let outlineBookSpans = $state<OutlineBookSpan[]>([]);
	let setVolumeBooks = $state<SetVolumeBook[]>([]);
	let outlineSectionsLoading = $state(true);
	let outlineAddOpen = $state(false);
	let outlinePasteOpen = $state(false);
	let editingOutlineId = $state<string | null>(null);
	let outlinePendingDeleteId = $state<string | null>(null);
	let outlineConfirmDeleteOpen = $state(false);
	let outlineDeletePending = $state(false);
	let outlineDeleteFormEl = $state<HTMLFormElement | null>(null);
	let outlineDeleteIdField = $state<HTMLInputElement | null>(null);
	/** Closed until the reader expands it, or starts add / paste / edit. */
	let outlineOpen = $state(false);
	let outlinePanelBookId: string | null = null;

	$effect(() => {
		const id = data.book.id;
		if (outlinePanelBookId === id) return;
		outlinePanelBookId = id;
		outlineOpen = false;
	});

	$effect(() => {
		if (outlineAddOpen || outlinePasteOpen || editingOutlineId != null) outlineOpen = true;
	});

	const showOutlinePanel = $derived(
		data.book.genre === 'Systematic Theology' || outlineSections.length > 0
	);

	$effect(() => {
		void data.setVolumeBooksPromise.then((rows) => {
			setVolumeBooks = rows;
		});
	});

	$effect(() => {
		const p = data.outlineSectionsPromise;
		outlineSectionsLoading = true;
		void p
			.then((rows) => {
				outlineSections = rows.map((r) => ({
					id: r.id,
					book_id: r.book_id,
					parent_id: r.parent_id,
					sort_order: r.sort_order,
					locator: r.locator,
					label: r.label,
					page_start: r.page_start,
					page_end: r.page_end
				}));
			})
			.catch(() => {
				outlineSections = [];
			})
			.finally(() => {
				outlineSectionsLoading = false;
			});
	});

	$effect(() => {
		void data.outlineBookSpansPromise
			.then((rows) => {
				outlineBookSpans = rows;
			})
			.catch(() => {
				outlineBookSpans = [];
			});
	});

	function outlineSpanFor(locator: string | null): OutlineBookSpan | null {
		if (!locator) return null;
		const key = locator.trim().toUpperCase();
		return outlineBookSpans.find((span) => span.locator === key) ?? null;
	}

	const outlineFormMessage = $derived.by(() => {
		const f = form as { kind?: string; message?: string; sectionId?: string } | null;
		if (!f) return null;
		if (
			f.kind === 'createOutlineSection' ||
			f.kind === 'updateOutlineSection' ||
			f.kind === 'softDeleteOutlineSection' ||
			f.kind === 'pasteOutlineSections'
		) {
			return f;
		}
		return null;
	});

	async function onOutlineSaved() {
		outlineAddOpen = false;
		outlinePasteOpen = false;
		editingOutlineId = null;
		await invalidateBook();
	}

	function requestDeleteOutline(id: string) {
		outlinePendingDeleteId = id;
		outlineConfirmDeleteOpen = true;
	}

	const deleteOutlineEnhance: SubmitFunction = () => {
		outlineDeletePending = true;
		return async ({ result, update }) => {
			outlineDeletePending = false;
			await update({ navigate: false, reset: false });
			if (result.type === 'success') {
				outlineConfirmDeleteOpen = false;
				outlinePendingDeleteId = null;
				await invalidateBook();
			}
		};
	};

	function confirmDeleteOutline() {
		if (!outlinePendingDeleteId || !outlineDeleteFormEl || !outlineDeleteIdField) return;
		outlineDeleteIdField.value = outlinePendingDeleteId;
		outlineDeleteFormEl.requestSubmit();
	}

	// -------------------------------------------------------------------------
	// Passage sections (curated monograph ranges — above the scripture index)
	// -------------------------------------------------------------------------
	let passageSections = $state<PassageSectionRow[]>([]);
	let passageSectionsLoading = $state(true);
	let sectionAddOpen = $state(false);
	let editingSectionId = $state<string | null>(null);
	let sectionPendingDeleteId = $state<string | null>(null);
	let sectionConfirmDeleteOpen = $state(false);
	let sectionDeletePending = $state(false);
	let sectionDeleteFormEl = $state<HTMLFormElement | null>(null);
	let sectionDeleteIdField = $state<HTMLInputElement | null>(null);
	let highlightedSectionId = $state<string | null>(null);
	let sectionHighlightTimer: number | null = null;
	/** Closed until the reader expands it, adds/edits, or follows a #section- link. */
	let passageOpen = $state(false);
	let passagePanelBookId: string | null = null;

	$effect(() => {
		const id = data.book.id;
		if (passagePanelBookId === id) return;
		passagePanelBookId = id;
		passageOpen = false;
	});

	$effect(() => {
		if (sectionAddOpen || editingSectionId != null) passageOpen = true;
	});

	$effect(() => {
		const p = data.passageSectionsPromise;
		passageSectionsLoading = true;
		void p
			.then((rows) => {
				passageSections = rows;
			})
			.catch(() => {
				passageSections = [];
			})
			.finally(() => {
				passageSectionsLoading = false;
			});
	});

	const SECTION_HASH_RE =
		/^#section-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
	$effect(() => {
		if (!browser) return;
		const m = page.url.hash.match(SECTION_HASH_RE);
		if (!m) return;
		if (passageSectionsLoading) return;
		passageOpen = true;
		const id = m[1];
		const tryScroll = () => {
			const el = document.getElementById(`section-${id}`);
			if (!el) return;
			el.scrollIntoView({ behavior: 'smooth', block: 'center' });
			highlightedSectionId = id;
			if (sectionHighlightTimer != null) clearTimeout(sectionHighlightTimer);
			sectionHighlightTimer = window.setTimeout(() => {
				highlightedSectionId = null;
				sectionHighlightTimer = null;
			}, 2200);
		};
		queueMicrotask(() => {
			requestAnimationFrame(() => {
				requestAnimationFrame(tryScroll);
			});
		});
	});

	const sectionFormMessage = $derived.by(() => {
		const f = form as { kind?: string; message?: string; sectionId?: string } | null;
		if (!f) return null;
		if (
			f.kind === 'createPassageSection' ||
			f.kind === 'updatePassageSection' ||
			f.kind === 'softDeletePassageSection'
		) {
			return f;
		}
		return null;
	});

	async function onSectionSaved(_sectionId: string) {
		sectionAddOpen = false;
		editingSectionId = null;
		await invalidateBook();
	}

	function requestDeleteSection(id: string) {
		sectionPendingDeleteId = id;
		sectionConfirmDeleteOpen = true;
	}

	function confirmDeleteSection() {
		if (!sectionPendingDeleteId || !sectionDeleteFormEl || !sectionDeleteIdField) return;
		sectionDeleteIdField.value = sectionPendingDeleteId;
		sectionDeleteFormEl.requestSubmit();
	}

	const deleteSectionEnhance: SubmitFunction = () => {
		sectionDeletePending = true;
		const removingId = sectionPendingDeleteId;
		if (removingId) passageSections = passageSections.filter((s) => s.id !== removingId);
		return async ({ result }) => {
			sectionDeletePending = false;
			sectionConfirmDeleteOpen = false;
			sectionPendingDeleteId = null;
			await invalidateBook();
			if (result.type !== 'success' && removingId) {
				/* reload restores */
			}
		};
	};

	// -------------------------------------------------------------------------
	// Scripture references section
	// -------------------------------------------------------------------------

	// `<SourcePicker lockedBookId>` reads the label from the books prop, so
	// pass a single-entry list synthesized from the current detail.
	const sourcePickerBooks: BookListRow[] = $derived([
		{
			id: data.book.id,
			title: data.book.title,
			subtitle: data.book.subtitle,
			work_type: data.book.work_type,
			genre: data.book.genre,
			language: data.book.language,
			reading_status: data.book.reading_status,
			needs_review: data.book.needs_review,
			series_abbreviation: data.book.series_abbreviation,
			series_name: data.book.series_name,
			series_include_in_citation: data.book.series_include_in_citation,
			volume_number: data.book.volume_number,
			publisher_id: data.book.publisher_id,
			publisher_canonical: data.book.publisher_canonical,
			publisher_effective_location: data.book.publisher_effective_location,
			authors_label: (() => {
				const authorLabels = data.book.authors
					.filter((a) => a.role === 'author')
					.map((a) => a.person_label);
				if (authorLabels.length > 0) return authorLabels.join(', ');
				if (data.book.work_type === 'monograph') return null;
				const editorLabels = data.book.authors
					.filter((a) => a.role === 'editor')
					.map((a) => a.person_label);
				if (editorLabels.length === 0) return null;
				return `${editorLabels.join(', ')}${editorLabels.length === 1 ? ', ed.' : ', eds.'}`;
			})()
		}
	]);

	let scriptureCounts = $state<ScriptureCountRow[]>([]);
	let scriptureCountsLoading = $state(true);
	let scriptureScope = $state<ScriptureIndexScope>('volume');
	let refsOpen = $state(false);
	let refsOpenSeededForBookId: string | null = null;

	$effect(() => {
		const p = data.scriptureCountsPromise;
		scriptureCountsLoading = true;
		void p
			.then((rows) => {
				scriptureCounts = rows;
			})
			.catch(() => {
				scriptureCounts = [];
			})
			.finally(() => {
				scriptureCountsLoading = false;
			});
	});

	const volumeRefTotal = $derived(
		aggregateScriptureCounts(scriptureCounts, new Set([data.book.id])).total
	);

	let addOpen = $state(false);
	let batchFormDirty = $state(false);
	let confirmedBatchDiscard = $state(false);
	let batchDiscardOpen = $state(false);
	let pendingBatchNav = $state<URL | null>(null);
	let scriptureAddFormEl = $state<HTMLElement | null>(null);
	let editingId = $state<string | null>(null);
	let editingRef = $state<ScriptureIndexRefRow | null>(null);
	let pendingDeleteId = $state<string | null>(null);
	let confirmDeleteOpen = $state(false);

	let dialogOpen = $state(false);
	let dialogBook = $state<string | null>(null);
	let dialogTally = $state<BibleBookTally | null>(null);
	let dialogHighlightId = $state<string | null>(null);
	/** `undefined` = auto first chapter; `null` = whole-book chip; number = chapter. */
	let dialogInitialChapter = $state<number | null | undefined>(undefined);
	let ScriptureIndexDialogCmp = $state<typeof import('#lib/components/scripture-index-dialog.svelte').default | null>(null);

	async function ensureScriptureDialog() {
		if (ScriptureIndexDialogCmp) return;
		const m = await import('#lib/components/scripture-index-dialog.svelte');
		ScriptureIndexDialogCmp = m.default;
	}

	function openScriptureBook(bibleBook: string, tally: BibleBookTally) {
		dialogBook = bibleBook;
		dialogTally = tally;
		dialogHighlightId = null;
		dialogInitialChapter = undefined;
		void ensureScriptureDialog().then(() => {
			dialogOpen = true;
		});
	}

	let scriptureRefsBookId: string | null = null;
	$effect(() => {
		const id = data.book.id;
		if (scriptureRefsBookId !== id) {
			scriptureRefsBookId = id;
			refsOpenSeededForBookId = null;
			refsOpen = false;
			scriptureScope = 'volume';
			dialogOpen = false;
			dialogBook = null;
			editingId = null;
			editingRef = null;
		}
	});

	$effect(() => {
		if (scriptureCountsLoading) return;
		const id = data.book.id;
		if (scriptureRefsBookId !== id) return;
		if (refsOpenSeededForBookId === id) return;
		refsOpenSeededForBookId = id;
		if (volumeRefTotal === 0 || addOpen) refsOpen = true;
	});

	$effect(() => {
		if (addOpen) refsOpen = true;
	});

	$effect(() => {
		if (!addOpen) {
			batchFormDirty = false;
			confirmedBatchDiscard = false;
		}
	});

	beforeNavigate(({ cancel, to, type, shallow }) => {
		// Kit 3: shallow goto (URL-only updates) now fires nav hooks; never treat it as leaving.
		if (shallow) return;
		if (!addOpen || !batchFormDirty || confirmedBatchDiscard) return;
		if (type === 'leave') return;
		if (!to) return;
		if (
			to.url.pathname === page.url.pathname &&
			to.url.search === page.url.search
		) {
			return;
		}
		cancel();
		pendingBatchNav = to.url;
		batchDiscardOpen = true;
	});

	function discardBatchAndGo() {
		confirmedBatchDiscard = true;
		batchDiscardOpen = false;
		const next = pendingBatchNav;
		pendingBatchNav = null;
		if (next) goto(next);
	}

	$effect(() => {
		if (!browser || !addOpen) return;
		queueMicrotask(() => {
			requestAnimationFrame(() => {
				scriptureAddFormEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
			});
		});
	});

	// Hash-driven deep-link: #ref-<uuid> → open dialog on that book/chapter.
	const UUID_HASH_RE = /^#ref-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
	$effect(() => {
		if (!browser) return;
		const m = page.url.hash.match(UUID_HASH_RE);
		if (!m) return;
		const id = m[1]!;
		const bookId = data.book.id;
		refsOpen = true;
		void (async () => {
			await ensureScriptureDialog();
			const scope: ScriptureIndexScope = setVolumeBooks.length > 1 ? 'set' : 'volume';
			const res = await fetch(
				`/library/books/${bookId}/scripture-refs.json?locate=${encodeURIComponent(id)}&scope=${scope}`
			);
			if (!res.ok) return;
			const body = (await res.json()) as {
				locate: {
					id: string;
					book_id: string;
					bible_book: string;
					chapter_start: number | null;
				};
				rows: ScriptureIndexRefRow[];
			};
			// A sibling-volume ref is invisible under "This volume".
			const locatedOffVolume = body.locate.book_id !== bookId;
			scriptureScope = locatedOffVolume ? 'set' : scope;
			const scopeIds =
				scriptureScope === 'set'
					? new Set(setVolumeBooks.map((v) => v.bookId))
					: new Set([bookId]);
			const tallies = aggregateScriptureCounts(scriptureCounts, scopeIds);
			const tally =
				tallies.books.find((b) => b.bible_book === body.locate.bible_book) ?? {
					bible_book: body.locate.bible_book,
					count: body.rows.length,
					chapters: [
						{
							chapter: body.locate.chapter_start,
							count: body.rows.length
						}
					]
				};
			dialogBook = body.locate.bible_book;
			dialogTally = tally;
			dialogInitialChapter = body.locate.chapter_start;
			dialogHighlightId = body.locate.id;
			dialogOpen = true;
		})();
	});

	// Counts often land after the hash fetch. Upgrade the open tally without
	// resetting the chapter the deep link already chose.
	$effect(() => {
		if (!dialogOpen || !dialogBook) return;
		const scopeIds =
			scriptureScope === 'set'
				? new Set(setVolumeBooks.map((v) => v.bookId))
				: new Set([data.book.id]);
		const found = aggregateScriptureCounts(scriptureCounts, scopeIds).books.find(
			(b) => b.bible_book === dialogBook
		);
		if (found && found.count > 0) dialogTally = found;
	});

	const formMessage = $derived.by(() => {
		const f = form as { kind?: string; message?: string; refId?: string } | null;
		if (!f) return null;
		if (
			f.kind === 'createScriptureRef' ||
			f.kind === 'createScriptureRefsBatch' ||
			f.kind === 'updateScriptureRef' ||
			f.kind === 'softDeleteScriptureRef' ||
			f.kind === 'extractScriptureRefs'
		) {
			return f;
		}
		return null;
	});

	let editLoadError = $state(false);

	function startEdit(id: string) {
		editingId = id;
		editingRef = null;
		editLoadError = false;
		addOpen = false;
		refsOpen = true;
		dialogOpen = false;
		void fetch(
			`/library/books/${data.book.id}/scripture-refs.json?locate=${encodeURIComponent(id)}&scope=${scriptureScope}`
		)
			.then(async (res) => {
				if (!res.ok) throw new Error(`HTTP ${res.status}`);
				const body = (await res.json()) as { rows: ScriptureIndexRefRow[] };
				const row = body.rows.find((r) => r.id === id) ?? null;
				if (!row) throw new Error('Reference not found.');
				editingRef = row;
			})
			.catch(() => {
				editingRef = null;
				editLoadError = true;
			});
	}

	function cancelEdit() {
		editingId = null;
		editingRef = null;
		editLoadError = false;
	}

	async function onCreatedBatch(_refIds: string[]) {
		addOpen = false;
		await invalidateBook();
	}

	async function onUpdated(_refId: string) {
		editingId = null;
		editingRef = null;
		await invalidateBook();
	}

	function requestDelete(id: string) {
		pendingDeleteId = id;
		confirmDeleteOpen = true;
	}

	let deleteRefPending = $state(false);
	let deleteFormEl = $state<HTMLFormElement | null>(null);
	let deleteIdField = $state<HTMLInputElement | null>(null);

	function confirmDelete() {
		if (!pendingDeleteId || !deleteFormEl || !deleteIdField) return;
		deleteIdField.value = pendingDeleteId;
		deleteFormEl.requestSubmit();
	}

	const deleteRefEnhance: SubmitFunction = () => {
		deleteRefPending = true;
		return async ({ result }) => {
			deleteRefPending = false;
			confirmDeleteOpen = false;
			pendingDeleteId = null;
			dialogOpen = false;
			await invalidateBook();
			if (result.type !== 'success') {
				/* reload restores */
			}
		};
	};

	// -------------------------------------------------------------------------
	// Topics section
	// -------------------------------------------------------------------------
	let topicAddOpen = $state(false);
	let editingTopicId = $state<string | null>(null);
	let topicPendingDeleteId = $state<string | null>(null);
	let topicConfirmDeleteOpen = $state(false);
	let topicDeletePending = $state(false);
	let topicDeleteFormEl = $state<HTMLFormElement | null>(null);
	let topicDeleteIdField = $state<HTMLInputElement | null>(null);

	let topics = $state<BookTopicRow[]>([]);
	$effect(() => {
		void data.bookTopicsPromise.then((t) => {
			if (notesFocused || notesEditing) {
				pendingTopics = t;
				return;
			}
			topics = t;
		});
	});

	const showSectionPeeks = $derived(
		volumeRefTotal > 0 ||
			bibleCoverageCount > 0 ||
			ancientCoverageCount > 0 ||
			topics.length > 0
	);

	function jumpToSection(elementId: string, opts?: { openRefs?: boolean }) {
		if (!browser) return;
		if (opts?.openRefs) refsOpen = true;
		requestAnimationFrame(() => {
			document.getElementById(elementId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		});
	}

	let topicCounts = $state<TopicCount[]>([]);
	let ancientTexts = $state<AncientTextRow[]>([]);

	async function ensureTopicCounts() {
		if (topicCounts.length > 0) return;
		const res = await fetch(LIBRARY_TOPIC_COUNTS_JSON);
		if (!res.ok) return;
		const body = (await res.json()) as { topicCounts?: TopicCount[] };
		topicCounts = body.topicCounts ?? [];
	}

	async function ensureAncientTexts() {
		if (ancientTexts.length > 0) return;
		const res = await fetch(LIBRARY_ANCIENT_TEXTS_JSON);
		if (!res.ok) return;
		const body = (await res.json()) as { ancientTexts?: AncientTextRow[] };
		ancientTexts = body.ancientTexts ?? [];
	}

	function startEditTopic(id: string) {
		editingTopicId = id;
		topicAddOpen = false;
	}
	function cancelEditTopic() {
		editingTopicId = null;
	}
	async function onTopicCreated() {
		topicAddOpen = false;
		await invalidateBook();
	}
	async function onTopicUpdated() {
		editingTopicId = null;
		await invalidateBook();
	}
	function requestDeleteTopic(id: string) {
		topicPendingDeleteId = id;
		topicConfirmDeleteOpen = true;
	}
	function confirmDeleteTopic() {
		if (!topicPendingDeleteId || !topicDeleteFormEl || !topicDeleteIdField) return;
		topicDeleteIdField.value = topicPendingDeleteId;
		topicDeleteFormEl.requestSubmit();
	}
	const deleteTopicEnhance: SubmitFunction = () => {
		topicDeletePending = true;
		const removingId = topicPendingDeleteId;
		if (removingId) topics = topics.filter((t) => t.id !== removingId);
		return async () => {
			topicDeletePending = false;
			topicConfirmDeleteOpen = false;
			topicPendingDeleteId = null;
			await invalidateBook();
		};
	};

	const topicFormMessage = $derived.by(() => {
		const f = form as { kind?: string; message?: string; topicId?: string } | null;
		if (!f) return null;
		if (
			f.kind === 'createBookTopicsBatch' ||
			f.kind === 'updateBookTopic' ||
			f.kind === 'softDeleteBookTopic'
		) {
			return f;
		}
		return null;
	});

	type ScriptureReferenceFormType = Awaited<
		typeof import('#lib/components/scripture-reference-form.svelte')
	>['default'];
	type BookTopicFormType = Awaited<typeof import('#lib/components/book-topic-form.svelte')>['default'];
	type BookBibleCoverageEditorType = Awaited<
		typeof import('#lib/components/book-bible-coverage-editor.svelte')
	>['default'];
	type BookAncientCoverageEditorType = Awaited<
		typeof import('#lib/components/book-ancient-coverage-editor.svelte')
	>['default'];

	let ScriptureReferenceFormCmp = $state<ScriptureReferenceFormType | null>(null);
	let BookTopicFormCmp = $state<BookTopicFormType | null>(null);
	let BookBibleCoverageEditorCmp = $state<BookBibleCoverageEditorType | null>(null);
	let BookAncientCoverageEditorCmp = $state<BookAncientCoverageEditorType | null>(null);
	/** Constructors loaded but not yet mounted (notes were focused during import). */
	let loadedBibleCoverageCmp: BookBibleCoverageEditorType | null = null;
	let loadedAncientCoverageCmp: BookAncientCoverageEditorType | null = null;

	async function ensureCoverageEditors() {
		if (!browser) return;
		if (BookBibleCoverageEditorCmp === null && loadedBibleCoverageCmp === null) {
			const m = await import('#lib/components/book-bible-coverage-editor.svelte');
			loadedBibleCoverageCmp = m.default;
		}
		void ensureAncientTexts();
		if (BookAncientCoverageEditorCmp === null && loadedAncientCoverageCmp === null) {
			const m = await import('#lib/components/book-ancient-coverage-editor.svelte');
			loadedAncientCoverageCmp = m.default;
		}
		if (notesFocused || notesEditing) {
			coverageImportWanted = true;
			return;
		}
		if (loadedBibleCoverageCmp && BookBibleCoverageEditorCmp === null) {
			BookBibleCoverageEditorCmp = loadedBibleCoverageCmp;
		}
		if (loadedAncientCoverageCmp && BookAncientCoverageEditorCmp === null) {
			BookAncientCoverageEditorCmp = loadedAncientCoverageCmp;
		}
	}

	$effect(() => {
		if (!browser) return;
		if ((addOpen || editingId !== null) && ScriptureReferenceFormCmp === null) {
			void import('#lib/components/scripture-reference-form.svelte').then((m) => {
				ScriptureReferenceFormCmp = m.default;
			});
		}
	});

	$effect(() => {
		if (!browser) return;
		if ((topicAddOpen || editingTopicId !== null) && BookTopicFormCmp === null) {
			void ensureTopicCounts();
			void import('#lib/components/book-topic-form.svelte').then((m) => {
				BookTopicFormCmp = m.default;
			});
		}
	});

	onMount(() => {
		void ensureCoverageEditors();
	});
</script>

{#snippet copyDraftButtons(showLabel = true)}
	<div class="flex flex-col gap-1.5">
		<div class="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 sm:flex-nowrap">
			{#if showLabel}
				<div class="flex shrink-0 items-center gap-1.5 text-muted-foreground">
					<Quote class="size-3.5" aria-hidden="true" />
					<span class="text-[11px] font-semibold uppercase tracking-wider text-foreground/80"
						>Cite</span
					>
				</div>
			{/if}
			<div class="flex shrink-0 items-center gap-1.5">
				<Label for="citation-page" class="text-[11px] text-muted-foreground">Page</Label>
				<Input
					id="citation-page"
					type="text"
					inputmode="numeric"
					placeholder="[page]"
					bind:value={citationPage}
					class="h-7 w-14 font-mono text-sm tabular-nums"
					autocomplete="off"
				/>
			</div>
			<div
				class="flex min-w-0 flex-1 basis-full overflow-hidden rounded-md border border-border bg-background sm:basis-auto"
				role="group"
				aria-label="Copy citation"
			>
				<Button
					type="button"
					variant="ghost"
					size="sm"
					class="h-7 min-w-0 flex-1 gap-1 rounded-none border-0 px-2 text-xs font-medium hover:bg-muted sm:text-[0.8rem]"
					disabled={!citationFootnote.plain}
					onclick={() => void copyTurabian('footnote')}
				>
					<Copy class="size-3.5 shrink-0 text-muted-foreground" />
					<span class="truncate">Footnote</span>
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="sm"
					class="h-7 min-w-0 flex-1 gap-1 rounded-none border-0 border-l border-border px-2 text-xs font-medium hover:bg-muted sm:text-[0.8rem]"
					disabled={!citationShort.plain}
					onclick={() => void copyTurabian('short')}
				>
					<Copy class="size-3.5 shrink-0 text-muted-foreground" />
					<span class="truncate">Short form</span>
				</Button>
				<Button
					type="button"
					variant="ghost"
					size="sm"
					class="h-7 min-w-0 flex-1 gap-1 rounded-none border-0 border-l border-border px-2 text-xs font-medium hover:bg-muted sm:text-[0.8rem]"
					disabled={!citationBibliography.plain}
					onclick={() => void copyTurabian('bibliography')}
				>
					<Copy class="size-3.5 shrink-0 text-muted-foreground" />
					<span class="truncate">Bibliography</span>
				</Button>
			</div>
			{#if citationCanCiteSet}
				<label
					class="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
				>
					<input
						type="checkbox"
						class="size-3.5 shrink-0 rounded border-border accent-foreground"
						bind:checked={citationCiteSet}
						aria-label={`Cite set (${data.book.total_volumes} vols.) in bibliography`}
					/>
					<span class="whitespace-nowrap">Set ({data.book.total_volumes} vols.)</span>
				</label>
			{/if}
		</div>
		{#if citationIncompleteHint}
			<p class="text-xs text-amber-800 dark:text-amber-300">{citationIncompleteHint}</p>
		{/if}
	</div>
{/snippet}

{#snippet bookEyebrow()}
	{#if data.book.work_type !== 'monograph'}
		<span class="text-xs uppercase tracking-wide text-muted-foreground">
			{WORK_TYPE_LABELS[data.book.work_type].split(' (')[0]}
			{#if essays.length > 0}
				· {essays.length} {essays.length === 1 ? 'article' : 'articles'}
			{/if}
		</span>
	{/if}
	{#if data.book.needs_review}
		<span
			class="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-800 dark:text-amber-200"
		>
			<AlertCircle class="size-3" /> Needs review
		</span>
	{/if}
{/snippet}

{#snippet bookVolSuffix()}
	{#if data.book.volume_number}
		<span class="text-muted-foreground">, vol. {data.book.volume_number}</span>
	{/if}
{/snippet}

{#snippet bookAuthorsMeta()}
	<div class="space-y-1.5">
		{#if data.book.authors.length > 0}
			<p class="text-sm text-foreground">
				{#each data.book.authors as a, i (a.person_id + a.role)}
					<span>
						{#if data.isOwner}
							<button
								type="button"
								class="text-muted-foreground underline underline-offset-2 hover:text-foreground"
								onclick={() => openPersonEdit(a.person_id)}
							>
								{a.person_label}
							</button>
						{:else}
							<a
								href={`/library?author_id=${encodeURIComponent(a.person_id)}`}
								class="text-muted-foreground underline underline-offset-2 hover:text-foreground"
							>
								{a.person_label}
							</a>
						{/if}
						{#if a.role !== 'author'}
							<span class="text-muted-foreground">({AUTHOR_ROLE_LABELS[a.role]})</span>
						{/if}
					</span>{#if i < data.book.authors.length - 1},
					{/if}
				{/each}
			</p>
		{/if}
		{#if data.book.genre}
			<p class="text-xs text-muted-foreground">{data.book.genre}</p>
		{/if}
	</div>
{/snippet}

{#snippet bookDetailActions()}
	<div class="hidden w-max max-w-full md:flex md:flex-wrap md:gap-2">
		<Button variant="outline" href={`/library/books/${data.book.id}/edit`} hotkey="e">
			<Pencil class="size-4" /> <HotkeyLabel label="Edit" mnemonic="e" />
		</Button>
		<Button variant="outline" href={`/library/books/${data.book.id}/edit?ol=1`} class="gap-2">
			<ScanBarcode class="size-4" /> Refresh from ISBN
		</Button>
		<Button
			type="button"
			variant="outline"
			class="text-destructive hover:text-destructive"
			disabled={deletePending}
			onclick={() => (confirmDeleteBookOpen = true)}
		>
			<Trash2 class="size-4" />
			{deletePending ? 'Deleting…' : 'Delete'}
		</Button>
		<Button
			type="button"
			variant="outline"
			size="icon"
			onclick={() => (bookActionsSheetOpen = true)}
			aria-label="More book actions"
		>
			<MoreHorizontal class="size-4" />
		</Button>
	</div>
	<div class="flex items-stretch gap-2 md:hidden">
		<Button
			variant="outline"
			href={`/library/books/${data.book.id}/edit`}
			hotkey="e"
			class="min-h-11 flex-1"
		>
			<Pencil class="size-4" /> <HotkeyLabel label="Edit" mnemonic="e" />
		</Button>
		<Button
			type="button"
			variant="outline"
			size="icon"
			class="size-11 shrink-0"
			onclick={() => (bookActionsSheetOpen = true)}
			aria-label="More book actions"
		>
			<MoreHorizontal class="size-5" />
		</Button>
	</div>
{/snippet}

{#snippet readingStatusCard()}
	<div class="rounded-lg border border-border/70 bg-card p-3.5 text-card-foreground">
		<div class="text-xs font-medium uppercase tracking-wide text-muted-foreground">
			Reading status
		</div>
		<form
			method="POST"
			action="?/updateReadingStatus"
			use:enhance={statusSubmit}
			class="mt-1.5"
		>
			<input type="hidden" name="id" value={data.book.id} />
			<select
				name="reading_status"
				value={effectiveStatus}
				onchange={(e) => (e.currentTarget.form as HTMLFormElement | null)?.requestSubmit()}
				class={`w-full rounded-md border bg-background px-2 py-1.5 text-sm ${statusToneClasses(effectiveStatus)}`}
				aria-label="Reading status"
			>
				{#each READING_STATUSES as s (s)}
					<option value={s}>{READING_STATUS_LABELS[s]}</option>
				{/each}
			</select>
		</form>

		{#if data.isOwner}
			<div class="mt-3.5 space-y-3.5">
				<div>
					<div class="text-xs font-medium uppercase tracking-wide text-muted-foreground">
						Library
					</div>
					<form
						method="POST"
						action="?/updateBookPersonalFields"
						use:enhance={ownedSubmit}
						bind:this={ownedFormEl}
						class="hidden"
					>
						<input type="hidden" name="id" value={data.book.id} />
						<input type="hidden" name="owned" value="" bind:this={ownedHiddenEl} />
					</form>
					<label class="mt-1.5 flex items-center gap-2">
						<input
							type="checkbox"
							class="size-4"
							checked={effectiveOwned}
							onchange={(e) => submitOwned(e.currentTarget.checked)}
						/>
						<span class="text-sm">In physical library</span>
					</label>
					{#if !effectiveOwned}
						<p class="mt-1 text-xs text-muted-foreground">
							Research stub — hidden from list/search unless Include unowned.
						</p>
					{/if}
				</div>

				<div>
					<div class="text-xs font-medium uppercase tracking-wide text-muted-foreground">
						Rating
					</div>
					<form
						method="POST"
						action="?/updateBookPersonalFields"
						use:enhance={ratingSubmit}
						bind:this={ratingFormEl}
						class="mt-1.5"
					>
						<input type="hidden" name="id" value={data.book.id} />
						<input type="hidden" name="rating" value="" bind:this={ratingHiddenEl} />
					</form>
					<BookRatingScale
						id={`book-rating-${data.book.id}`}
						name="rating-ui"
						value={effectiveRating}
						onchange={submitRating}
					/>
				</div>

				<div>
					<Label
						for={`book-notes-${data.book.id}`}
						class="text-xs font-medium uppercase tracking-wide text-muted-foreground"
					>
						Personal notes
					</Label>
					<form
						method="POST"
						action="?/updateBookPersonalFields"
						use:enhance={notesSubmit}
						class="mt-1.5 flex flex-col gap-2"
					>
						<input type="hidden" name="id" value={data.book.id} />
						<textarea
							id={`book-notes-${data.book.id}`}
							name="personal_notes"
							bind:this={notesTextareaEl}
							bind:value={notesDraft}
							rows={4}
							onfocus={onNotesFocus}
							onblur={onNotesBlur}
							class="flex min-h-24 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
							placeholder="Thoughts, sermon hooks, disagreements…"
						></textarea>
						<div class="flex items-center justify-end gap-2">
							{#if notesDirty}
								<span class="mr-auto text-xs text-muted-foreground">Unsaved</span>
							{/if}
							<Button
								type="submit"
								size="sm"
								hotkey="s"
								disabled={!notesDirty || notesPending}
								label={notesPending ? 'Saving…' : 'Save notes'}
							/>
						</div>
					</form>
				</div>
			</div>
		{:else if effectiveRating != null}
			<p class="mt-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Rating</p>
			<p class="text-lg font-semibold">{effectiveRating} / 5</p>
		{/if}
	</div>
{/snippet}

<svelte:head>
	<title>{data.book.title ?? '(untitled)'} — Library — ppp</title>
</svelte:head>

<div class="mx-auto max-w-4xl px-4 py-6 md:px-6 md:py-8">
	<PageHeader
		back={{ href: '/library', label: 'Library' }}
		title={bookTitleLabel}
		titlePlaceholder={bookTitleIsPlaceholder}
		subtitle={data.book.subtitle?.trim() ? data.book.subtitle : undefined}
		titleAfter={bookVolSuffix}
		eyebrow={showBookEyebrow ? bookEyebrow : undefined}
		meta={data.book.authors.length > 0 || data.book.genre ? bookAuthorsMeta : undefined}
		actions={bookDetailActions}
	/>

	{#if bookGuidance}
		<section
			class="mt-3 rounded-lg border border-border/70 bg-card px-3 py-2 text-sm text-card-foreground"
			aria-label="Citation guidance"
		>
			<div class="flex flex-wrap items-center gap-2">
				<span class="text-xs font-medium text-muted-foreground">For new papers:</span>
				<CitationGuidanceBadge guidance={bookGuidance} />
				{#if data.isOwner}
					<button
						type="button"
						class="-my-2 ml-auto inline-flex min-h-11 items-center px-2 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground md:min-h-8"
						onclick={() => (bookGuidanceSheetOpen = true)}
						aria-label="Edit citation guidance"
					>
						Edit
					</button>
				{/if}
			</div>
			{#if bookGuidanceNote}
				<p class="mt-1 text-sm text-muted-foreground">{bookGuidanceNote}</p>
			{/if}
		</section>
	{/if}

	{#if data.isOwner}
		<CitationGuidanceSheet
			bind:open={bookGuidanceSheetOpen}
			target="book"
			id={data.book.id}
			subject={bookTitleLabel}
			guidance={bookGuidance}
			note={bookGuidanceNote}
			onSaved={onCitationGuidanceSaved}
		/>
	{/if}

	<BookLoanCard
		loans={data.loans}
		isOwner={data.isOwner}
		bookId={data.book.id}
		bookTitle={data.book.title ?? 'This book'}
		owned={data.book.owned}
		copyCount={data.book.copy_count}
		borrowedTo={data.book.borrowed_to}
		bind:checkoutOpen={loanCheckoutOpen}
		{form}
	/>

	{#if data.isOwner}
		<PersonEditDialog
			bind:open={personEditOpen}
			person={personEditTarget}
			people={catalogPeople}
			actionPath="?/updatePerson"
			onSaved={onPersonEdited}
		/>
	{/if}

	<Sheet.Root bind:open={bookActionsSheetOpen}>
		<Sheet.Content side="bottom" class="gap-0 p-0">
			<Sheet.Header class="border-b border-border px-4 pb-3 pt-2 text-left">
				<Sheet.Title class="text-base">Book actions</Sheet.Title>
			</Sheet.Header>
			<div class="flex flex-col gap-2 p-4">
				{#if canCheckOut}
					<Button
						type="button"
						variant="outline"
						class="h-11 w-full justify-center"
						onclick={() => {
							bookActionsSheetOpen = false;
							loanCheckoutOpen = true;
						}}
					>
						Check out
					</Button>
				{/if}
				<Button
					variant="outline"
					class="h-11 w-full justify-center gap-2"
					href={`/library/books/${data.book.id}/edit?ol=1`}
					onclick={() => (bookActionsSheetOpen = false)}
				>
					<ScanBarcode class="size-4" /> Refresh from ISBN
				</Button>
				{#if data.isOwner}
					<Button
						type="button"
						variant="outline"
						class="h-11 w-full justify-center gap-2"
						onclick={() => {
							bookActionsSheetOpen = false;
							bookGuidanceSheetOpen = true;
						}}
					>
						<Tag class="size-4" /> Citation guidance…
					</Button>
				{/if}
				<Button
					type="button"
					variant="outline"
					class="h-11 w-full text-destructive hover:text-destructive"
					disabled={deletePending}
					onclick={() => {
						bookActionsSheetOpen = false;
						confirmDeleteBookOpen = true;
					}}
				>
					<Trash2 class="size-4" />
					{deletePending ? 'Deleting…' : 'Delete'}
				</Button>
			</div>
		</Sheet.Content>
	</Sheet.Root>

	<details
		class="mt-4 rounded-lg border border-border bg-card text-card-foreground md:hidden"
		aria-label="Copy citations for drafts"
	>
		<summary
			class="flex cursor-pointer list-none items-center gap-1.5 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-foreground/80 [&::-webkit-details-marker]:hidden"
		>
			<Quote class="size-3.5 text-muted-foreground" aria-hidden="true" />
			Cite
		</summary>
		<div class="border-t border-border px-3 pb-2 pt-2">
			{@render copyDraftButtons(false)}
		</div>
	</details>

	<section
		class="mt-4 hidden rounded-lg border border-border bg-card px-3 py-2 text-card-foreground md:block"
		aria-label="Copy citations for drafts"
	>
		{@render copyDraftButtons(true)}
	</section>

	{#await data.studyUsePromise then studyUse}
		{#if studyUse.links.length > 0 || studyUse.hitRates.length > 0}
			<section class="mt-4" aria-labelledby="used-in-heading">
				<h2 id="used-in-heading" class="text-sm font-semibold">Used in</h2>
				{#if studyUse.hitRates.length > 0}
					<p class="mt-1 text-xs text-muted-foreground">
						Hit rate
						{#each studyUse.hitRates as rate (rate.bibleBook)}
							<span class="ml-2 font-medium text-foreground" title="Consulted or cited since this book was acquired">
								{rate.bibleBook} {formatHitRate(rate)}
							</span>
						{/each}
					</p>
				{/if}
				{#if studyUse.links.length > 0}
					<ul class="mt-2 space-y-1">
						{#each studyUse.links as link (`${link.kind}-${link.id}`)}
							<li class="flex items-baseline justify-between gap-3 text-sm">
								<a href={link.href} class="min-w-0 truncate underline-offset-2 hover:underline">
									{link.label}
								</a>
								<span class="shrink-0 text-xs text-muted-foreground">
									{link.kind === 'sermon' ? 'Sermon' : 'Paper'} · {STUDY_USAGE_LABELS[link.usage]}
								</span>
							</li>
						{/each}
					</ul>
				{/if}
			</section>
		{/if}
	{/await}

	{#if data.book.needs_review_note}
		<p class="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-800 dark:text-amber-200">
			<strong class="font-semibold">Review note:</strong> {data.book.needs_review_note}
		</p>
	{/if}

	<div class="mt-4 grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_17.5rem]">
		<div class="min-w-0 space-y-5">
			<dl
				class="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1 text-sm leading-snug sm:grid-cols-[6.5rem_1fr]"
			>
				<dt class="text-xs font-medium text-muted-foreground">Publication</dt>
				<dd class="min-w-0 text-foreground">{fmtYearChunk() || '—'}</dd>

				{#if data.book.edition}
					<dt class="text-xs font-medium text-muted-foreground">Edition</dt>
					<dd class="min-w-0 text-foreground">{data.book.edition}</dd>
				{/if}

				{#if data.book.copy_count > 1}
					<dt class="text-xs font-medium text-muted-foreground">Copies</dt>
					<dd class="min-w-0 text-foreground">{data.book.copy_count}</dd>
				{/if}

				{#if data.book.total_volumes}
					<dt class="text-xs font-medium text-muted-foreground">Total volumes</dt>
					<dd class="min-w-0 text-foreground">{data.book.total_volumes}</dd>
				{/if}

				{#if data.book.original_year || data.book.reprint_year || data.book.reprint_publisher || data.book.reprint_location}
					<dt class="text-xs font-medium text-muted-foreground">Reprint</dt>
					<dd class="min-w-0 text-foreground">
						{#if data.book.original_year}orig. {data.book.original_year}; {/if}
						{[data.book.reprint_location, data.book.reprint_publisher, data.book.reprint_year]
							.filter((s): s is string | number => s != null && String(s).length > 0)
							.join(', ')}
					</dd>
				{/if}

				{#if data.book.page_count}
					<dt class="text-xs font-medium text-muted-foreground">Pages</dt>
					<dd class="min-w-0 text-foreground">{data.book.page_count}</dd>
				{/if}

				{#if data.book.series_name}
					<dt class="text-xs font-medium text-muted-foreground">Series</dt>
					<dd class="min-w-0 text-foreground">
						{#if data.book.series_id}
							<a
								href={`/library?series_id=${encodeURIComponent(data.book.series_id)}`}
								class="text-muted-foreground underline underline-offset-2 hover:text-foreground"
							>
								{data.book.series_abbreviation
									? `${data.book.series_abbreviation} — ${data.book.series_name}`
									: data.book.series_name}
							</a>
						{:else}
							{data.book.series_abbreviation
								? `${data.book.series_abbreviation} — ${data.book.series_name}`
								: data.book.series_name}
						{/if}
					</dd>
				{/if}

				<dt class="text-xs font-medium text-muted-foreground">Language</dt>
				<dd class="min-w-0 text-foreground">{LANGUAGE_LABELS[data.book.language]}</dd>

				{#if data.book.isbn}
					<dt class="text-xs font-medium text-muted-foreground">ISBN</dt>
					<dd class="min-w-0 font-mono text-xs text-foreground">{data.book.isbn}</dd>
				{/if}
				{#if data.book.barcode}
					<dt class="text-xs font-medium text-muted-foreground">Barcode</dt>
					<dd class="min-w-0 font-mono text-xs text-foreground">{data.book.barcode}</dd>
				{/if}
				{#if data.book.shelving_location}
					<dt class="text-xs font-medium text-muted-foreground">Shelf</dt>
					<dd class="min-w-0 text-foreground">{data.book.shelving_location}</dd>
				{/if}
			</dl>

			{#if showOnTheShelf}
				<div class="space-y-3 border-t border-border/40 pt-4">
					<p class="text-xs font-medium text-muted-foreground">On the shelf</p>
					{#if seriesSiblings.length > 0}
						<div>
							<p class="text-xs text-muted-foreground">
								In this series
								<span class="text-muted-foreground/80">({seriesSiblings.length})</span>
							</p>
							<ul class="mt-1 space-y-0.5 text-sm">
								{#each seriesSiblings as sib (sib.id)}
									<li>
										<a
											href={`/library/books/${sib.id}`}
											class="text-muted-foreground underline underline-offset-2 hover:text-foreground"
										>
											{siblingBookLabel(sib)}
										</a>
										{#if sib.year}
											<span class="text-muted-foreground/80"> ({sib.year})</span>
										{/if}
									</li>
								{/each}
							</ul>
						</div>
					{/if}
					{#if alsoByAuthor.books.length > 0}
						<div>
							<p class="text-xs text-muted-foreground">
								{#if alsoByAuthorLabel}
									Also by {alsoByAuthorLabel}
								{:else}
									Also by this author
								{/if}
							</p>
							<ul class="mt-1 space-y-0.5 text-sm">
								{#each alsoByAuthor.books as row (row.id)}
									<li>
										<a
											href={`/library/books/${row.id}`}
											class="text-muted-foreground underline underline-offset-2 hover:text-foreground"
										>
											{row.title?.trim() || '(untitled)'}
										</a>
										{#if row.year}
											<span class="text-muted-foreground/80"> ({row.year})</span>
										{/if}
									</li>
								{/each}
							</ul>
							{#if alsoByAuthor.hasMore && alsoByAuthor.primaryPersonId}
								<p class="mt-1 text-sm">
									<a
										href={`/library?author_id=${encodeURIComponent(alsoByAuthor.primaryPersonId)}`}
										class="text-muted-foreground underline underline-offset-2 hover:text-foreground"
									>
										See all
									</a>
								</p>
							{/if}
						</div>
					{/if}
				</div>
			{/if}

			{#if showSectionPeeks}
				<div class="flex flex-wrap gap-x-3 gap-y-1 text-sm">
					{#if volumeRefTotal > 0}
						<button
							type="button"
							class="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
							onclick={() => jumpToSection('scripture-refs-heading', { openRefs: true })}
						>
							Scripture · {volumeRefTotal.toLocaleString()}
						</button>
					{/if}
					{#if bibleCoverageCount > 0}
						<button
							type="button"
							class="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
							onclick={() => jumpToSection('bible-coverage-heading')}
						>
							Bible coverage · {bibleCoverageCount}
						</button>
					{/if}
					{#if ancientCoverageCount > 0}
						<button
							type="button"
							class="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
							onclick={() => jumpToSection('ancient-coverage-heading')}
						>
							Ancient · {ancientCoverageCount}
						</button>
					{/if}
					{#if topics.length > 0}
						<button
							type="button"
							class="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
							onclick={() => jumpToSection('book-topics-heading')}
						>
							Topics · {topics.length}
						</button>
					{/if}
				</div>
			{/if}
		</div>

		<aside class="flex flex-col gap-3">
			{@render readingStatusCard()}

			{#if !data.isOwner && data.book.personal_notes}
				<div class="rounded-lg border border-border/70 bg-card p-3.5 text-card-foreground">
					<div class="text-xs font-medium uppercase tracking-wide text-muted-foreground">
						Personal notes
					</div>
					<p class="mt-1.5 whitespace-pre-wrap text-sm">{data.book.personal_notes}</p>
				</div>
			{/if}
		</aside>
	</div>

	{#if showEssaysSection}
		<BookEssaysEditor
			{essays}
			volumeCitation={citationInput}
			people={catalogPeople}
			personBookCounts={catalogCounts}
			parentBookId={data.book.id}
			isOwner={data.isOwner}
			formMessage={essayFormMessage}
			onSaved={onEssaySaved}
			onCopied={flashCopyToast}
			onCitationGuidanceSaved={onCitationGuidanceSaved}
		/>
	{/if}

	<!-- ------------------------------------------------------------------- -->
	<!-- Outline (TOC — systematics-by-passage)                                -->
	<!-- ------------------------------------------------------------------- -->
	{#if showOutlinePanel}
		<details
			class="mt-10 rounded-lg border border-border bg-card text-card-foreground shadow-sm"
			bind:open={outlineOpen}
		>
			<summary
				class="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 [&::-webkit-details-marker]:hidden"
			>
				<span class="text-lg font-semibold tracking-tight text-foreground">
					Outline
					{#if outlineSections.length > 0}
						<span class="ml-1 text-sm font-normal text-muted-foreground"
							>({outlineSections.length})</span
						>
					{/if}
				</span>
				<ChevronDown
					class={cn(
						'size-4 shrink-0 text-muted-foreground transition-transform duration-200',
						outlineOpen && 'rotate-180'
					)}
					aria-hidden="true"
				/>
			</summary>
			<div class="border-t border-border px-4 pb-4 pt-3">
				<p class="text-xs text-muted-foreground">
					Table of contents page ranges. Joined to scripture-index hits for volume:page
					(section) on passage search.
				</p>
				{#if !outlineAddOpen && !outlinePasteOpen && editingOutlineId == null}
					<div class="mt-3 flex flex-wrap gap-2">
						<Button
							type="button"
							variant="outline"
							size="sm"
							onclick={() => {
								outlinePasteOpen = true;
								outlineAddOpen = false;
								editingOutlineId = null;
							}}
						>
							Paste TSV
						</Button>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onclick={() => {
								outlineAddOpen = true;
								outlinePasteOpen = false;
								editingOutlineId = null;
							}}
						>
							<Plus class="size-4" /> Add section
						</Button>
					</div>
				{/if}
				<div class="mt-3">
				{#if outlineSectionsLoading}
					<p class="text-sm text-muted-foreground">Loading outline…</p>
				{:else if outlineSections.length === 0 && !outlineAddOpen && !outlinePasteOpen}
					<p
						class="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground"
					>
						No outline yet. Paste a TOC (locator, label, pages) or add sections one at a
						time.
					</p>
				{:else}
					<OutlineSectionList
						sections={outlineSections}
						bookId={data.book.id}
						editingId={editingOutlineId}
						formMessage={outlineFormMessage}
						spanFor={outlineSpanFor}
						onEdit={(id) => {
							editingOutlineId = id;
							outlineAddOpen = false;
							outlinePasteOpen = false;
						}}
						onDelete={requestDeleteOutline}
						onSaved={onOutlineSaved}
						onCancel={() => (editingOutlineId = null)}
					/>
				{/if}

				{#if outlinePasteOpen}
					<div class="mt-3">
						<OutlineSectionForm
							bookId={data.book.id}
							mode="paste"
							formMessage={outlineFormMessage}
							onSaved={onOutlineSaved}
							onCancel={() => (outlinePasteOpen = false)}
						/>
					</div>
				{:else if outlineAddOpen}
					<div class="mt-3">
						<OutlineSectionForm
							bookId={data.book.id}
							formMessage={outlineFormMessage}
							onSaved={onOutlineSaved}
							onCancel={() => (outlineAddOpen = false)}
						/>
					</div>
				{/if}
				</div>
			</div>
		</details>
	{/if}

	<!-- ------------------------------------------------------------------- -->
	<!-- Passage sections (curated — above the scripture index)                -->
	<!-- ------------------------------------------------------------------- -->
	<details
		class="mt-10 rounded-lg border border-border bg-card text-card-foreground shadow-sm"
		bind:open={passageOpen}
	>
		<summary
			class="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 [&::-webkit-details-marker]:hidden"
		>
			<span class="text-lg font-semibold tracking-tight text-foreground">
				Passage sections
				{#if passageSections.length > 0}
					<span class="ml-1 text-sm font-normal text-muted-foreground"
						>({passageSections.length})</span
					>
				{/if}
			</span>
			<ChevronDown
				class={cn(
					'size-4 shrink-0 text-muted-foreground transition-transform duration-200',
					passageOpen && 'rotate-180'
				)}
				aria-hidden="true"
			/>
		</summary>
		<div class="border-t border-border px-4 pb-4 pt-3">
			<p class="text-xs text-muted-foreground">
				Hand-curated ranges with pages (e.g. Sermon on the Mount). Surfaces on passage
				search above the scripture index.
			</p>
			{#if !sectionAddOpen && editingSectionId == null}
				<div class="mt-3 flex justify-end">
					<Button
						type="button"
						variant="outline"
						size="sm"
						onclick={() => {
							sectionAddOpen = true;
							editingSectionId = null;
						}}
					>
						<Plus class="size-4" /> Add section
					</Button>
				</div>
			{/if}
			<div class="mt-3">
			{#if passageSectionsLoading}
				<p class="text-sm text-muted-foreground">Loading passage sections…</p>
			{:else if passageSections.length === 0 && !sectionAddOpen}
				<p
					class="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground"
				>
					No passage sections yet. Add one when a monograph treats a passage as a named
					section with its own pages.
				</p>
			{:else}
				<ul class="divide-y divide-border/60 overflow-hidden rounded-lg border border-border/60">
					{#each passageSections as section (section.id)}
						<li
							id={`section-${section.id}`}
							class={cn(
								'px-3 py-2 transition-colors',
								highlightedSectionId === section.id &&
									'bg-amber-500/10 ring-2 ring-amber-500/40 ring-inset'
							)}
						>
							{#if editingSectionId === section.id}
								<PassageSectionForm
									bookId={data.book.id}
									bibleBookNames={data.bibleBookNames}
									existing={section}
									formMessage={sectionFormMessage}
									onSaved={onSectionSaved}
									onCancel={() => (editingSectionId = null)}
								/>
							{:else}
								<div class="flex flex-wrap items-start justify-between gap-2">
									<div class="min-w-0">
										{#if section.label}
											<p class="text-sm font-medium text-foreground">{section.label}</p>
										{/if}
										<p class="text-sm text-muted-foreground">
											<span class="font-medium text-foreground"
												>{formatScriptureRefRangeDisplay(section)}</span
											>
											{#if formatScriptureRefPageSummary(section.page_start, section.page_end)}
												<span class="ml-1.5"
													>{formatScriptureRefPageSummary(
														section.page_start,
														section.page_end
													)}</span
												>
											{/if}
										</p>
									</div>
									<div class="flex shrink-0 gap-1">
										<Button
											type="button"
											variant="ghost"
											size="sm"
											onclick={() => {
												editingSectionId = section.id;
												sectionAddOpen = false;
											}}
										>
											Edit
										</Button>
										<Button
											type="button"
											variant="outline"
											size="sm"
											class="text-destructive"
											onclick={() => requestDeleteSection(section.id)}
										>
											Delete
										</Button>
									</div>
								</div>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}

			{#if sectionAddOpen}
				<div class="mt-3">
					<PassageSectionForm
						bookId={data.book.id}
						bibleBookNames={data.bibleBookNames}
						formMessage={sectionFormMessage}
						onSaved={onSectionSaved}
						onCancel={() => (sectionAddOpen = false)}
					/>
				</div>
			{/if}
			</div>
		</div>
	</details>

	<!-- ------------------------------------------------------------------- -->
	<!-- Scripture references                                                  -->
	<!-- ------------------------------------------------------------------- -->
	<ScriptureIndexSummary
		bookId={data.book.id}
		manageHref={`/library/books/${data.book.id}/scripture`}
		counts={scriptureCounts}
		countsLoading={scriptureCountsLoading}
		setVolumeCount={setVolumeBooks.length}
		bind:open={refsOpen}
		bind:addOpen
		bind:scope={scriptureScope}
		onOpenBook={openScriptureBook}
		onEdit={startEdit}
		onDelete={requestDelete}
	>
		{#if editingId !== null}
			<div class="mt-4 rounded-lg border border-border p-3">
				{#if ScriptureReferenceFormCmp && editingRef}
					<ScriptureReferenceFormCmp
						books={sourcePickerBooks}
						bibleBookNames={data.allBibleBookNames}
						lockedBookId={data.book.id}
						userId={data.userId}
						existingRef={editingRef}
						{formMessage}
						onSaved={onUpdated}
						onCancel={cancelEdit}
					/>
				{:else if editLoadError}
					<div class="flex flex-wrap items-center justify-between gap-2 py-2">
						<p class="text-sm text-destructive">Could not load that reference for editing.</p>
						<Button type="button" variant="outline" size="sm" hotkey="Escape" label="Cancel" onclick={cancelEdit}>
							Cancel
						</Button>
					</div>
				{:else}
					<div class="h-16 w-full animate-pulse rounded-lg bg-muted/40" aria-hidden="true"></div>
				{/if}
			</div>
		{/if}
		{#if addOpen}
			<div id="scripture-add-form" bind:this={scriptureAddFormEl} class="mt-4 scroll-mt-6">
				{#if ScriptureReferenceFormCmp}
					<ScriptureReferenceFormCmp
						books={sourcePickerBooks}
						bibleBookNames={data.allBibleBookNames}
						lockedBookId={data.book.id}
						userId={data.userId}
						{formMessage}
						setVolumes={setVolumeBooks}
						onSavedBatch={onCreatedBatch}
						onBatchDirtyChange={(d) => (batchFormDirty = d)}
						onCancel={() => (addOpen = false)}
					/>
				{:else}
					<div class="h-16 w-full animate-pulse rounded-lg bg-muted/40" aria-hidden="true"></div>
				{/if}
				<div class="mt-2 flex justify-end">
					<Button type="button" variant="ghost" size="sm" onclick={() => (addOpen = false)}>
						Close add form
					</Button>
				</div>
			</div>
		{/if}
	</ScriptureIndexSummary>

	{#if ScriptureIndexDialogCmp && dialogBook}
		<ScriptureIndexDialogCmp
			bind:open={dialogOpen}
			bookId={data.book.id}
			bibleBook={dialogBook}
			bookTally={dialogTally}
			scope={scriptureScope}
			showVolume={scriptureScope === 'set'}
			highlightRefId={dialogHighlightId}
			initialChapter={dialogInitialChapter}
			onEdit={startEdit}
			onDelete={requestDelete}
		/>
	{/if}

	<!-- ------------------------------------------------------------------- -->
	<!-- Bible coverage                                                         -->
	<!-- ------------------------------------------------------------------- -->
	<section class="mt-10" aria-labelledby="bible-coverage-heading">
		<div class="flex items-center justify-between gap-3">
			<h2
				id="bible-coverage-heading"
				class="text-lg font-semibold tracking-tight text-foreground"
			>
				Bible coverage
			</h2>
		</div>
		<p class="mt-1 text-xs text-muted-foreground">
			Which biblical books does this work cover? Tagged books surface on passage search.
		</p>
		<div class="mt-3">
			{#await data.bibleCoveragePromise}
				<div
					class="h-24 animate-pulse rounded-lg border border-border bg-muted/20"
					aria-hidden="true"
				></div>
			{:then bibleCoverage}
				{#if bibleCoverage.length > 0}
					<p class="mb-2 text-sm text-muted-foreground">
						{bibleCoverage.length} book{bibleCoverage.length === 1 ? '' : 's'} tagged
					</p>
				{/if}
				{#if BookBibleCoverageEditorCmp}
					<BookBibleCoverageEditorCmp
						bookId={data.book.id}
						bibleBookNames={data.bibleBookNames}
						covered={bibleCoverage}
					/>
				{:else}
					<div
					class="h-24 animate-pulse rounded-lg border border-border bg-muted/20"
					aria-hidden="true"
					></div>
				{/if}
			{/await}
		</div>
	</section>

	<!-- ------------------------------------------------------------------- -->
	<!-- Ancient-text coverage                                                 -->
	<!-- ------------------------------------------------------------------- -->
	<section class="mt-10" aria-labelledby="ancient-coverage-heading">
		<div class="flex items-center justify-between gap-3">
			<h2
				id="ancient-coverage-heading"
				class="text-lg font-semibold tracking-tight text-foreground"
			>
				Ancient-text coverage
			</h2>
		</div>
		<div class="mt-3">
			{#await data.ancientCoveragePromise}
				<div
					class="h-24 animate-pulse rounded-lg border border-border bg-muted/20"
					aria-hidden="true"
				></div>
			{:then ancientCoverage}
				{#if ancientCoverage.length > 0}
					<p class="mb-2 text-sm text-muted-foreground">
						{ancientCoverage.length} text{ancientCoverage.length === 1 ? '' : 's'} tagged
					</p>
				{/if}
				{#if BookAncientCoverageEditorCmp}
					<BookAncientCoverageEditorCmp
						bookId={data.book.id}
						{ancientTexts}
						coverage={ancientCoverage}
						isOwner={data.isOwner}
					/>
				{:else}
					<div
						class="h-24 animate-pulse rounded-lg border border-border bg-muted/20"
						aria-hidden="true"
					></div>
				{/if}
			{/await}
		</div>
	</section>

	<!-- ------------------------------------------------------------------- -->
	<!-- Topics                                                                -->
	<!-- ------------------------------------------------------------------- -->
	<section class="mt-10" aria-labelledby="book-topics-heading">
		<div class="flex items-center justify-between gap-3">
			<h2 id="book-topics-heading" class="text-lg font-semibold tracking-tight text-foreground">
				Topics
				{#if topics.length > 0}
					<span class="ml-1 text-sm font-normal text-muted-foreground">({topics.length})</span>
				{/if}
			</h2>
			{#if !topicAddOpen}
				<Button
					type="button"
					variant="outline"
					size="sm"
					onclick={() => {
						topicAddOpen = true;
						editingTopicId = null;
					}}
				>
					<Plus class="size-4" /> Add topics
				</Button>
			{/if}
		</div>

		{#if topics.length === 0 && !topicAddOpen}
			<p class="mt-4 rounded-lg border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
				No topics yet. Click <strong class="font-semibold text-foreground">Add</strong> to tag what this book says about a particular topic.
			</p>
		{/if}

		{#if topics.length > 0}
			<ul class="mt-4 flex flex-col gap-3">
				{#each topics as topic (topic.id)}
					<li>
						{#if editingTopicId === topic.id}
							{#if BookTopicFormCmp}
								<BookTopicFormCmp
									books={sourcePickerBooks}
									{topicCounts}
									lockedBookId={data.book.id}
									userId={data.userId}
									existingTopic={topic}
									formMessage={topicFormMessage}
									onSaved={onTopicUpdated}
									onCancel={cancelEditTopic}
								/>
							{:else}
								<div class="h-16 w-full animate-pulse rounded-lg bg-muted/40" aria-hidden="true"></div>
							{/if}
						{:else}
							<article class="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-card p-3 text-card-foreground">
								<div class="flex min-w-0 flex-1 items-start gap-3">
									{#if topic.source_image_signed_url}
										<a
											href={topic.source_image_signed_url}
											target="_blank"
											rel="noopener noreferrer"
											class="shrink-0"
											aria-label="Open page image in a new tab"
										>
											<img
												src={topic.source_image_signed_url}
												alt="Source page"
												class="size-16 rounded-md border border-border object-cover"
												loading="lazy"
											/>
										</a>
									{/if}
									<div class="min-w-0 flex-1">
										<div class="flex flex-wrap items-center gap-2">
											<span class="font-medium text-foreground">{topic.topic}</span>
											<span class="text-sm text-muted-foreground">
												{#if topic.page_end && topic.page_end !== topic.page_start}
													pp. {topic.page_start}&ndash;{topic.page_end}
												{:else}
													p. {topic.page_start}
												{/if}
											</span>
											{#if topic.needs_review}
												<span
													class="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-800 dark:text-amber-200"
												>
													<AlertCircle class="size-3" /> Needs review
												</span>
											{/if}
										</div>
										{#if topic.review_note}
											<p class="mt-1 text-xs text-muted-foreground">{topic.review_note}</p>
										{/if}
									</div>
								</div>
								<div class="flex shrink-0 gap-1">
									<Button
										type="button"
										variant="ghost"
										size="sm"
										onclick={() => startEditTopic(topic.id)}
										aria-label={`Edit topic ${topic.topic}`}
									>
										<Pencil class="size-4" /> Edit
									</Button>
									<Button
										type="button"
										variant="ghost"
										size="sm"
										onclick={() => requestDeleteTopic(topic.id)}
										aria-label={`Delete topic ${topic.topic}`}
										class="text-destructive hover:text-destructive"
									>
										<Trash2 class="size-4" />
									</Button>
								</div>
							</article>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}

		{#if topicAddOpen}
			<div class="mt-4">
				{#if BookTopicFormCmp}
					<BookTopicFormCmp
						books={sourcePickerBooks}
						{topicCounts}
						lockedBookId={data.book.id}
						userId={data.userId}
						formMessage={topicFormMessage}
						onSavedBatch={onTopicCreated}
						onCancel={() => (topicAddOpen = false)}
					/>
				{:else}
					<div class="h-16 w-full animate-pulse rounded-lg bg-muted/40" aria-hidden="true"></div>
				{/if}
			</div>
		{/if}
	</section>
</div>

<!-- Hidden delete form: confirm dialog drives requestSubmit() against this. -->
<form
	method="POST"
	action="?/softDeleteBook"
	use:enhance={deleteEnhance}
	bind:this={bookDeleteFormEl}
	class="hidden"
>
	<input type="hidden" name="id" value={data.book.id} />
</form>

<ConfirmDialog
	bind:open={confirmDeleteBookOpen}
	title="Delete this book?"
	description="This soft-deletes the book. You can restore it from the audit log if needed."
	confirmLabel="Delete"
	cancelLabel="Keep"
	destructive
	pending={deletePending}
	onConfirm={confirmDeleteBook}
/>

<ConfirmDialog
	bind:open={batchDiscardOpen}
	title="Discard unsaved scripture references?"
	description="You have unsaved scripture references in the batch form. Leaving will lose them."
	confirmLabel="Discard"
	cancelLabel="Keep editing"
	destructive
	onConfirm={discardBatchAndGo}
/>

<form
	method="POST"
	action="?/softDeleteBookTopic"
	use:enhance={deleteTopicEnhance}
	bind:this={topicDeleteFormEl}
	class="hidden"
>
	<input type="hidden" name="id" value="" bind:this={topicDeleteIdField} />
</form>

<ConfirmDialog
	bind:open={topicConfirmDeleteOpen}
	title="Delete topic?"
	description="This soft-deletes the row. You can restore it from the audit log if needed."
	confirmLabel="Delete"
	cancelLabel="Keep"
	destructive
	pending={topicDeletePending}
	onConfirm={confirmDeleteTopic}
	onCancel={() => {
		topicPendingDeleteId = null;
	}}
/>

<!-- Hidden delete form: confirm dialog drives requestSubmit() against this. -->
<form
	method="POST"
	action="?/softDeleteScriptureRef"
	use:enhance={deleteRefEnhance}
	bind:this={deleteFormEl}
	class="hidden"
>
	<input type="hidden" name="id" value="" bind:this={deleteIdField} />
</form>

<form
	method="POST"
	action="?/softDeletePassageSection"
	use:enhance={deleteSectionEnhance}
	bind:this={sectionDeleteFormEl}
	class="hidden"
>
	<input type="hidden" name="section_id" value="" bind:this={sectionDeleteIdField} />
</form>

<form
	method="POST"
	action="?/softDeleteOutlineSection"
	use:enhance={deleteOutlineEnhance}
	bind:this={outlineDeleteFormEl}
	class="hidden"
>
	<input type="hidden" name="section_id" value="" bind:this={outlineDeleteIdField} />
</form>

<ConfirmDialog
	bind:open={confirmDeleteOpen}
	title="Delete scripture reference?"
	description="This soft-deletes the row. You can restore it from the audit log if needed."
	confirmLabel="Delete"
	cancelLabel="Keep"
	destructive
	pending={deleteRefPending}
	onConfirm={confirmDelete}
	onCancel={() => {
		pendingDeleteId = null;
	}}
/>

<ConfirmDialog
	bind:open={sectionConfirmDeleteOpen}
	title="Delete passage section?"
	description="This soft-deletes the row. You can restore it from the audit log if needed."
	confirmLabel="Delete"
	cancelLabel="Keep"
	destructive
	pending={sectionDeletePending}
	onConfirm={confirmDeleteSection}
	onCancel={() => {
		sectionPendingDeleteId = null;
	}}
/>

<ConfirmDialog
	bind:open={outlineConfirmDeleteOpen}
	title="Delete outline section?"
	description="This soft-deletes the TOC row. You can restore it from the audit log if needed."
	confirmLabel="Delete"
	cancelLabel="Keep"
	destructive
	pending={outlineDeletePending}
	onConfirm={confirmDeleteOutline}
	onCancel={() => {
		outlinePendingDeleteId = null;
	}}
/>

{#if copyToast}
	<div
		class="fixed inset-x-0 bottom-tabbar z-50 mx-auto w-full max-w-sm rounded-lg border border-border bg-card px-4 py-3 text-center text-sm text-card-foreground shadow-lg md:bottom-6"
		role="status"
		aria-live="polite"
	>
		{copyToast}
	</div>
{/if}
