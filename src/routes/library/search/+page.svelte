<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import PageHeader from '#lib/components/page-header.svelte';
	import Search from '@lucide/svelte/icons/search';
	import X from '@lucide/svelte/icons/x';
	import {
		ESSAY_SEARCH_KINDS,
		ESSAY_SEARCH_KIND_LABELS,
		essaySearchHref,
		formatContributors,
		formatEssayPages,
		formatResultRange
	} from '#lib/library/essay-search.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const params = $derived(data.params);
	const lastPage = $derived(Math.max(1, Math.ceil(data.total / data.pageSize)));

	const selectClass =
		'h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground shadow-xs focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50';
</script>

<svelte:head>
	<title>Search inside books · Library</title>
</svelte:head>

<div class="mx-auto w-full max-w-4xl px-4 py-6 md:px-6">
	<PageHeader
		back={{ href: '/library', label: 'Library' }}
		title="Search inside books"
		subtitle="Articles, entries and chapters by title or contributor"
	/>

	<!-- Plain GET form: the URL is the source of truth, so results are shareable and back/forward just work. -->
	<form method="GET" action="/library/search" class="mt-5 flex flex-col gap-3">
		<div class="flex flex-col gap-2 sm:flex-row">
			<Input
				name="q"
				type="search"
				value={params.q}
				placeholder="Title or topic — e.g. justification, Dead Sea Scrolls"
				aria-label="Article title or topic"
				class="flex-1"
				autofocus
			/>
			<Button type="submit" class="gap-2"><Search class="size-4" /> Search</Button>
		</div>

		<div class="grid gap-2 sm:grid-cols-3">
			<label class="flex flex-col gap-1 text-xs text-muted-foreground">
				Contributor
				<Input
					name="person"
					value={params.person}
					placeholder="e.g. Wright"
					aria-label="Contributor name"
				/>
			</label>
			<label class="flex flex-col gap-1 text-xs text-muted-foreground">
				Series
				<select name="series_id" class={selectClass} value={params.seriesId ?? ''}>
					<option value="">Any series</option>
					{#each data.seriesOptions as s (s.id)}
						<option value={s.id} selected={s.id === params.seriesId}>
							{s.name} ({s.count.toLocaleString()})
						</option>
					{/each}
				</select>
			</label>
			<label class="flex flex-col gap-1 text-xs text-muted-foreground">
				Type
				<select name="kind" class={selectClass} value={params.kind ?? ''}>
					<option value="">Any type</option>
					{#each ESSAY_SEARCH_KINDS as k (k)}
						<option value={k} selected={k === params.kind}>{ESSAY_SEARCH_KIND_LABELS[k]}</option>
					{/each}
				</select>
			</label>
		</div>

		{#if params.bookId}
			<input type="hidden" name="book_id" value={params.bookId} />
		{/if}
		{#if params.includeUnowned}
			<input type="hidden" name="include_unowned" value="true" />
		{/if}
	</form>

	{#if params.bookId}
		<p class="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
			Only inside
			<span class="rounded-md border border-border bg-muted/50 px-2 py-0.5 text-foreground">
				{data.scopeBookLabel ?? 'one book'}
			</span>
			<a
				href={essaySearchHref({ ...params, bookId: null, page: 1 })}
				class="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline"
			>
				<X class="size-3.5" /> Search all books
			</a>
		</p>
	{/if}

	<div class="mt-6">
		{#if !data.hasCriteria}
			<div class="rounded-xl border border-dashed border-border p-8 text-center">
				<Search class="mx-auto size-8 text-muted-foreground" />
				<p class="mt-3 text-sm text-muted-foreground">
					Search the article lists of your dictionaries, edited volumes and the Harvard Classics.
					Looking for a book itself? Use the
					<a href="/library" class="text-primary underline-offset-2 hover:underline">
						main library search
					</a>.
				</p>
			</div>
		{:else if data.results.length === 0}
			<div class="rounded-xl border border-dashed border-border p-8 text-center">
				<Search class="mx-auto size-8 text-muted-foreground" />
				<p class="mt-3 text-sm text-muted-foreground">No articles match these filters.</p>
			</div>
		{:else}
			<p class="mb-2 text-sm text-muted-foreground" aria-live="polite">
				{formatResultRange(data.total, params.page, data.pageSize)}
			</p>
			<ul class="flex flex-col gap-2">
				{#each data.results as hit (hit.id)}
					{@const pages = formatEssayPages(hit.page_start, hit.page_end)}
					{@const who = formatContributors(hit.contributors)}
					<li>
						<a
							href={`/library/books/${hit.book_id}#essay-${hit.id}`}
							data-sveltekit-preload-data="hover"
							class="block rounded-xl border border-border bg-card px-3 py-2.5 text-card-foreground transition-colors hover:border-ring/50"
						>
							<p class="text-sm leading-snug font-medium text-foreground">{hit.essay_title}</p>
							{#if who}
								<p class="mt-0.5 text-xs text-muted-foreground">{who}</p>
							{/if}
							<p class="mt-0.5 text-xs text-muted-foreground">
								in
								<span class="text-foreground/80">
									{hit.book_title?.trim() || '(untitled volume)'}{hit.volume_number
										? `, vol. ${hit.volume_number}`
										: ''}
								</span>
								{#if pages}
									<span>· p. {pages}</span>
								{/if}
								<span
									class="ml-1 rounded bg-muted px-1.5 py-0.5 text-[0.65rem] tracking-wide uppercase"
								>
									{ESSAY_SEARCH_KIND_LABELS[hit.kind]}
								</span>
							</p>
						</a>
					</li>
				{/each}
			</ul>

			{#if lastPage > 1}
				<nav class="mt-5 flex items-center justify-between gap-2" aria-label="Pagination">
					{#if params.page > 1}
						<Button variant="outline" href={essaySearchHref({ ...params, page: params.page - 1 })}>
							Previous
						</Button>
					{:else}
						<span></span>
					{/if}
					<span class="text-sm text-muted-foreground">Page {params.page} of {lastPage}</span>
					{#if params.page < lastPage}
						<Button variant="outline" href={essaySearchHref({ ...params, page: params.page + 1 })}>
							Next
						</Button>
					{:else}
						<span></span>
					{/if}
				</nav>
			{/if}
		{/if}
	</div>
</div>
