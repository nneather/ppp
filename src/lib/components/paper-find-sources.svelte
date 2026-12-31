<script lang="ts">
	import { browser } from '$app/env';
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import * as Sheet from '#lib/components/ui/sheet/index.ts';
	import CitationGuidanceBadge from '#lib/components/citation-guidance-badge.svelte';
	import {
		FIND_PAGE_SIZE,
		FIND_REASON_LABELS,
		targetKey,
		visibleHits,
		type FindHit,
		type FindReason,
		type FindSourcesResult
	} from '#lib/studies/find-sources.ts';
	import Search from '@lucide/svelte/icons/search';

	let {
		paperId,
		attachedBookIds = [],
		attachedEssayIds = [],
		onAdded
	}: {
		paperId: string;
		attachedBookIds?: string[];
		attachedEssayIds?: string[];
		onAdded: () => void | Promise<void>;
	} = $props();

	let open = $state(false);
	let sheetSide: 'right' | 'bottom' = $state('bottom');
	let loading = $state(false);
	let loadError = $state<string | null>(null);
	let result = $state<FindSourcesResult | null>(null);
	let words = $state('');
	let shown = $state(FIND_PAGE_SIZE);
	let expanded = $state<Set<string>>(new Set());
	let pendingKey = $state<string | null>(null);
	let rowError = $state<{ key: string; message: string } | null>(null);
	let loadGen = 0;

	/** Hits attached from this drawer, or by any other route since the list loaded. */
	let addedKeys = $state<Set<string>>(new Set());
	const attachedKeys = $derived(
		new Set([
			...attachedBookIds.map((id) => targetKey('book', id)),
			...attachedEssayIds.map((id) => targetKey('essay', id)),
			...addedKeys
		])
	);
	const remaining = $derived((result?.hits ?? []).filter((hit) => !attachedKeys.has(hit.key)));
	const visible = $derived(visibleHits(remaining, shown));

	$effect(() => {
		if (!browser) return;
		const mq = window.matchMedia('(min-width: 768px)');
		const sync = () => {
			sheetSide = mq.matches ? 'right' : 'bottom';
		};
		sync();
		mq.addEventListener('change', sync);
		return () => mq.removeEventListener('change', sync);
	});

	async function load(typed: string | null) {
		const gen = ++loadGen;
		loading = true;
		loadError = null;
		try {
			const params = new URLSearchParams({ paper_id: paperId });
			if (typed?.trim()) params.set('q', typed.trim());
			const res = await fetch(`/studies/find-sources.json?${params}`);
			if (!res.ok) throw new Error('Could not load suggestions.');
			const body = (await res.json()) as FindSourcesResult;
			if (gen !== loadGen) return;
			result = body;
			if (!typed?.trim()) words = body.keywords.join(' ');
			shown = FIND_PAGE_SIZE;
			expanded = new Set();
			addedKeys = new Set();
			if (body.error) loadError = body.error;
		} catch (e) {
			if (gen === loadGen) loadError = e instanceof Error ? e.message : 'Could not load suggestions.';
		} finally {
			if (gen === loadGen) loading = false;
		}
	}

	let wasOpen = false;
	$effect(() => {
		const isOpen = open;
		if (isOpen && !wasOpen) void load(result ? words : null);
		wasOpen = isOpen;
	});

	function toggle(key: string) {
		const next = new Set(expanded);
		if (next.has(key)) next.delete(key);
		else next.add(key);
		expanded = next;
	}

	function enhanceFor(hit: FindHit): SubmitFunction {
		return () => {
			pendingKey = hit.key;
			rowError = null;
			return async ({ result: res, update }) => {
				pendingKey = null;
				if (res.type === 'success') {
					addedKeys = new Set([...addedKeys, hit.key]);
					await update({ navigate: false, refreshAll: false, reset: false });
					await onAdded();
					return;
				}
				const message =
					res.type === 'failure' && res.data && typeof res.data === 'object'
						? String((res.data as { message?: string }).message ?? 'Could not add.')
						: 'Could not add.';
				// Already attached elsewhere: treat as done.
				if (/already attached/i.test(message)) addedKeys = new Set([...addedKeys, hit.key]);
				else rowError = { key: hit.key, message };
				await update({ navigate: false, refreshAll: false, reset: false });
			};
		};
	}

	const reasonClass: Record<FindReason, string> = {
		exact: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
		commentary: 'bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200',
		chapter: 'bg-muted text-muted-foreground',
		title: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
		outline: 'bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200'
	};
</script>

<Button type="button" variant="outline" class="gap-2" onclick={() => (open = true)}>
	<Search class="size-4" />
	Find sources
</Button>

