<script lang="ts" module>
	export type SystematicsSort = 'systematic' | 'verse';
	export const SYSTEMATICS_SORTS = [
		{ id: 'systematic' as const, label: 'By systematic' },
		{ id: 'verse' as const, label: 'By verse' }
	];
</script>

<script lang="ts">
	import { browser } from '$app/env';
	import { untrack } from 'svelte';
	import SegmentedControl from '#lib/components/segmented-control.svelte';
	import SystematicPassageCard from '#lib/components/systematic-passage-card.svelte';
	import type { SystematicSetBlock } from '#lib/library/outline.ts';
	import {
		appendSystematicsPassages,
		type SystematicsPassageQuery
	} from '#lib/library/systematics-passage-params.ts';
	import type { SystematicCardModel } from '#lib/studies/systematics-cards.ts';
	import {
		dismissedSystematicCount,
		systematicDisplayCards
	} from '#lib/studies/systematics-cards.ts';
	import {
		loadDismissedSystematicRefs,
		saveDismissedSystematicRefs
	} from '#lib/studies/systematics-dismiss.ts';
	import {
		loadUsingSystematicRefs,
		saveUsingSystematicRefs
	} from '#lib/studies/systematics-using.ts';

	let {
		blocks,
		passages = [],
		parentField = null,
		parentId = null,
		showDismissed = $bindable(false),
		dismissedTotal = $bindable(0),
		externalDismissToggle = false,
		sort = $bindable<SystematicsSort>('systematic'),
		externalSortToggle = false
	}: {
		blocks: SystematicSetBlock[];
		/** Every passage the blocks were loaded for. Deferred cards refetch with these. */
		passages?: SystematicsPassageQuery[];
		/** When set with parentId, Attach marks that one hit in use on this study. */
		parentField?: 'paper_id' | 'sermon_id' | null;
		parentId?: string | null;
		/** Bind from a parent menu (externalDismissToggle) or leave local. */
		showDismissed?: boolean;
		/** Out: dismissed hit count. */
		dismissedTotal?: number;
		/** The parent's ⋯ menu owns Show dismissed; hide the inline toggle. */
		externalDismissToggle?: boolean;
		/** By systematic | By verse. Bind it when the parent shows the switch ([412]). */
		sort?: SystematicsSort;
		/** The parent's section toolbar shows the sort switch; hide the inline one. */
		externalSortToggle?: boolean;
	} = $props();

	let dismissed = $state<Set<string>>(new Set());
	let using = $state<Set<string>>(new Set());
	let loadedBlocks = $state<SystematicSetBlock[] | null>(null);
	let loadingKey = $state<string | null>(null);

	const viewBlocks = $derived(loadedBlocks ?? blocks);

	// Reset only when the hits themselves change (another passage), not when a
	// page refresh hands over an equal array ([412]): keeps By verse and any
	// pointers already loaded.
	const blocksKey = $derived(
		blocks
			.map((block) => `${block.seriesId ?? block.bookId ?? block.seriesName}:${block.pointerCount}`)
			.join('|')
	);
	let seenBlocksKey: string | null = null;
	$effect(() => {
		const key = blocksKey;
		untrack(() => {
			if (seenBlocksKey !== null && seenBlocksKey !== key) {
				loadedBlocks = null;
				sort = 'systematic';
			}
			seenBlocksKey = key;
		});
	});

	// By verse needs every pointer; deferred sets load once it is chosen.
	$effect(() => {
		if (sort !== 'verse' || !viewBlocks.some((block) => block.deferred)) return;
		untrack(() => void loadPointers(null, true));
	});

	$effect(() => {
		const id = parentId;
		showDismissed = false;
		if (!browser || !id) {
			dismissed = new Set();
			using = new Set();
			return;
		}
		dismissed = loadDismissedSystematicRefs(id);
		using = loadUsingSystematicRefs(id);
	});

	function persist(next: Set<string>) {
		dismissed = next;
		if (browser && parentId) saveDismissedSystematicRefs(parentId, next);
	}

	function dismissRef(refId: string) {
		const next = new Set(dismissed);
		next.add(refId);
		persist(next);
	}

	function restoreRef(refId: string) {
		const next = new Set(dismissed);
		next.delete(refId);
		persist(next);
	}

	function persistUsing(next: Set<string>) {
		using = next;
		if (browser && parentId) saveUsingSystematicRefs(parentId, next);
	}

	function attachRef(refId: string) {
		const next = new Set(using);
		next.add(refId);
		persistUsing(next);
	}

	function detachRef(refId: string) {
		const next = new Set(using);
		next.delete(refId);
		persistUsing(next);
	}

	async function loadPointers(card: SystematicCardModel | null, full: boolean) {
		if (passages.length === 0) return;
		const key = full ? '__all__' : (card?.key ?? '__all__');
		if (loadingKey === key) return;
		loadingKey = key;
		const params = new URLSearchParams({ full: '1' });
		appendSystematicsPassages(params, passages);
		if (!full && card?.seriesId) params.set('series_id', card.seriesId);
		else if (!full && card?.bookId) params.set('book_id', card.bookId);
		try {
			const res = await fetch(`/library/systematics.json?${params}`);
			if (!res.ok) return;
			const body = (await res.json()) as { blocks?: SystematicSetBlock[] };
			const incoming = body.blocks ?? [];
			if (full || !card) {
				loadedBlocks = incoming;
				return;
			}
			const match = incoming[0];
			if (!match) return;
			loadedBlocks = viewBlocks.map((block) =>
				(block.seriesId ?? block.bookId ?? block.seriesName) === card.key ? match : block
			);
		} finally {
			if (loadingKey === key) loadingKey = null;
		}
	}

	const dismissedCount = $derived(dismissedSystematicCount(viewBlocks, dismissed));
	$effect(() => {
		dismissedTotal = dismissedCount;
	});
	const cards = $derived(systematicDisplayCards(viewBlocks, sort, dismissed, showDismissed));
</script>

{#if viewBlocks.length === 0}
	<p class="text-sm text-muted-foreground">No systematic theology index hits for this passage.</p>
{:else}
	{#if !externalSortToggle || (dismissedCount > 0 && !externalDismissToggle)}
		<div class="mb-3 flex flex-wrap items-center gap-2">
			{#if !externalSortToggle}
				<SegmentedControl
					options={SYSTEMATICS_SORTS}
					value={sort}
					label="Sort systematic theologies"
					onSelect={(next) => (sort = next)}
				/>
			{/if}
			{#if dismissedCount > 0 && !externalDismissToggle}
				<button
					type="button"
					class="min-h-11 rounded-md px-2 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline md:min-h-9"
					aria-pressed={showDismissed}
					onclick={() => (showDismissed = !showDismissed)}
				>
					Show dismissed ({dismissedCount})
				</button>
			{/if}
		</div>
	{/if}
	{#if cards.length === 0}
		<p class="text-sm text-muted-foreground">All hits dismissed.</p>
	{:else}
		<ul class="flex flex-col gap-2">
			{#each cards as card (card.key)}
				<li>
					<SystematicPassageCard
						title={card.title}
						meta={card.meta}
						span={card.span}
						rows={card.rows}
						hitCount={card.hitCount}
						loading={loadingKey === card.key || (sort === 'verse' && loadingKey === '__all__')}
						{parentField}
						{parentId}
						usingRefIds={[...using]}
						onAttach={attachRef}
						onDetach={detachRef}
						onDismiss={dismissRef}
						onRestore={restoreRef}
						onOpen={() => {
							if (card.deferred) void loadPointers(card, false);
						}}
					/>
				</li>
			{/each}
		</ul>
	{/if}
{/if}
