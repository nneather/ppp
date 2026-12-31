<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import ConfirmDialog from '#lib/components/confirm-dialog.svelte';
	import StudySourceExcerptCard from '#lib/components/study-source-excerpt-card.svelte';
	import StudySourceExcerptSheet from '#lib/components/study-source-excerpt-sheet.svelte';
	import type { CitationFormatted } from '#lib/library/turabian/index.ts';
	import { paperSourceTitle, type PaperSourceView } from '#lib/studies/paper-sources.ts';
	import type { StudySourceExcerptView } from '#lib/studies/source-excerpt.ts';
	import { persistedOpen } from '#lib/ui/persisted-open.svelte.ts';

	/**
	 * Quote entries on one study source (decision 410; `study_notes` rows with a
	 * quote, comment in `body`): a disclosure like the row's
	 * notes toggle, closed by default and remembered per source on this device.
	 * Owner adds from the row; edit, move, and delete are in each card's ⋯.
	 */
	let {
		source,
		excerpts,
		isOwner = false,
		onCopy,
		onSaved,
		onSourceUsed
	}: {
		source: PaperSourceView;
		/** This source's live excerpts in sort order. */
		excerpts: StudySourceExcerptView[];
		isOwner?: boolean;
		onCopy: (formatted: CitationFormatted, label: string) => void;
		/** An entry was added, edited, moved, or deleted: refresh the notes in place ([414]). */
		onSaved?: () => void | Promise<void>;
		/** Adding a quote makes a candidate source consulted, as the server does. */
		onSourceUsed?: (sourceId: string, reason: 'note' | 'cite') => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	const disclosure = persistedOpen(`ppp.studies.excerpts-open.${source.sourceId}`, false);
	const listId = $derived(`excerpts-${source.sourceId}`);
	const subject = $derived(paperSourceTitle(source));

	let sheetOpen = $state(false);
	let editing = $state<StudySourceExcerptView | null>(null);
	let confirmOpen = $state(false);
	let deleting = $state<StudySourceExcerptView | null>(null);
	let pending = $state(false);
	let errorMessage = $state<string | null>(null);

	let moveForm = $state<HTMLFormElement | null>(null);
	let moveId = $state('');
	let moveDirection = $state<'up' | 'down'>('up');
	let deleteForm = $state<HTMLFormElement | null>(null);

	/** Mount the sheet only while it is in use ([411]); one per source row otherwise. */
	let sheetMounted = $state(false);
	$effect(() => {
		if (sheetOpen || !sheetMounted) return;
		// Let the close animation finish before unmounting.
		const t = setTimeout(() => (sheetMounted = false), 400);
		return () => clearTimeout(t);
	});

	function openAdd() {
		editing = null;
		sheetMounted = true;
		sheetOpen = true;
	}

	function openEdit(excerpt: StudySourceExcerptView) {
		editing = excerpt;
		sheetMounted = true;
		sheetOpen = true;
	}

	async function afterSave() {
		disclosure.open = true;
		if (!editing) onSourceUsed?.(source.sourceId, 'note');
		await onSaved?.();
	}

	function move(excerpt: StudySourceExcerptView, direction: 'up' | 'down') {
		moveId = excerpt.id;
		moveDirection = direction;
		queueMicrotask(() => moveForm?.requestSubmit());
	}

	function askDelete(excerpt: StudySourceExcerptView) {
		deleting = excerpt;
		confirmOpen = true;
	}

	const rowEnhance: SubmitFunction = () => {
		pending = true;
		errorMessage = null;
		return async ({ result }) => {
			pending = false;
			if (result.type === 'success') {
				confirmOpen = false;
				deleting = null;
				await onSaved?.();
				return;
			}
			confirmOpen = false;
			errorMessage =
				result.type === 'failure'
					? ((result.data as { message?: string } | undefined)?.message ?? 'Could not save.')
					: 'Could not save.';
		};
	};
</script>

{#if excerpts.length > 0 || isOwner}
	<div class="mt-2">
		<div class="flex flex-wrap items-center gap-x-3">
			{#if excerpts.length > 0}
				<button
					type="button"
					class="-ml-1 min-h-11 rounded-md px-1 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline md:min-h-8"
					aria-expanded={disclosure.open}
					aria-controls={listId}
					onclick={() => (disclosure.open = !disclosure.open)}
				>
					Excerpts · {excerpts.length}
				</button>
			{/if}
			{#if isOwner}
				<button
					type="button"
					class="-ml-1 min-h-11 rounded-md px-1 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline md:min-h-8"
					onclick={openAdd}
				>
					Add excerpt
				</button>
			{/if}
		</div>

		<p role="alert" class="text-xs text-destructive empty:hidden">{errorMessage ?? ''}</p>

		{#if disclosure.open && excerpts.length > 0}
			<ol id={listId} class="mt-1 space-y-2">
				{#each excerpts as excerpt, i (excerpt.id)}
					<StudySourceExcerptCard
						{source}
						{excerpt}
						{isOwner}
						{pending}
						first={i === 0}
						last={i === excerpts.length - 1}
						{onCopy}
						onEdit={() => openEdit(excerpt)}
						onMove={(direction) => move(excerpt, direction)}
						onDelete={() => askDelete(excerpt)}
					/>
				{/each}
			</ol>
		{/if}
	</div>

	{#if isOwner}
		{#if sheetMounted}
			<StudySourceExcerptSheet
				bind:open={sheetOpen}
				sourceId={source.sourceId}
				{subject}
				excerpt={editing}
				onSaved={afterSave}
			/>
		{/if}

		<form
			bind:this={moveForm}
			method="POST"
			action="?/moveStudySourceExcerpt"
			use:enhance={rowEnhance}
			class="hidden"
		>
			<input type="hidden" name="excerpt_id" value={moveId} />
			<input type="hidden" name="direction" value={moveDirection} />
		</form>

		<form
			bind:this={deleteForm}
			method="POST"
			action="?/softDeleteStudySourceExcerpt"
			use:enhance={rowEnhance}
			class="hidden"
		>
			<input type="hidden" name="excerpt_id" value={deleting?.id ?? ''} />
		</form>

		{#if confirmOpen || deleting}
			<ConfirmDialog
				bind:open={confirmOpen}
				title="Delete excerpt?"
				description={deleting?.page ? `The excerpt on p. ${deleting.page} is removed from this source.` : 'The excerpt is removed from this source.'}
				confirmLabel="Delete"
				destructive
				{pending}
				onConfirm={() => deleteForm?.requestSubmit()}
				onCancel={() => (deleting = null)}
			/>
		{/if}
	{/if}
{/if}
