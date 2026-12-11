<script lang="ts">
	import { goto } from '$app/navigation';
	import CommentaryShelfHit from '#lib/components/commentary-shelf-hit.svelte';
	import PageHeader from '#lib/components/page-header.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		BY_BOOK_SORT_LABELS,
		BY_BOOK_SORTS,
		type ByBookListFilters,
		type ByBookSort,
		type ByBookSortDir,
		type ByBookTestamentFilter
	} from '#lib/types/sermons.ts';
	import {
		byBookFiltersToSearchParams,
		defaultSortDir,
		librarySearchPassageHref,
		partitionCommentaryHits,
		sermonsListByBookHref
	} from '#lib/sermons/by-book.ts';
	import { formatYmdMediumChicago } from '#lib/invoicing/chicago-date.ts';
	import { cn } from '#lib/utils.ts';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import FileText from '@lucide/svelte/icons/file-text';
	import Mic from '@lucide/svelte/icons/mic';
	import Star from '@lucide/svelte/icons/star';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let expandedBook = $state<string | null>(null);
	let alsoOpenFor = $state<string | null>(null);

	function pushFilters(patch: Partial<ByBookListFilters>) {
		const next: ByBookListFilters = { ...data.filters, ...patch };
		if (patch.sort != null && patch.sortDir == null) {
			next.sortDir = defaultSortDir(patch.sort);
		}
		const qs = byBookFiltersToSearchParams(next).toString();
		void goto(`/studies/by-book${qs ? `?${qs}` : ''}`, { keepFocus: true, noScroll: true });
	}

	function toggleSort(sort: ByBookSort) {
		if (data.filters.sort === sort) {
			const flip: ByBookSortDir = data.filters.sortDir === 'asc' ? 'desc' : 'asc';
			pushFilters({ sortDir: flip });
			return;
		}
		pushFilters({ sort, sortDir: defaultSortDir(sort) });
	}

	function toggleTestament(t: Exclude<ByBookTestamentFilter, null>) {
		pushFilters({ testament: data.filters.testament === t ? null : t });
	}

	function toggleExpand(bibleBook: string) {
		if (expandedBook === bibleBook) {
			expandedBook = null;
			alsoOpenFor = null;
			return;
		}
		expandedBook = bibleBook;
		alsoOpenFor = null;
	}
</script>

<svelte:head>
	<title>Sermons by book — ppp</title>
</svelte:head>