<Sheet.Root bind:open>
	<!-- No auto-focus: on a phone it would pop the keyboard before any result shows. -->
	<Sheet.Content
		side={sheetSide}
		class="flex max-h-[85dvh] w-full flex-col gap-0 sm:max-w-lg md:max-h-none"
		onOpenAutoFocus={(event) => event.preventDefault()}
	>
		<Sheet.Header class="shrink-0 border-b border-border pb-3">
			<Sheet.Title>Find sources</Sheet.Title>
			<Sheet.Description class="text-xs text-muted-foreground">
				{#if result?.passageLabel}
					{result.passageLabel}.
				{/if}
				<span class="hidden md:inline">
					Ranked from commentary tags, the scripture index, article titles, and outlines. Books
					already on this paper are left out.
				</span>
			</Sheet.Description>
			<form
				class="mt-2 flex items-center gap-2"
				onsubmit={(event) => {
					event.preventDefault();
					void load(words);
				}}
			>
				<Input
					type="text"
					bind:value={words}
					placeholder="Words for titles and outlines"
					aria-label="Words to match in article titles and outlines"
					class="h-8 text-sm"
				/>
				<Button type="submit" variant="outline" size="sm" label="Search" disabled={loading} />
			</form>
		</Sheet.Header>

		<div class="min-h-0 flex-1 overflow-y-auto px-4 py-3">
			{#if loading && !result}
				<p class="text-sm text-muted-foreground">Looking through the library…</p>
			{/if}
			{#if loadError}
				<p class="text-sm text-destructive" role="alert">{loadError}</p>
			{/if}

			{#if result && !loading && remaining.length === 0 && !loadError}
				<p class="text-sm text-muted-foreground">
					{#if !result.passageLabel && result.keywords.length === 0}
						Add a passage or a topic to the paper first.
					{:else if result.attachedHidden > 0 || addedKeys.size > 0}
						Everything found is already on this paper.
					{:else if (result.avoidedHidden ?? 0) > 0}
						Only sources marked dated matched, so they are hidden. Try other words.
					{:else}
						Nothing found. Try other words.
					{/if}
				</p>
			{/if}

			{#if visible.length > 0}
				<ul class="divide-y divide-border/70" class:opacity-60={loading}>
					{#each visible as hit (hit.key)}
						<li class="py-2.5">
							<div class="flex items-start gap-2">
								<button
									type="button"
									class="min-w-0 flex-1 text-left"
									aria-expanded={expanded.has(hit.key)}
									onclick={() => toggle(hit.key)}
								>
									<span class="block truncate text-sm font-medium tracking-tight" title={hit.title}>
										{hit.title}
									</span>
									{#if hit.subtitle}
										<span class="block truncate text-xs text-muted-foreground" title={hit.subtitle}>
											{hit.subtitle}
										</span>
									{/if}
									<span class="mt-1 flex flex-wrap gap-1">
										{#if hit.citationGuidance}
											<CitationGuidanceBadge guidance={hit.citationGuidance} note={hit.citationGuidanceNote} />
										{/if}
										{#each hit.reasons as reason (reason)}
											<span
												class="rounded-full px-1.5 py-0.5 text-[0.65rem] font-medium {reasonClass[reason]}"
											>
												{FIND_REASON_LABELS[reason]}
											</span>
										{/each}
									</span>
									{#if hit.details.length > 0}
										{#if expanded.has(hit.key)}
											{#each hit.details as line, i (i)}
												<span class="mt-1 block text-xs text-muted-foreground">{line}</span>
											{/each}
											{#if hit.moreDetails > 0}
												<span class="mt-1 block text-xs text-muted-foreground">
													+{hit.moreDetails} more kinds of match
												</span>
											{/if}
										{:else}
											<span class="mt-1 block truncate text-xs text-muted-foreground" title={hit.details[0]}>
												{hit.details[0]}
											</span>
										{/if}
									{/if}
								</button>
								<form
									method="POST"
									action="?/addPaperSource"
									use:enhance={enhanceFor(hit)}
									class="shrink-0"
								>
									<input type="hidden" name="paper_id" value={paperId} />
									<input
										type="hidden"
										name={hit.kind === 'essay' ? 'essay_id' : 'book_id'}
										value={hit.id}
									/>
									<Button
										type="submit"
										variant="outline"
										size="sm"
										label={pendingKey === hit.key ? 'Adding…' : 'Add'}
										disabled={pendingKey !== null}
									/>
								</form>
							</div>
							{#if rowError?.key === hit.key}
								<p class="mt-1 text-xs text-destructive" role="alert">{rowError.message}</p>
							{/if}
						</li>
					{/each}
				</ul>
				<div class="mt-3 flex flex-wrap items-center gap-3">
					{#if remaining.length > visible.length}
						<Button
							type="button"
							variant="ghost"
							size="sm"
							label={`Show ${Math.min(FIND_PAGE_SIZE, remaining.length - visible.length)} more (${remaining.length - visible.length} left)`}
							onclick={() => (shown += FIND_PAGE_SIZE)}
						/>
					{/if}
					{#if result && result.attachedHidden > 0}
						<span class="text-xs text-muted-foreground">
							{result.attachedHidden} already on this paper, hidden
						</span>
					{/if}
					{#if result && (result.avoidedHidden ?? 0) > 0}
						<span class="text-xs text-muted-foreground">
							{result.avoidedHidden} marked dated, hidden
						</span>
					{/if}
				</div>
			{/if}
		</div>
	</Sheet.Content>
</Sheet.Root>
