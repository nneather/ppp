<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import type { ActionResult } from '$app/forms';
	import ConfirmDialog from '#lib/components/confirm-dialog.svelte';
	import ExpandableText from '#lib/components/expandable-text.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { copyCitationToClipboard } from '#lib/library/turabian/index.ts';
	import { studySourceFootnote } from '#lib/studies/source-citation.ts';
	import type { PaperSourceView } from '#lib/studies/paper-sources.ts';
	import { noteHasQuote, type StudyNoteView } from '#lib/studies/study-note.ts';

	let {
		note,
		shortName = null,
		source = null,
		isOwner = false,
		showSource = true,
		attachChoices = [],
		onChanged,
		onCopied,
		onSourceUsed
	}: {
		note: StudyNoteView;
		shortName?: string | null;
		source?: PaperSourceView | null;
		isOwner?: boolean;
		showSource?: boolean;
		attachChoices?: { sourceId: string; label: string }[];
		/** The note was edited, deleted, or attached: refresh the notes list. */
		onChanged?: () => void | Promise<void>;
		onCopied?: (message: string) => void;
		/** Cite marks the source cited; attaching a note makes a candidate consulted ([412]). */
		onSourceUsed?: (sourceId: string, reason: 'note' | 'cite') => void;
	} = $props();

	let editing = $state(false);
	let body = $state('');
	let page = $state('');
	let pending = $state(false);
	let deleteOpen = $state(false);
	let citeFormEl = $state<HTMLFormElement | null>(null);
	let deleteFormEl = $state<HTMLFormElement | null>(null);
	let attachFormEl = $state<HTMLFormElement | null>(null);

	/** Quote entry ([410]): the quote stays as stored; `body` is the comment and may be blank. */
	const hasQuote = $derived(noteHasQuote(note));
	const hasComment = $derived(note.body.trim().length > 0);

	function failureMessage(result: ActionResult, fallback: string): string {
		if (result.type === 'failure') {
			return (result.data as { message?: string } | undefined)?.message ?? fallback;
		}
		if (result.type === 'error') return result.error instanceof Error ? result.error.message : fallback;
		if (result.type === 'redirect') return 'Signed out? The note was not saved.';
		return fallback;
	}

	// In place ([412]): no update(), which would re-apply `form` and move focus.
	// The page refreshes just its notes; a failure shows in the toast.
	const saved: SubmitFunction = () => {
		pending = true;
		return async ({ result }) => {
			pending = false;
			if (result.type === 'success') {
				editing = false;
				deleteOpen = false;
				await onChanged?.();
				return;
			}
			deleteOpen = false;
			onCopied?.(failureMessage(result, 'Could not save the note'));
		};
	};

	const attached: SubmitFunction = ({ formData }) => {
		const sourceId = String(formData.get('source_id') ?? '');
		pending = true;
		return async ({ result }) => {
			pending = false;
			if (result.type === 'success') {
				if (sourceId) onSourceUsed?.(sourceId, 'note');
				await onChanged?.();
				return;
			}
			onCopied?.(failureMessage(result, 'Could not attach the note'));
		};
	};

	const citedEnhance: SubmitFunction = () => {
		return async ({ result }) => {
			if (result.type === 'success') {
				if (source) onSourceUsed?.(source.sourceId, 'cite');
				return;
			}
			onCopied?.(failureMessage(result, 'Could not mark the source cited'));
		};
	};

	async function cite() {
		if (!source) return;
		try {
			await copyCitationToClipboard(studySourceFootnote(source, note.page ?? undefined));
			onCopied?.('Footnote copied');
			citeFormEl?.requestSubmit();
		} catch (e) {
			onCopied?.(e instanceof Error ? e.message : 'Copy failed');
		}
	}
</script>

