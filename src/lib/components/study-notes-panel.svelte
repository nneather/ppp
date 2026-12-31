<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { tick, untrack } from 'svelte';
	import StudyAddSourceSheet from '#lib/components/study-add-source-sheet.svelte';
	import StudyNoteRow from '#lib/components/study-note-row.svelte';
	import StudyVoiceRecord from '#lib/components/study-voice-record.svelte';
	import SectionHeader from '#lib/components/section-header.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { cn } from '#lib/utils.ts';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import {
		captureSourceFromView,
		captureSourcesFromView,
		interpretNoteCapture,
		type InterpretedNote
	} from '#lib/studies/note-capture.ts';
	import { paperSourceTitle, type PaperSourceView } from '#lib/studies/paper-sources.ts';
	import { formatStudyNotesCopy } from '#lib/studies/notes-copy.ts';
	import { mergeTranscript, sanitizeVoiceKeywords } from '#lib/studies/voice-capture.ts';
	import { loadReadingNow, readingNowPage, saveReadingNow } from '#lib/studies/reading-now.ts';
	import {
		splitStudyNotesForPanel,
		studyNotesSummary,
		type StudyNoteView
	} from '#lib/studies/study-note.ts';

	let {
		parentKind,
		parentId,
		sources,
		notes,
		isOwner,
		primaryBibleBook = null,
		readingSourceId = $bindable<string | null>(null),
		invalidateKey: _invalidateKey,
		form,
		onChanged
	}: {
		parentKind: 'paper' | 'sermon';
		parentId: string;
		sources: PaperSourceView[];
		notes: StudyNoteView[];
		isOwner: boolean;
		primaryBibleBook?: string | null;
		readingSourceId?: string | null;
		invalidateKey: string;
		form: { kind?: string; message?: string; success?: boolean } | null;
		onChanged?: () => void | Promise<void>;
	} = $props();

	let line = $state('');
	let pending = $state(false);
	let hydratedFor = $state<string | null>(null);
	let pages = $state<Record<string, string>>({});
	let ambiguity = $state<InterpretedNote | null>(null);
	let copyToast = $state<string | null>(null);
	let formEl = $state<HTMLFormElement | null>(null);
	let addOpen = $state(false);
	let groupByVerse = $state(false);
	let voiceBusy = $state(false);

	let sourceId = $state('');
	let page = $state('');
	let body = $state('');
	let passageDisplay = $state('');
	let bibleBook = $state('');
	let chapter = $state('');
	let verseStart = $state('');
	let verseEnd = $state('');

	const parentField = $derived(parentKind === 'paper' ? 'paper_id' : 'sermon_id');
	const captureSources = $derived(sources.flatMap((source) => captureSourcesFromView(source)));
	const sticky = $derived(captureSources.find((source) => source.sourceId === readingSourceId) ?? null);
	const prefilledPage = $derived(readingNowPage({ sourceId: readingSourceId, pages }, readingSourceId));
	const errorMessage = $derived(
		form && form.success !== true && form.kind === 'createStudyNote' ? (form.message ?? null) : null
	);
	const voiceKeywords = $derived(
		sanitizeVoiceKeywords([
			...captureSources.map((source) => source.lastName),
			...(primaryBibleBook ? [primaryBibleBook] : [])
		])
	);
	const attachChoices = $derived(
		sources.map((source) => {
			const last = captureSourceFromView(source)?.lastName;
			const title = paperSourceTitle(source);
			return { sourceId: source.sourceId, label: last ? `${last} — ${title}` : title };
		})
	);

	function shortName(sourceId: string | null): string | null {
		if (!sourceId) return null;
		return captureSources.find((source) => source.sourceId === sourceId)?.lastName ?? null;
	}

	function sourceFor(id: string | null): PaperSourceView | null {
		if (!id) return null;
		return sources.find((source) => source.sourceId === id) ?? null;
	}

	$effect(() => {
		const id = parentId;
		const loaded = loadReadingNow(id);
		untrack(() => {
			pages = loaded.pages;
			readingSourceId = loaded.sourceId;
			hydratedFor = id;
		});
	});

	$effect(() => {
		const id = parentId;
		if (hydratedFor !== id) return;
		const sourceIdNow = readingSourceId;
		const pagesNow = pages;
		untrack(() => saveReadingNow(id, { sourceId: sourceIdNow, pages: pagesNow }));
	});

	function fill(note: InterpretedNote, forcedSourceId?: string) {
		const resolved =
			forcedSourceId ?? (note.source.kind === 'matched' ? note.source.sourceId : '');
		sourceId = resolved;
		page = note.page ?? '';
		body = note.body;
		passageDisplay = note.anchor?.passageDisplay ?? '';
		bibleBook = note.anchor?.bibleBook ?? '';
		chapter = note.anchor?.chapter != null ? String(note.anchor.chapter) : '';
		verseStart = note.anchor?.verseStart != null ? String(note.anchor.verseStart) : '';
		verseEnd = note.anchor?.verseEnd != null ? String(note.anchor.verseEnd) : '';
		if (resolved) {
			readingSourceId = resolved;
			if (note.page) pages = { ...pages, [resolved]: note.page };
		}
	}

	async function submitLine(forcedSourceId?: string) {
		const note = interpretNoteCapture(line, {
			sources: captureSources,
			stickySourceId: readingSourceId,
			prefilledPage,
			primaryBibleBook
		});
		if (!note) return;
		if (note.source.kind === 'ambiguous' && !forcedSourceId) {
			ambiguity = note;
			return;
		}
		ambiguity = null;
		fill(note, forcedSourceId);
		await tick();
		formEl?.requestSubmit();
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key !== 'Enter' || event.shiftKey) return;
		event.preventDefault();
		submitLine();
	}

	const onSubmit: SubmitFunction = () => {
		pending = true;
		return async ({ result, update }) => {
			pending = false;
			await update({ navigate: false, reset: false, refreshAll: false });
			if (result.type === 'success') {
				line = '';
				ambiguity = null;
				// The list is folded by default; say the note landed.
				if (!listOpen) flash('Note saved');
				await onChanged?.();
			}
		};
	};

	/**
	 * Compact top panel ([411]): collapsed on load to one header row. Plain notes
	 * list first; quote entries (which also show under each source's Excerpts)
	 * fold into one row per source.
	 */
	let listOpen = $state(false);
	let quoteGroupsOpen = $state<Record<string, boolean>>({});
	const split = $derived(splitStudyNotesForPanel(notes));
	const quoteCount = $derived(notes.length - split.plain.length);
	const summary = $derived(
		quoteCount > 0 ? studyNotesSummary({ plain: split.plain.length, quotes: quoteCount }) : null
	);
	const listId = $derived(`notes-list-${parentId}`);
	/** Capture row grows from one line once there is something to say. */
	const composing = $derived(line.length > 0 || pending);

	const quoteRows = $derived(
		split.quoteGroups.map((group) => {
			const key = group.sourceId ?? 'none';
			return {
				key,
				group,
				groupOpen: quoteGroupsOpen[key] ?? false,
				groupListId: `notes-quotes-${parentId}-${key}`,
				label: sourceLabel(group.sourceId) ?? 'Unattached'
			};
		})
	);

	const verseGroups = $derived.by(() => {
		const map = new Map<string, StudyNoteView[]>();
		for (const note of split.plain) {
			const key = note.passageDisplay ?? '';
			const list = map.get(key) ?? [];
			list.push(note);
			map.set(key, list);
		}
		return [...map.entries()]
			.map(([key, rows]) => ({ key: key || 'none', label: key || 'No verse', notes: rows }))
			.sort((a, b) => {
				if (a.key === 'none') return 1;
				if (b.key === 'none') return -1;
				return a.label.localeCompare(b.label);
			});
	});

	function sourceLabel(id: string | null): string | null {
		if (!id) return null;
		const last = shortName(id);
		const source = sourceFor(id);
		const title = source ? paperSourceTitle(source) : null;
		if (last && title) return `${last}, ${title}`;
		return title ?? last;
	}

	async function copyNotes() {
		const text = formatStudyNotesCopy(
			notes.map((note) => ({
				sourceKey: note.sourceId ?? '',
				sourceLabel: sourceLabel(note.sourceId),
				page: note.page,
				passageDisplay: note.passageDisplay,
				body: note.body,
				quote: note.quote,
				createdAt: note.createdAt
			}))
		);
		if (!text.trim()) {
			flash('No notes to copy');
			return;
		}
		try {
			await navigator.clipboard.writeText(text);
			flash('Notes copied');
		} catch (e) {
			flash(e instanceof Error ? e.message : 'Copy failed');
		}
	}

	const NOTE_HELP =
		'Enter saves. Record fills the line for you to edit. A name and page at the front pick the source (Towner 215). @2:12 anchors the passage. Tap Reading on a source to keep it selected.';
	const helpId = $derived(`note-help-${parentId}`);

	function flash(message: string) {
		copyToast = message;
		setTimeout(() => {
			if (copyToast === message) copyToast = null;
		}, 2500);
	}
