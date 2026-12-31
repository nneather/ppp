<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { copyCitationToClipboard, type CitationFormatted } from '#lib/library/turabian/index.ts';
	import {
		paperSourceTitle,
		type PaperGroupView,
		type PaperSourceView
	} from '#lib/classwork/paper-sources.ts';
	import {
		studySourceBibliography,
		studySourceFootnote,
		studySourceShortForm
	} from '#lib/studies/source-citation.ts';
	import { nextStudyUsage, parseStudyUsage, STUDY_USAGE_LABELS } from '#lib/studies/source-usage.ts';
	import type { StudySourcePatch } from '#lib/studies/source-live.ts';
	import type { ActionResult } from '$app/forms';
	import { SCROLL_ANCHOR_ATTR } from '#lib/ui/scroll-anchor.ts';
	import {
		parseStudyTriageRating,
		STUDY_TRIAGE_LABELS,
		STUDY_TRIAGE_RATINGS,
		toggleStudyTriage,
		type StudyTriageRating
	} from '#lib/studies/source-triage.ts';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import { untrack } from 'svelte';
	import StudyNoteRow from '#lib/components/study-note-row.svelte';
	import StudyOtherNotes from '#lib/components/study-other-notes.svelte';
	import StudySourceNotesSheet from '#lib/components/study-source-notes-sheet.svelte';
	import StudySourceExcerpts from '#lib/components/study-source-excerpts.svelte';
	import type { StudyNoteView } from '#lib/studies/study-note.ts';
	import type { StudySourceExcerptView } from '#lib/studies/source-excerpt.ts';
	import NotebookPen from '@lucide/svelte/icons/notebook-pen';
	import Trash2 from '@lucide/svelte/icons/trash-2';

	let {
		source,
		groups = [],
		isOwner = false,
		onCopied,
		onRemove,
		onRemoveFromSet,
		originSetId = null,
		footnotePage = '',
		onPatch,
		onSourceUsed,
		onNotesChanged,
		notes = [],
		readingNow = false,
		onReadingNow,
		studyId,
		excerpts = []
	}: {
		/**
		 * Apply a saved change to this card in place ([412]): gut feel, usage,
		 * research group, notes text. The page never reloads for these.
		 */
		onPatch?: (sourceId: string, patch: StudySourcePatch) => void;
		/** Cite / Footnote / Short marked it cited, or a note made it consulted. */
		onSourceUsed?: (sourceId: string, reason: 'note' | 'cite') => void;
		/** A note or quote entry on this source changed: refresh the notes list. */
		onNotesChanged?: () => void | Promise<void>;
		source: PaperSourceView;
		/** Live research groups — when non-empty, owners get a group selector. */
		groups?: PaperGroupView[];
		isOwner?: boolean;
		/** Set whose name matches this source's research group. */
		originSetId?: string | null;
		/** Tightest overlapping passage-section pages. The user can type over it. */
		footnotePage?: string;
		onCopied?: (message: string) => void;
		onRemove?: (source: PaperSourceView) => void;
		onRemoveFromSet?: (source: PaperSourceView, setId: string) => void;
		notes?: StudyNoteView[];
		readingNow?: boolean;
		onReadingNow?: () => void;
		studyId: string;
		/** This source's quote entries (study notes with a quote) in sort order ([410]). `notes` holds the plain notes. */
		excerpts?: StudySourceExcerptView[];
	} = $props();

	let citeFormEl = $state<HTMLFormElement | null>(null);

	let notesOpen = $state(false);

	let page = $state(untrack(() => footnotePage));
	let pageTouched = $state(false);

	$effect(() => {
		const seed = footnotePage;
		if (pageTouched) return;
		untrack(() => {
			page = seed;
		});
	});
	let notesSheetOpen = $state(false);
	/** Value saved by the notes sheet, shown until the page data catches up. */
	let savedNotes = $state<{ value: string | null } | null>(null);
	const displayNotes = $derived(savedNotes ? savedNotes.value : source.notes);
	$effect(() => {
		void source.notes;
		untrack(() => {
			if (!notesSheetOpen) savedNotes = null;
		});
	});
	let groupFormEl = $state<HTMLFormElement | null>(null);
	let groupPending = $state(false);

	const pageOpts = $derived({ page: page.trim() || undefined });

	const footnote = $derived(studySourceFootnote(source, pageOpts.page));
	const shortForm = $derived(studySourceShortForm(source, pageOpts.page));
	const bibliography = $derived(studySourceBibliography(source));

	const title = $derived(paperSourceTitle(source));
	const href = $derived(
		source.kind === 'book'
			? `/library/books/${source.citation.id}`
			: source.kind === 'essay'
				? `/library/books/${source.parentBookId}#essay-${source.essayId}`
				: null
	);
	const notOwned = $derived(
		source.kind === 'book' ? !source.owned : source.kind === 'essay' ? !source.parentOwned : false
	);

	async function copy(formatted: CitationFormatted, label: string, markCited = false) {
		if (!formatted.plain) {
			onCopied?.(`No ${label.toLowerCase()} for this source`);
			return;
		}
		try {
			await copyCitationToClipboard(formatted);
			onCopied?.(`${label} copied`);
			if (markCited && isOwner) citeFormEl?.requestSubmit();
		} catch (e) {
			onCopied?.(e instanceof Error ? e.message : 'Copy failed');
		}
	}

	function failureMessage(result: ActionResult, fallback: string): string {
		if (result.type === 'failure') {
			return (result.data as { message?: string } | undefined)?.message ?? fallback;
		}
		if (result.type === 'error') return result.error instanceof Error ? result.error.message : fallback;
		if (result.type === 'redirect') return 'Signed out? Reload the page and sign in again.';
		return fallback;
	}

	/*
	 * Every card action below saves in place ([412]). None calls update() or
	 * invalidates the page: that re-ran the whole paper/sermon load, flashed the
	 * streamed Commentaries and Systematic theologies sections back to
	 * "Loading…", clamped the <main> scroll, and re-sorted the list. Instead the
	 * card is patched (optimistically where a revert is easy) and a failure
	 * reverts the patch and shows a toast. Without JS the forms still post.
	 */
	const citedEnhance: SubmitFunction = () => {
		return async ({ result }) => {
			if (result.type === 'success') {
				onSourceUsed?.(source.sourceId, 'cite');
				return;
			}
			onCopied?.(failureMessage(result, 'Could not mark the source cited'));
		};
	};

	/**
	 * Mount the notes sheet only while it is in use ([411]): a page with many
	 * sources otherwise keeps one sheet (and its window listeners) per row.
	 */
	let notesSheetMounted = $state(false);
	$effect(() => {
		if (notesSheetOpen || !notesSheetMounted) return;
		// Let the close animation finish before unmounting.
		const t = setTimeout(() => (notesSheetMounted = false), 400);
		return () => clearTimeout(t);
	});

	function startEditNotes() {
		notesSheetMounted = true;
		notesSheetOpen = true;
	}

	function notesClosed(saved: boolean) {
		// The sheet already saved; show the text on the card without a reload.
		if (saved && savedNotes) onPatch?.(source.sourceId, { notes: savedNotes.value });
	}

	/**
	 * Group change: the select shows the new group at once and the card stays
	 * where it is, so the list does not jump; it files under the new group the
	 * next time the list loads or is re-sorted.
	 */
	const groupEnhance: SubmitFunction = ({ formData }) => {
		const previous = source.groupId;
		const next = String(formData.get('group_id') ?? '') || null;
		onPatch?.(source.sourceId, { groupId: next });
		groupPending = true;
		return async ({ result }) => {
			groupPending = false;
			if (result.type === 'success') {
				const name = next ? (groups.find((g) => g.id === next)?.name ?? 'group') : 'Ungrouped';
				onCopied?.(`Moved to ${name}`);
				return;
			}
			onPatch?.(source.sourceId, { groupId: previous });
			onCopied?.(failureMessage(result, 'Could not change the group'));
		};
	};

	/**
	 * Cite & more ([411]): page, Footnote/Short/Bib, research group, From set,
	 * and notes on other studies sit behind one inline disclosure so the card
	 * stays short on a phone. Page input state lives on the row, so closing the
	 * disclosure keeps a typed page.
	 */
	let moreOpen = $state(false);
	const moreId = $derived(`source-more-${source.sourceId}`);

	/**
	 * Gut-feel triage ([411]), in place ([412]): the chip changes at once, the
	 * card keeps its position (Gut feel re-sorts on the next load or when the
	 * sort is tapped), and a failed save reverts. A sequence counter ignores
	 * responses from earlier taps.
	 */
	const triage = $derived<StudyTriageRating | null>(source.triageRating ?? null);
	let triageSeq = 0;

	const triageEnhance: SubmitFunction = ({ formData }) => {
		const previous = triage;
		const next = parseStudyTriageRating(String(formData.get('triage_rating') ?? ''));
		onPatch?.(source.sourceId, { triageRating: next });
		const seq = ++triageSeq;
		return async ({ result }) => {
			if (seq !== triageSeq || result.type === 'success') return;
			onPatch?.(source.sourceId, { triageRating: previous });
			onCopied?.(failureMessage(result, 'Could not save rating'));
		};
	};

	let usageSeq = 0;
	const usageEnhance: SubmitFunction = ({ formData }) => {
		const previous = source.usage;
		onPatch?.(source.sourceId, { usage: parseStudyUsage(String(formData.get('usage') ?? '')) });
		const seq = ++usageSeq;
		return async ({ result }) => {
			if (seq !== usageSeq || result.type === 'success') return;
			onPatch?.(source.sourceId, { usage: previous });
			onCopied?.(failureMessage(result, 'Could not change usage'));
		};
	};
