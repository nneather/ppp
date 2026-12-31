<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto, invalidate } from '$app/navigation';
	import type { SubmitFunction } from '$app/forms';
	import PageHeader from '#lib/components/page-header.svelte';
	import SermonFormSheet from '#lib/components/sermon-form-sheet.svelte';
	import StudyNotesPanel from '#lib/components/study-notes-panel.svelte';
	import StudySourcesPanel from '#lib/components/study-sources-panel.svelte';
	import SectionCard from '#lib/components/section-card.svelte';
	import { createStudyLive } from '#lib/studies/study-live.svelte.ts';
	import { keepScrollAnchored } from '#lib/ui/scroll-anchor.ts';
	import ConfirmDialog from '#lib/components/confirm-dialog.svelte';
	import OverflowMenu from '#lib/components/overflow-menu.svelte';
	import HotkeyLabel from '#lib/components/hotkey-label.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { formatYmdMediumChicago } from '#lib/invoicing/chicago-date.ts';
	import { parsePassageDisplay } from '#lib/sermons/passage-parse.ts';
	import Pencil from '@lucide/svelte/icons/pencil';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	type FormShape = { kind?: string; message?: string; success?: boolean };
	const f = $derived((form ?? null) as FormShape | null);

	const sermonKey = $derived(`app:sermons:sermon:${data.sermon.id}`);
	const title = $derived(
		data.sermon.passage_display?.trim() || data.sermon.topic?.trim() || 'Sermon'
	);

	/** Sources and notes with in-place card updates; no page reload for taps ([414]). */
	const live = createStudyLive({
		sources: () => data.sources,
		notes: () => data.notes,
		parentKind: () => 'sermon',
		parentId: () => data.sermon.id,
		invalidateKey: () => sermonKey
	});

	let readingSourceId = $state<string | null>(null);
	const primaryBibleBook = $derived(
		parsePassageDisplay(data.sermon.passage_display ?? '')[0]?.bible_book ?? null
	);

	let sheetOpen = $state(false);
	let deleteOpen = $state(false);
	let deletePending = $state(false);
	let deleteFormEl = $state<HTMLFormElement | null>(null);

	const sheetError = $derived.by(() => {
		if (!f || f.success === true) return null;
		if (f.kind === 'updateSermon') return f.message ?? null;
		return null;
	});

	const actionError = $derived.by(() => {
		if (!f || f.success === true) return null;
		if (f.kind === 'softDeleteSermon') return f.message ?? null;
		return null;
	});

	async function refresh() {
		await keepScrollAnchored(() => invalidate(sermonKey));
	}

	const deleteEnhance: SubmitFunction = () => {
		deletePending = true;
		return async ({ result, update }) => {
			deletePending = false;
			await update({ navigate: false, reset: false });
			if (result.type === 'success') {
				deleteOpen = false;
				await goto('/studies/sermons');
			}
		};
	};
</script>

<svelte:head>
	<title>{title} — Sermons — ppp</title>
</svelte:head>

<div class="mx-auto max-w-3xl px-4 py-6 pb-tabbar md:px-6 md:py-8">
	<PageHeader title={title} back={{ href: '/studies/sermons', label: 'Sermons' }}>
		{#snippet meta()}
			<div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
				<time datetime={data.sermon.preached_on}>{formatYmdMediumChicago(data.sermon.preached_on)}</time>
				{#if data.sermon.venue_name}
					<span aria-hidden="true">·</span>
					<span>{data.sermon.venue_name}</span>
				{/if}
				{#if data.sermon.topical}
					<span aria-hidden="true">·</span>
					<span>Topical</span>
				{/if}
				{#if data.sermon.topic?.trim() && data.sermon.passage_display?.trim()}
					<span aria-hidden="true">·</span>
					<span>{data.sermon.topic}</span>
				{/if}
			</div>
		{/snippet}
		{#snippet actions()}
			{#if data.isOwner}
				<div class="flex items-center gap-2">
					<Button
						type="button"
						variant="outline"
						class="min-h-11 flex-1 gap-2 md:min-h-9 md:flex-none"
						hotkey="e"
						onclick={() => (sheetOpen = true)}
					>
						<Pencil class="size-4" />
						<HotkeyLabel label="Edit" mnemonic="e" />
					</Button>
					<OverflowMenu
						label="More sermon actions"
						items={[{ label: 'Delete sermon…', destructive: true, onSelect: () => (deleteOpen = true) }]}
					/>
				</div>
			{/if}
		{/snippet}
	</PageHeader>

	{#if data.loadError}
		<p class="mt-4 text-sm text-destructive" role="alert">{data.loadError}</p>
	{/if}
	{#if actionError}
		<p class="mt-4 text-sm text-destructive" role="alert">{actionError}</p>
	{/if}

	{#if data.sermon.notes}
		<SectionCard
			title="Sermon notes"
			id={`sermon-notes-${data.sermon.id}`}
			storageKey="ppp.studies.section.study-notes-text"
		>
			<p class="text-sm whitespace-pre-wrap wrap-anywhere">{data.sermon.notes}</p>
		</SectionCard>
	{/if}

	<StudyNotesPanel
		parentKind="sermon"
		parentId={data.sermon.id}
		{live}
		isOwner={data.isOwner}
		{primaryBibleBook}
		bind:readingSourceId
		form={f}
	/>

	<StudySourcesPanel
		parentKind="sermon"
		parentId={data.sermon.id}
		passageDisplay={data.sermon.passage_display}
		{live}
		orphanSources={data.orphanSources}
		groups={data.groups}
		setNames={data.setNames}
		isOwner={data.isOwner}
		srcQ={data.srcQ}
		bookHits={data.bookHits}
		essayHits={data.essayHits}
		sectionCandidateCount={data.sectionCandidateCount}
		footnotePages={data.footnotePages}
		systematics={data.systematics}
		systematicsQueries={data.systematicsQueries}
		topical={data.sermon.topical}
		commentaryShelves={data.commentaryShelves}
		{readingSourceId}
		onReadingNow={(sourceId) => (readingSourceId = sourceId)}
		form={f}
	/>
</div>

{#if data.isOwner}
	<SermonFormSheet
		bind:open={sheetOpen}
		mode="edit"
		sermon={data.sermon}
		venues={data.venues}
		errorMessage={sheetError}
		onSaved={refresh}
	/>

	<form
		bind:this={deleteFormEl}
		method="POST"
		action="?/softDeleteSermon"
		use:enhance={deleteEnhance}
		class="hidden"
	>
		<input type="hidden" name="sermon_id" value={data.sermon.id} />
	</form>
	<ConfirmDialog
		bind:open={deleteOpen}
		title="Delete sermon?"
		description={`Soft-delete “${title}”? Attached library books stay in the catalog.`}
		confirmLabel="Delete"
		pending={deletePending}
		onConfirm={() => deleteFormEl?.requestSubmit()}
	/>
{/if}