</script>

<section class="mt-6" aria-labelledby={`notes-heading-${parentId}`}>
	<SectionHeader
		title="Notes"
		id={`notes-heading-${parentId}`}
		count={notes.length > 0 ? notes.length : null}
		{summary}
		collapsible={notes.length > 0}
		bind:open={listOpen}
		controls={listId}
		help={{ text: NOTE_HELP, topic: 'Notes', id: helpId }}
		menu={{
			label: 'More note actions',
			items: [
				{
					kind: 'checkbox',
					label: 'Group by verse',
					checked: groupByVerse,
					onCheckedChange: (value: boolean) => (groupByVerse = value),
					hidden: notes.length === 0
				},
				{ label: 'Copy notes', onSelect: () => void copyNotes(), hidden: notes.length === 0 },
				{ label: 'Add a source (DOI, ISBN or title)…', onSelect: () => (addOpen = true), hidden: !isOwner }
			]
		}}
	/>
	<!-- Always in the DOM so screen readers hear each change. -->
	<p class="text-xs text-muted-foreground" role="status">{copyToast ?? ''}</p>

	<StudyAddSourceSheet bind:open={addOpen} {parentKind} {parentId} onSaved={onChanged} />

	{#if isOwner}
		<form method="POST" action="?/createStudyNote" use:enhance={onSubmit} bind:this={formEl} class="mt-1">
			<input type="hidden" name={parentField} value={parentId} />
			<input type="hidden" name="source_id" value={sourceId} />
			<input type="hidden" name="page" value={page} />
			<input type="hidden" name="body" value={body} />
			<input type="hidden" name="passage_display" value={passageDisplay} />
			<input type="hidden" name="bible_book" value={bibleBook} />
			<input type="hidden" name="chapter" value={chapter} />
			<input type="hidden" name="verse_start" value={verseStart} />
			<input type="hidden" name="verse_end" value={verseEnd} />

			{#if sticky}
				<p class="mb-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
					<span>Reading {sticky.lastName}{prefilledPage ? ` · p. ${prefilledPage}` : ''}</span>
					<button type="button" class="inline-flex min-h-11 items-center px-1 underline underline-offset-2 hover:text-foreground md:min-h-9" onclick={() => (readingSourceId = null)}>
						Clear
					</button>
				</p>
			{/if}

			<!-- One line beside Record while idle; full width with Save once there is text ([411]). -->
			<div class="flex flex-wrap items-start gap-2">
				<label class="sr-only" for="study-note-line">Note</label>
				<textarea
					id="study-note-line"
					aria-describedby={helpId}
					bind:value={line}
					rows={composing ? 2 : 1}
					disabled={voiceBusy}
					placeholder={sticky ? '215 — what this page says' : 'Towner 215 — or a loose note'}
					enterkeyhint="send"
					autocomplete="off"
					class={cn(
						'flex min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-2 text-base shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60',
						composing ? 'min-h-16 basis-full' : 'h-11 min-h-11 resize-none md:h-9 md:min-h-9 md:py-1.5'
					)}
					onkeydown={onKeydown}
				></textarea>
				{#if composing}
					<Button
						type="button"
						hotkey="s"
						label={pending ? 'Saving…' : 'Save note'}
						disabled={pending || voiceBusy || !line.trim()}
						onclick={() => submitLine()}
					/>
				{/if}
				<StudyVoiceRecord
					keywords={voiceKeywords}
					disabled={pending}
					bind:busy={voiceBusy}
					onText={(text) => (line = mergeTranscript(line, text))}
				/>
			</div>

			{#if ambiguity && ambiguity.source.kind === 'ambiguous'}
				<div class="mt-2 flex flex-wrap gap-1.5">
					{#each ambiguity.source.sourceIds as id (id)}
						<button
							type="button"
							class="inline-flex min-h-11 items-center rounded-full border border-border px-3 text-xs hover:bg-muted/80 md:min-h-9"
							onclick={() => submitLine(id)}
						>
							{attachChoices.find((choice) => choice.sourceId === id)?.label ?? 'Source'}
						</button>
					{/each}
				</div>
			{/if}

			{#if errorMessage}
				<p class="mt-2 text-sm text-destructive" role="alert">{errorMessage}</p>
			{/if}
		</form>
	{/if}

	<!-- Empty: the note box placeholder says what to do (docs/ui-guidelines.md). -->
	{#if notes.length > 0 && listOpen}
		<div id={listId}>
			{#if groupByVerse}
				{#each verseGroups as group (group.key)}
					<h3 class="mt-4 text-sm font-semibold">{group.label}</h3>
					<ul class="mt-2 space-y-2">
						{#each group.notes as note (note.id)}
							<StudyNoteRow
								{note}
								shortName={shortName(note.sourceId)}
								source={sourceFor(note.sourceId)}
								{isOwner}
								{attachChoices}
								onChanged={onChanged}
								onCopied={flash}
							/>
						{/each}
					</ul>
				{/each}
			{:else if split.plain.length > 0}
				<ul class="mt-3 space-y-2">
					{#each split.plain as note (note.id)}
						<StudyNoteRow
							{note}
							shortName={shortName(note.sourceId)}
							source={sourceFor(note.sourceId)}
							{isOwner}
							{attachChoices}
							onChanged={onChanged}
							onCopied={flash}
						/>
					{/each}
				</ul>
			{/if}

			{#if split.quoteGroups.length > 0}
				<!-- Quote entries also list under each source's Excerpts; one folded row per source here. -->
				<h3 class="mt-4 text-sm font-semibold">Quotes</h3>
				<ul class="mt-2 space-y-1.5">
					{#each quoteRows as { key, group, groupOpen, groupListId, label } (key)}
						<li class="min-w-0 rounded-lg border border-dashed border-border bg-muted/30">
							<button
								type="button"
								class="flex min-h-11 w-full min-w-0 items-center gap-2 rounded-lg px-3 text-left text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
								aria-expanded={groupOpen}
								aria-controls={groupListId}
								onclick={() => (quoteGroupsOpen = { ...quoteGroupsOpen, [key]: !groupOpen })}
							>
								<ChevronRight
									class={cn(
										'size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none',
										groupOpen && 'rotate-90'
									)}
									aria-hidden="true"
								/>
								<span class="min-w-0 flex-1 truncate">{label}</span>
								<span class="shrink-0 text-xs text-muted-foreground tabular-nums">
									{group.notes.length} {group.notes.length === 1 ? 'quote' : 'quotes'}
								</span>
							</button>
							{#if groupOpen}
								<ul id={groupListId} class="space-y-2 px-2 pb-2">
									{#each group.notes as note (note.id)}
										<StudyNoteRow
											{note}
											shortName={shortName(note.sourceId)}
											source={sourceFor(note.sourceId)}
											{isOwner}
											showSource={false}
											{attachChoices}
											onChanged={onChanged}
											onCopied={flash}
										/>
									{/each}
								</ul>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}
</section>