<li class="min-w-0 rounded-lg border border-border px-3 py-2">
	{#if showSource || note.page || note.passageDisplay}
		<p class="text-xs wrap-anywhere text-muted-foreground">
			{#if showSource}{shortName ?? 'Unattached'}{/if}
			{#if note.page}
				{#if showSource}<span aria-hidden="true"> · </span>{/if}{note.page}
			{/if}
			{#if note.passageDisplay}
				<span aria-hidden="true"> · </span>{note.passageDisplay}
			{/if}
		</p>
	{/if}

	{#if editing}
		<form method="POST" action="?/updateStudyNote" use:enhance={saved} class="mt-1 space-y-2">
			<input type="hidden" name="note_id" value={note.id} />
			<input type="hidden" name="page" value={page} />
			<input type="hidden" name="passage_display" value={note.passageDisplay ?? ''} />
			<input type="hidden" name="bible_book" value={note.bibleBook ?? ''} />
			<input type="hidden" name="chapter" value={note.chapter ?? ''} />
			<input type="hidden" name="verse_start" value={note.verseStart ?? ''} />
			<input type="hidden" name="verse_end" value={note.verseEnd ?? ''} />
			{#if hasQuote}
				<ExpandableText
					as="blockquote"
					text={note.quote ?? ''}
					lines={3}
					class="border-l-2 border-border pl-2.5 text-sm text-foreground"
				/>
				<label for={`note-comment-${note.id}`} class="block text-xs font-medium text-muted-foreground">
					My comment
				</label>
			{/if}
			<textarea
				id={`note-comment-${note.id}`}
				name="body"
				bind:value={body}
				rows="3"
				aria-label={hasQuote ? undefined : 'Note'}
				class="flex min-h-16 w-full rounded-md border border-input bg-background px-3 py-2 text-base shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
			></textarea>
			<div class="flex gap-2">
				<Button type="button" variant="outline" size="sm" hotkey="Escape" label="Cancel" onclick={() => (editing = false)} />
				<Button
					type="submit"
					size="sm"
					variant="outline"
					label={pending ? 'Saving…' : 'Save'}
					disabled={pending || (!hasQuote && !body.trim())}
				/>
			</div>
		</form>
	{:else}
		<!-- Clamped to two lines; tap to read the rest ([411]). -->
		{#if hasQuote}
			<ExpandableText
				as="blockquote"
				text={note.quote ?? ''}
				lines={2}
				class="mt-1 border-l-2 border-border pl-2.5 text-sm text-foreground"
			/>
			{#if hasComment}
				<ExpandableText text={note.body} lines={2} class="mt-1.5 text-sm">
					{#snippet prefix()}<span class="text-xs font-medium text-muted-foreground">My comment:</span>{/snippet}
				</ExpandableText>
			{/if}
		{:else}
			<ExpandableText text={note.body} lines={2} class="mt-0.5 text-sm" />
		{/if}
	{/if}

	{#if isOwner && !editing}
		<div class="mt-2 flex flex-wrap items-center gap-1.5">
			{#if source}
				<button type="button" class="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-xs font-medium hover:bg-muted/80 md:min-h-9" onclick={cite}>
					Cite
				</button>
			{/if}
			<button
				type="button"
				class="inline-flex min-h-11 items-center rounded-md px-3 text-xs text-muted-foreground hover:bg-muted/80 hover:text-foreground md:min-h-9"
				onclick={() => {
					body = note.body;
					page = note.page ?? '';
					editing = true;
				}}
			>
				Edit
			</button>
			<button
				type="button"
				class="inline-flex min-h-11 items-center rounded-md px-3 text-xs text-destructive hover:bg-muted/80 md:min-h-9"
				onclick={() => (deleteOpen = true)}
			>
				Delete
			</button>
			{#if !note.sourceId && attachChoices.length > 0}
				<form method="POST" action="?/attachStudyNoteSource" use:enhance={attached} bind:this={attachFormEl}>
					<input type="hidden" name="note_id" value={note.id} />
					<select
						name="source_id"
						aria-label="Attach note to a source"
						class="h-11 max-w-48 rounded-md md:h-9 border border-input bg-background px-2 text-xs text-muted-foreground"
						onchange={() => attachFormEl?.requestSubmit()}
					>
						<option value="">Attach to…</option>
						{#each attachChoices as choice (choice.sourceId)}
							<option value={choice.sourceId}>{choice.label}</option>
						{/each}
					</select>
				</form>
			{/if}
		</div>
	{/if}
</li>

<form method="POST" action="?/markSourceCited" use:enhance={citedEnhance} bind:this={citeFormEl} class="hidden">
	<input type="hidden" name="source_id" value={source?.sourceId ?? ''} />
</form>
<form method="POST" action="?/softDeleteStudyNote" use:enhance={saved} bind:this={deleteFormEl} class="hidden">
	<input type="hidden" name="note_id" value={note.id} />
</form>
{#if deleteOpen}
	<ConfirmDialog
		bind:open={deleteOpen}
		title="Delete note?"
		description="This removes the note from the study. The source stays attached."
		confirmLabel="Delete"
		pending={pending}
		onConfirm={() => deleteFormEl?.requestSubmit()}
	/>
{/if}