<div class="mx-auto max-w-3xl px-4 py-6 pb-tabbar md:px-6 md:py-8">
	<PageHeader
		title="Sermons"
		subtitle="Bible-book spine — sermons, papers, and commentaries on the shelf."
	></PageHeader>

	{#if data.loadError}
		<p class="mt-4 text-sm text-destructive" role="alert">{data.loadError}</p>
	{/if}

	<p class="mt-4 text-sm text-muted-foreground">
		{data.summary.sermonTotal} sermon{data.summary.sermonTotal === 1 ? '' : 's'}
		· {data.summary.commentaryTotal} active commentar{data.summary.commentaryTotal === 1
			? 'y'
			: 'ies'}
		· {data.summary.fourStarTotal} at 4★+
	</p>

	<div
		class="sticky top-0 z-10 -mx-4 mt-4 border-b border-border bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 md:-mx-6 md:px-6"
	>
		<div class="flex flex-wrap gap-1.5">
			{#each BY_BOOK_SORTS as sort (sort)}
				{@const active = data.filters.sort === sort}
				<button
					type="button"
					class={cn(
						'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
						active
							? 'border-foreground bg-foreground text-background'
							: 'border-border text-muted-foreground hover:bg-muted/80'
					)}
					onclick={() => toggleSort(sort)}
					aria-pressed={active}
					title={active
						? `Sorted ${data.filters.sortDir === 'asc' ? 'low→high / Genesis→Rev' : 'high→low / Rev→Genesis'} — tap to flip`
						: `Sort by ${BY_BOOK_SORT_LABELS[sort]}`}
				>
					{BY_BOOK_SORT_LABELS[sort]}
					{#if active}
						<span class="opacity-80">{data.filters.sortDir === 'asc' ? '↑' : '↓'}</span>
					{/if}
				</button>
			{/each}
		</div>

		<div class="mt-2 flex flex-wrap gap-1.5">
			<button
				type="button"
				class={cn(
					'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
					data.filters.testament === 'ot'
						? 'border-foreground bg-foreground text-background'
						: 'border-border text-muted-foreground hover:bg-muted/80'
				)}
				onclick={() => toggleTestament('ot')}
				aria-pressed={data.filters.testament === 'ot'}
			>
				OT
			</button>
			<button
				type="button"
				class={cn(
					'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
					data.filters.testament === 'nt'
						? 'border-foreground bg-foreground text-background'
						: 'border-border text-muted-foreground hover:bg-muted/80'
				)}
				onclick={() => toggleTestament('nt')}
				aria-pressed={data.filters.testament === 'nt'}
			>
				NT
			</button>
			<button
				type="button"
				class={cn(
					'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
					data.filters.hasSermons
						? 'border-foreground bg-foreground text-background'
						: 'border-border text-muted-foreground hover:bg-muted/80'
				)}
				onclick={() => pushFilters({ hasSermons: !data.filters.hasSermons })}
				aria-pressed={data.filters.hasSermons}
			>
				Has sermons
			</button>
			<button
				type="button"
				class={cn(
					'rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors',
					data.filters.hasFourStar
						? 'border-foreground bg-foreground text-background'
						: 'border-border text-muted-foreground hover:bg-muted/80'
				)}
				onclick={() => pushFilters({ hasFourStar: !data.filters.hasFourStar })}
				aria-pressed={data.filters.hasFourStar}
			>
				Has 4★+
			</button>
		</div>
	</div>

	<p class="mt-3 text-xs text-muted-foreground">
		{data.rows.length} book{data.rows.length === 1 ? '' : 's'} shown
	</p>

	<ul class="mt-2 divide-y divide-border rounded-lg border border-border bg-card">
		{#each data.rows as row (row.bibleBook)}
			{@const open = expandedBook === row.bibleBook}
			<li class="text-card-foreground">
				<div class="flex items-stretch gap-0">
					<button
						type="button"
						class="flex min-h-12 min-w-0 flex-1 items-center gap-2 px-3 py-2.5 text-left transition-colors hover:bg-muted/50"
						onclick={() => toggleExpand(row.bibleBook)}
						aria-expanded={open}
					>
						<ChevronDown
							class={cn(
								'size-4 shrink-0 text-muted-foreground transition-transform',
								open && 'rotate-180'
							)}
							aria-hidden="true"
						/>
						<span class="min-w-0 flex-1 truncate text-sm font-medium tracking-tight">
							{row.bibleBook}
						</span>
						<span
							class="flex shrink-0 items-center gap-2.5 text-xs text-muted-foreground tabular-nums"
							aria-label={`${row.latestSermonOn ? `Latest sermon ${formatYmdMediumChicago(row.latestSermonOn)}, ` : ''}${row.paperCount} papers, ${row.commentaryCount} active commentaries${row.fourStarCount > 0 ? `, ${row.fourStarCount} at 4 stars or higher` : ''}`}
						>
							{#if row.latestSermonOn}
								<time
									datetime={row.latestSermonOn}
									class="text-muted-foreground"
									title="Most recent sermon"
								>
									{formatYmdMediumChicago(row.latestSermonOn)}
								</time>
							{/if}
							<span class="inline-flex items-center gap-1" title="Commentaries">
								<BookOpen class="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
								{row.commentaryCount}
							</span>
							{#if row.fourStarCount > 0}
								<span
									class="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300"
									title="4★+ commentaries"
								>
									<Star
										class="size-3.5 shrink-0 fill-amber-500 text-amber-600 dark:text-amber-400"
										aria-hidden="true"
									/>
									{row.fourStarCount}
								</span>
							{/if}
						</span>
					</button>
					<div class="flex shrink-0 items-center gap-0.5 border-l border-border px-1">
						<Button
							variant="ghost"
							size="sm"
							href={`/studies/papers?bible_book=${encodeURIComponent(row.bibleBook)}`}
							aria-label={`${row.paperCount} papers on ${row.bibleBook}`}
							title="Papers"
							class="h-8 gap-1 px-2 text-muted-foreground"
						>
							<FileText class="size-3.5 shrink-0" aria-hidden="true" />
							<span class="text-xs font-semibold tabular-nums">{row.paperCount}</span>
						</Button>
						{#if row.sermonCount > 0}
							<Button
								variant="ghost"
								size="sm"
								href={sermonsListByBookHref(row.bibleBook)}
								aria-label={`${row.sermonCount} sermons on ${row.bibleBook}`}
								title="Sermons list"
								class="h-8 gap-1 px-2 text-muted-foreground"
							>
								<Mic class="size-3.5 shrink-0" aria-hidden="true" />
								<span class="text-xs font-semibold tabular-nums">{row.sermonCount}</span>
							</Button>
						{/if}
						<Button
							variant="ghost"
							size="icon-sm"
							href={librarySearchPassageHref(row.bibleBook)}
							aria-label={`Find ${row.bibleBook} in library`}
							title="Find in library"
						>
							<BookOpen class="size-4" />
						</Button>
					</div>
				</div>

				{#if open}
					{@const shelf = partitionCommentaryHits(row.commentaries)}
					<div class="border-t border-border bg-muted/20 px-3 py-2.5">
						{#if row.commentaries.length === 0}
							<p class="text-xs text-muted-foreground">No commentaries tagged for this book.</p>
						{:else}
							{#if shelf.active.length > 0}
								<p class="text-xs font-medium text-muted-foreground">
									{shelf.parked.length > 0 ? 'Active' : 'Commentaries'}
								</p>
								<ul class="mt-1 space-y-0.5">
									{#each shelf.active as hit (`${hit.kind}-${hit.essayId ?? hit.bookId}`)}
										<li>
											<CommentaryShelfHit {hit} isOwner={data.isOwner} />
										</li>
									{/each}
								</ul>
							{/if}
							{#if shelf.parked.length > 0}
								<details class="group mt-2">
									<summary
										class="flex cursor-pointer list-none items-center gap-1 text-xs font-medium text-muted-foreground [&::-webkit-details-marker]:hidden"
									>
										<ChevronDown
											class="size-3.5 transition-transform group-open:rotate-180"
											aria-hidden="true"
										/>
										Dismissed ({shelf.parked.length})
									</summary>
									<ul class="mt-1 space-y-0.5">
										{#each shelf.parked as hit (`${hit.kind}-${hit.essayId ?? hit.bookId}`)}
											<li class="rounded-md bg-muted/40">
												<CommentaryShelfHit {hit} isOwner={data.isOwner} />
											</li>
										{/each}
									</ul>
								</details>
							{/if}
						{/if}

						{#if row.alsoOnShelf.length > 0}
							<button
								type="button"
								class="mt-2.5 flex w-full items-center gap-1 text-left text-xs font-medium text-muted-foreground hover:text-foreground"
								onclick={() => {
									alsoOpenFor = alsoOpenFor === row.bibleBook ? null : row.bibleBook;
								}}
								aria-expanded={alsoOpenFor === row.bibleBook}
							>
								<ChevronDown
									class={cn(
										'size-3.5 transition-transform',
										alsoOpenFor === row.bibleBook && 'rotate-180'
									)}
									aria-hidden="true"
								/>
								Also on shelf ({row.alsoOnShelf.length})
							</button>
							{#if alsoOpenFor === row.bibleBook}
								<ul class="mt-1 space-y-0.5">
									{#each row.alsoOnShelf as hit (`${hit.kind}-${hit.essayId ?? hit.bookId}`)}
										<li>
											<a
												href={hit.href}
												class="flex items-start gap-3 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-muted/60"
											>
												<span class="min-w-0 flex-1">
													<span class="block truncate font-medium tracking-tight">
														{hit.title}{#if hit.kind === 'essay'}
															<span
																class="ml-1 text-[10px] font-normal tracking-wide text-muted-foreground uppercase"
																>essay</span
															>
														{/if}
													</span>
													{#if hit.authorShort}
														<span class="mt-0.5 block truncate text-xs text-muted-foreground"
															>{hit.authorShort}</span
														>
													{/if}
												</span>
												{#if hit.kind !== 'essay' && hit.genre}
													<span
														class="max-w-[7.5rem] shrink-0 truncate pt-0.5 text-xs text-muted-foreground"
														title={hit.genre}>{hit.genre}</span
													>
												{/if}
											</a>
										</li>
									{/each}
								</ul>
							{/if}
						{/if}
					</div>
				{/if}
			</li>
		{:else}
			<li class="px-4 py-8 text-center text-sm text-muted-foreground">
				No books match these filters.
			</li>
		{/each}
	</ul>
</div>