</script>

<li
	class="min-w-0 max-w-full rounded-lg border border-border px-3 py-2 transition-opacity motion-reduce:transition-none {triage ===
	'skip'
		? 'border-dashed bg-muted/20 opacity-60 focus-within:opacity-100 hover:opacity-100'
		: ''}"
	data-triage={triage ?? 'unrated'}
	{...{ [SCROLL_ANCHOR_ATTR]: '' }}
>
	<div class="flex items-start justify-between gap-2">
		<div class="min-w-0 flex-1">
			<p class="text-sm font-medium wrap-anywhere">
				{#if href}
					<a href={href} class="hover:underline">{title}</a>
				{:else}
					{title}
				{/if}
			</p>
			<div class="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-xs wrap-anywhere text-muted-foreground">
				{#if source.authorsLabel}
					<span class="min-w-0">{source.authorsLabel}</span>
					<span aria-hidden="true">·</span>
				{/if}
				{#if source.kind === 'essay'}
					<span class="min-w-0">in <span class="italic">{source.volume.title ?? '(untitled)'}</span></span>
					<span aria-hidden="true">·</span>
				{:else if source.kind === 'article'}
					<span class="min-w-0 italic">{source.article.journal_title}</span>
					<span aria-hidden="true">·</span>
				{/if}
				<Badge variant="outline" class="px-1.5 py-0 text-[10px] uppercase tracking-wide">
					{source.kind === 'book' ? 'Book' : source.kind === 'essay' ? 'Essay' : 'Article'}
				</Badge>
				{#if notOwned}
					<Badge variant="secondary" class="px-1.5 py-0 text-[10px]">Not owned</Badge>
				{/if}
				{#if isOwner && onReadingNow}
					<button
						type="button"
						class="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide hover:bg-muted/70 {readingNow
							? 'border-foreground text-foreground'
							: 'text-muted-foreground'}"
						aria-pressed={readingNow}
						onclick={onReadingNow}
					>
						{readingNow ? 'Reading now' : 'Reading'}
					</button>
				{/if}
				{#if isOwner}
					<form method="POST" action="?/setPaperSourceUsage" use:enhance={usageEnhance}>
						<input type="hidden" name="source_id" value={source.sourceId} />
						<input type="hidden" name="usage" value={nextStudyUsage(source.usage)} />
						<button
							type="submit"
							class="rounded-full border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground hover:bg-muted/70 hover:text-foreground"
							aria-label={`Usage ${STUDY_USAGE_LABELS[source.usage]}. Next: ${STUDY_USAGE_LABELS[nextStudyUsage(source.usage)]}`}
						>
							{STUDY_USAGE_LABELS[source.usage]}
						</button>
					</form>
				{:else}
					<span class="text-[10px] font-medium uppercase tracking-wide">{STUDY_USAGE_LABELS[source.usage]}</span>
					{#if triage}
						<Badge variant="secondary" class="px-1.5 py-0 text-[10px]">{STUDY_TRIAGE_LABELS[triage]}</Badge>
					{/if}
				{/if}
			</div>
		</div>
		{#if isOwner}
			<div class="flex shrink-0 items-center gap-1">
				<Button
					type="button"
					variant="ghost"
					size="icon-sm"
					aria-label="Edit research note"
					onclick={startEditNotes}
				>
					<NotebookPen class="size-3.5" />
				</Button>
				<Button
					type="button"
					variant="outline"
					size="icon-sm"
					class="text-destructive"
					aria-label="Remove from study"
					onclick={() => onRemove?.(source)}
				>
					<Trash2 class="size-3.5" />
				</Button>
			</div>
		{/if}
	</div>

	<div class="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
		{#if isOwner}
			<form
				method="POST"
				action="?/setPaperSourceTriage"
				use:enhance={triageEnhance}
				class="flex items-center gap-1"
				role="group"
				aria-label="Gut feel"
			>
				<input type="hidden" name="source_id" value={source.sourceId} />
				{#each STUDY_TRIAGE_RATINGS as rating (rating)}
					{@const active = triage === rating}
					<button
						type="submit"
						name="triage_rating"
						value={toggleStudyTriage(triage, rating) ?? ''}
						aria-pressed={active}
						aria-label={active
							? `Gut feel ${STUDY_TRIAGE_LABELS[rating]}. Tap to clear`
							: `Mark ${STUDY_TRIAGE_LABELS[rating]}`}
						class="inline-flex h-9 min-w-11 items-center justify-center rounded-full border px-2.5 text-xs font-medium transition-colors motion-reduce:transition-none md:h-7 md:min-w-0 {active
							? 'border-foreground bg-foreground text-background'
							: 'border-border text-muted-foreground hover:bg-muted/70 hover:text-foreground'}"
					>
						{STUDY_TRIAGE_LABELS[rating]}
					</button>
				{/each}
			</form>
		{/if}
		<div class="ml-auto flex items-center gap-1">
			{#if isOwner && !displayNotes}
				<button
					type="button"
					class="inline-flex h-9 items-center rounded-md px-1.5 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline md:h-7"
					onclick={startEditNotes}
				>
					Add note
				</button>
			{/if}
			<button
				type="button"
				class="inline-flex h-9 items-center gap-0.5 rounded-md px-1.5 text-xs font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground md:h-7"
				aria-expanded={moreOpen}
				aria-controls={moreId}
				onclick={() => (moreOpen = !moreOpen)}
			>
				<span class="sm:hidden">Cite</span><span class="hidden sm:inline">Cite &amp; more</span>
				<span class="sr-only sm:hidden">and more</span>
				<ChevronDownIcon
					class="size-3.5 transition-transform motion-reduce:transition-none {moreOpen ? 'rotate-180' : ''}"
					aria-hidden="true"
				/>
			</button>
		</div>
	</div>

	{#if moreOpen}<div id={moreId} class="mt-1.5 min-w-0 rounded-md bg-muted/30 px-2 py-2">
	<div class="flex min-w-0 flex-wrap items-center gap-1.5">
		<Input
			type="text"
			inputmode="text"
			bind:value={page}
			placeholder="page"
			aria-label="Page for footnote"
			class="h-8 w-24 text-xs"
			oninput={() => (pageTouched = true)}
		/>
		<div class="inline-flex overflow-hidden rounded-md border border-border bg-background">
			<button
				type="button"
				class="px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground"
				onclick={() => copy(footnote, 'Footnote', true)}
			>
				Footnote
			</button>
			<button
				type="button"
				class="border-l border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground"
				onclick={() => copy(shortForm, 'Short form', true)}
			>
				Short
			</button>
			<button
				type="button"
				class="border-l border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground"
				onclick={() => copy(bibliography, 'Bibliography')}
			>
				Bib
			</button>
		</div>
		{#if isOwner && groups.length > 0}
			<form
				bind:this={groupFormEl}
				method="POST"
				action="?/setPaperSourceGroup"
				use:enhance={groupEnhance}
				class="ml-auto min-w-0 max-w-full"
			>
				<input type="hidden" name="source_id" value={source.sourceId} />
				<select
					name="group_id"
					value={source.groupId ?? ''}
					disabled={groupPending}
					aria-label="Research group"
					class="h-8 max-w-[min(10rem,100%)] min-w-0 truncate rounded-md border border-input bg-background px-2 text-xs text-muted-foreground shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
					onchange={() => groupFormEl?.requestSubmit()}
				>
					<option value="">Ungrouped</option>
					{#each groups as g (g.id)}
						<option value={g.id}>{g.name}</option>
					{/each}
				</select>
			</form>
		{/if}
		{#if isOwner && originSetId}
			<Button
				type="button"
				variant="ghost"
				size="sm"
				class="h-8 px-2 text-xs text-muted-foreground"
				aria-label="Remove from set"
				onclick={() => onRemoveFromSet?.(source, originSetId)}
			>
				From set
			</Button>
		{/if}
	</div>
	<StudyOtherNotes
		bookId={source.kind === 'book' ? source.citation.id : null}
		essayId={source.kind === 'essay' ? source.essayId : null}
		articleId={source.kind === 'article' ? source.articleId : null}
		excludeStudyId={studyId}
	/>
	</div>{/if}

	{#if displayNotes}
		{#if isOwner}
			<button
				type="button"
				class="mt-1.5 block w-full max-w-full rounded-md bg-muted/40 px-2.5 py-1.5 text-left text-xs whitespace-pre-wrap wrap-anywhere text-muted-foreground transition-colors hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
				onclick={startEditNotes}
			><span class="sr-only">Edit research note: </span><span class="line-clamp-4">{displayNotes}</span></button>
		{:else}
			<p class="mt-1.5 rounded-md bg-muted/40 px-2.5 py-1.5 text-xs whitespace-pre-wrap wrap-anywhere text-muted-foreground">
				{displayNotes}
			</p>
		{/if}
	{/if}

	{#if isOwner && notesSheetMounted}
		<StudySourceNotesSheet
			bind:open={notesSheetOpen}
			sourceId={source.sourceId}
			subject={title}
			notes={displayNotes}
			onSaved={(value) => (savedNotes = { value })}
			onClosed={notesClosed}
		/>
	{/if}

	<StudySourceExcerpts
		{source}
		{excerpts}
		{isOwner}
		onCopy={(formatted, label) => copy(formatted, label, true)}
		onSaved={onNotesChanged}
		{onSourceUsed}
	/>

	<form method="POST" action="?/markSourceCited" use:enhance={citedEnhance} bind:this={citeFormEl} class="hidden">
		<input type="hidden" name="source_id" value={source.sourceId} />
	</form>

	{#if notes.length > 0}
		<button
			type="button"
			class="mt-2 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
			onclick={() => (notesOpen = !notesOpen)}
		>
			{notesOpen ? 'Hide' : 'Show'} {notes.length} {notes.length === 1 ? 'note' : 'notes'}
		</button>
		{#if notesOpen}
			<ul class="mt-2 space-y-2">
				{#each notes as note (note.id)}
					<StudyNoteRow
						{note}
						{source}
						{isOwner}
						showSource={false}
						onChanged={onNotesChanged}
						{onCopied}
						{onSourceUsed}
					/>
				{/each}
			</ul>
		{/if}
	{/if}
</li>
