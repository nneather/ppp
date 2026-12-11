<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import PageHeader from '#lib/components/page-header.svelte';
	import * as Sheet from '#lib/components/ui/sheet/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Input } from '#lib/components/ui/input/index.ts';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Trash from '@lucide/svelte/icons/trash-2';
	import Upload from '@lucide/svelte/icons/upload';
	import type { WeekSermon, WeekView } from '#lib/types/weekends.ts';
	import type { ImportResult, WeekendActionResult } from '#lib/weekends/server/actions.ts';
	import {
		BUSY_LEVEL_LABELS,
		formatSundayLong,
		formatWeekSpan,
		formatWeekend,
		groupByMonth,
		isWholeWeekend,
		isSunday
	} from '#lib/weekends/weeks.ts';
	import { cn } from '#lib/utils.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	type AnyResult = Omit<WeekendActionResult, 'kind'> &
		Omit<ImportResult, 'kind'> & { kind: WeekendActionResult['kind'] };
	const actionForm = $derived(form as AnyResult | null);

	/** Square colors. Open is green ("free"); no-data is grey and hatched. */
	function levelClass(w: WeekView): string {
		if (w.no_data)
			return 'bg-muted/40 text-muted-foreground/60 bg-[repeating-linear-gradient(135deg,transparent_0_4px,rgba(127,127,127,0.12)_4px_6px)]';
		if (w.level === 'open')
			return 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-800';
		if (w.level === 'light')
			return 'bg-amber-200 text-amber-950 dark:bg-amber-700/70 dark:text-amber-50';
		return 'bg-rose-500 text-white dark:bg-rose-600';
	}

	function dotClass(w: WeekView): string {
		if (w.no_data) return 'bg-muted';
		if (w.level === 'open') return 'bg-emerald-400';
		if (w.level === 'light') return 'bg-amber-300';
		return 'bg-rose-500';
	}

	function sermonLabel(sm: WeekSermon): string {
		const venue = (sm.venue_name ?? 'Sermon').replace(/\s+Presbyterian$/, '');
		const detail = sm.passage_display || sm.topic;
		return detail ? `${venue} · ${detail}` : venue;
	}

	const OVERRIDE_OPTIONS = [
		{ value: 'auto', label: 'Auto' },
		{ value: 'open', label: 'Open' },
		{ value: 'light', label: 'Light' },
		{ value: 'busy', label: 'Busy' }
	] as const;

	const months = $derived(groupByMonth(data.weeks.map((w) => w.week_of)));
	const byWeek = $derived(new Map([...data.weeks, ...data.upcoming].map((w) => [w.week_of, w])));

	const counts = $derived({
		open: data.weeks.filter((w) => !w.no_data && w.level === 'open').length,
		light: data.weeks.filter((w) => w.level === 'light').length,
		busy: data.weeks.filter((w) => w.level === 'busy').length
	});

	// ── Week sheet ──────────────────────────────────────────────────────────
	let selectedKey = $state<string | null>(null);
	let sheetOpen = $state(false);
	let editingId = $state<string | null>(null);
	let pending = $state(false);
	const selected = $derived(selectedKey ? (byWeek.get(selectedKey) ?? null) : null);

	function openWeek(key: string) {
		selectedKey = key;
		editingId = null;
		sheetOpen = true;
	}

	// Deep link: /weekends?week=2026-11-15 opens that week.
	onMount(() => {
		const key = page.url.searchParams.get('week');
		if (key && isSunday(key)) openWeek(key);
	});

	const submitKeepOpen = () => {
		pending = true;
		return async ({ update }: { update: (o?: { reset?: boolean; navigate?: boolean }) => Promise<void> }) => {
			await update({ navigate: false, reset: true });
			pending = false;
			editingId = null;
		};
	};

	function yearHref(y: number | null): string {
		const url = new URL(page.url.href);
		if (y == null) url.searchParams.delete('year');
		else url.searchParams.set('year', String(y));
		return `${url.pathname}${url.search}`;
	}

	// ── Import sheet ────────────────────────────────────────────────────────
	let importOpen = $state(false);
	let importYear = $state(String(new Date().getFullYear() - 1));
	let importText = $state('');
	const preview = $derived(
		actionForm?.kind === 'previewImport' && actionForm.success ? actionForm : null
	);
	const saved = $derived(
		actionForm?.kind === 'saveImport' && actionForm.success ? actionForm.saved : null
	);
	const importError = $derived(
		(actionForm?.kind === 'previewImport' || actionForm?.kind === 'saveImport') &&
			!actionForm.success
			? actionForm.message
			: null
	);
	const labelDayText: Record<string, string> = {
		sunday: 'Dates are Sundays.',
		saturday: 'Dates are Saturdays, so each is filed under the next day (that weekend’s Sunday).',
		mixed:
			'Dates mix weekdays. Each is filed under the Sunday that ends its week; check the warnings.',
		none: ''
	};
</script>

<svelte:head>
	<title>Weekends — ppp</title>
</svelte:head>

<div class="mx-auto flex w-full max-w-2xl flex-col gap-5 p-4 pb-10 md:p-6">
	<PageHeader title="Weekends" subtitle="Which weeks are open and which are full.">
		{#snippet actions()}
			{#if data.isOwner}
				<Button variant="outline" size="sm" onclick={() => (importOpen = true)}>
					<Upload class="size-4" /> Paste a list
				</Button>
			{/if}
		{/snippet}
	</PageHeader>

	<!-- Range: rolling window or a calendar year. -->
	<nav class="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0" aria-label="Range">
		<a
			href={yearHref(null)}
			data-sveltekit-noscroll
			class={cn(
				'shrink-0 rounded-full border px-3 py-1 text-sm',
				data.year == null
					? 'border-foreground bg-foreground text-background'
					: 'border-border text-muted-foreground'
			)}
		>
			Next 6 months
		</a>
		{#each [...data.years].reverse() as y (y)}
			<a
				href={yearHref(y)}
				data-sveltekit-noscroll
				class={cn(
					'shrink-0 rounded-full border px-3 py-1 text-sm tabular-nums',
					data.year === y
						? 'border-foreground bg-foreground text-background'
						: 'border-border text-muted-foreground'
				)}
			>
				{y}
			</a>
		{/each}
	</nav>

	{#if data.loadError}
		<p
			class="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
		>
			{data.loadError}
		</p>
	{/if}

	<!-- The strip: one row per month, one square per week (labeled by its Sunday). -->
	<section aria-label="Weeks" class="flex flex-col gap-1.5">
		{#each months as m, mi (m.key)}
			{#if mi === 0 || months[mi - 1].year !== m.year}
				<div class="pt-1 text-xs font-semibold tracking-wide text-muted-foreground tabular-nums">
					{m.year}
				</div>
			{/if}
			<div class="flex items-center gap-1.5">
				<div class="w-9 shrink-0 text-xs font-medium text-muted-foreground">{m.label}</div>
				<div class="flex gap-1.5">
					{#each m.sundays as s (s)}
						{@const w = byWeek.get(s)}
						{#if w}
							<button
								type="button"
								onclick={() => openWeek(s)}
								class={cn(
									'relative flex size-11 flex-col items-center justify-center rounded-md text-sm font-medium tabular-nums transition-transform active:scale-95 sm:size-12',
									levelClass(w),
									s === data.currentWeek && 'outline-2 outline-offset-2 outline-foreground'
								)}
								aria-label={`Weekend ${formatWeekend(s)}: ${w.no_data ? 'no data' : BUSY_LEVEL_LABELS[w.level]}${w.items.length ? `, ${w.items.length} item${w.items.length === 1 ? '' : 's'}` : ''}${w.sermons.length ? ', sermon' : ''}${w.override ? ', set by hand' : ''}`}
							>
								{#if w.sermons.length > 0}
									<span
										class="absolute top-0.5 right-0.5 text-[0.55rem] leading-none font-bold opacity-80"
										aria-hidden="true"
									>
										S
									</span>
								{/if}
								{#if w.override}
									<span
										class="absolute top-1 left-1 size-1.5 rounded-full bg-current opacity-70"
										aria-hidden="true"
									></span>
								{/if}
								{Number(s.slice(8, 10))}
								{#if w.items.length > 0}
									<span class="text-[0.6rem] leading-none opacity-70">{w.items.length}</span>
								{/if}
							</button>
						{/if}
					{/each}
				</div>
			</div>
		{/each}
	</section>

	<!-- Legend -->
	<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
		<span class="flex items-center gap-1.5">
			<span class="size-3 rounded-sm bg-emerald-50 ring-1 ring-emerald-300"></span>Open {counts.open}
		</span>
		<span class="flex items-center gap-1.5">
			<span class="size-3 rounded-sm bg-amber-200"></span>Light {counts.light}
		</span>
		<span class="flex items-center gap-1.5">
			<span class="size-3 rounded-sm bg-rose-500"></span>Busy {counts.busy}
		</span>
		{#if data.weeks.some((w) => w.no_data)}
			<span class="flex items-center gap-1.5">
				<span class="size-3 rounded-sm bg-muted"></span>No data
			</span>
		{/if}
		<span class="w-full">
			Busy = two firm plans, or one firm plan that takes the whole weekend. Light = one plan or only
			maybes. S = sermon. Dot = set by hand.
		</span>
	</div>

	<!-- Upcoming -->
	<section aria-labelledby="upcoming-h" class="flex flex-col gap-2">
		<h2 id="upcoming-h" class="text-sm font-semibold">Next 8 weekends</h2>
		<ul class="divide-y divide-border rounded-lg border border-border">
			{#each data.upcoming as w (w.week_of)}
				<li>
					<button
						type="button"
						onclick={() => openWeek(w.week_of)}
						class="flex w-full items-start gap-3 px-3 py-2.5 text-left hover:bg-muted/60"
					>
						<span class={cn('mt-1.5 size-2.5 shrink-0 rounded-full', dotClass(w))}></span>
						<span class="w-20 shrink-0 text-sm font-medium tabular-nums">
							{formatWeekend(w.week_of)}
						</span>
						<span class="min-w-0 flex-1 text-sm">
							{#if w.sermons.length > 0}
								{#each w.sermons as sm (sm.id)}<span class="font-medium">
										S: {sermonLabel(sm)}
									</span>{#if w.items.length > 0}<span class="text-muted-foreground">
											·
										</span>{/if}{/each}
							{/if}
							{#if w.items.length === 0 && w.sermons.length === 0}
								<span class="text-muted-foreground">Open</span>
							{:else}
								{#each w.items.filter((x) => !w.merged_item_ids.includes(x.id)) as it, i (it.id)}<span
										class={cn(it.is_tentative && 'text-muted-foreground italic')}
									>
										{it.text}
									</span>{#if i < w.items.filter((x) => !w.merged_item_ids.includes(x.id)).length - 1}<span
											class="text-muted-foreground"
										>
											·
										</span>{/if}{/each}
							{/if}
						</span>
					</button>
				</li>
			{/each}
		</ul>
	</section>
</div>

<!-- Week detail -->
<Sheet.Root bind:open={sheetOpen}>
	<Sheet.Content
		side="bottom"
		class="max-h-[85dvh] overflow-y-auto pb-[calc(env(safe-area-inset-bottom,0px)+1rem)]"
	>
		{#if selected}
			<Sheet.Header>
				<Sheet.Title>Weekend of {formatWeekend(selected.week_of)}</Sheet.Title>
				<Sheet.Description>
					Week of {formatWeekSpan(selected.week_of)}, {selected.week_of.slice(0, 4)} ·
					{selected.no_data ? 'No data' : BUSY_LEVEL_LABELS[selected.level]}{selected.override
						? ' (set by hand)'
						: ''}
				</Sheet.Description>
			</Sheet.Header>

			<div class="flex flex-col gap-4 px-4">
				{#if data.isOwner}
					<form
						method="POST"
						action="?/setOverride"
						use:enhance={submitKeepOpen}
						class="flex items-center gap-2"
					>
						<input type="hidden" name="week_of" value={selected.week_of} />
						<div
							class="flex flex-1 rounded-md border border-border p-0.5"
							role="group"
							aria-label="Busy level"
						>
							{#each OVERRIDE_OPTIONS as opt (opt.value)}
								{@const active = (selected.override ?? 'auto') === opt.value}
								<button
									type="submit"
									name="level"
									value={opt.value}
									disabled={pending}
									aria-pressed={active}
									class={cn(
										'flex-1 rounded px-2 py-1 text-xs font-medium',
										active ? 'bg-foreground text-background' : 'text-muted-foreground'
									)}
								>
									{opt.value === 'auto'
										? `Auto (${BUSY_LEVEL_LABELS[selected.auto_level]})`
										: opt.label}
								</button>
							{/each}
						</div>
					</form>
				{/if}

				{#if selected.sermons.length > 0}
					<ul class="flex flex-col gap-1">
						{#each selected.sermons as sm (sm.id)}
							<li>
								<a
									href={`/studies/sermons/${sm.id}`}
									class="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm hover:bg-muted/60"
								>
									<span
										class="rounded bg-foreground px-1.5 py-0.5 text-[0.65rem] font-bold text-background"
									>
										S
									</span>
									<span class="min-w-0 flex-1">{sermonLabel(sm)}</span>
									<span class="text-xs text-muted-foreground tabular-nums">
										{sm.preached_on.slice(5)}
									</span>
								</a>
							</li>
						{/each}
					</ul>
				{/if}

				{#if selected.items.length === 0 && selected.sermons.length === 0}
					<p class="text-sm text-muted-foreground">Nothing planned.</p>
				{:else}
					<ul class="flex flex-col divide-y divide-border rounded-md border border-border">
						{#each selected.items as it (it.id)}
							<li class="flex items-center gap-2 px-3 py-2">
								{#if editingId === it.id}
									<form
										method="POST"
										action="?/updateItem"
										use:enhance={submitKeepOpen}
										class="flex w-full flex-col gap-2"
									>
										<input type="hidden" name="id" value={it.id} />
										<input type="hidden" name="week_of" value={selected.week_of} />
										<Input name="text" value={it.text} maxlength={300} aria-label="Item text" />
										<div class="flex flex-wrap items-center justify-between gap-2">
											<label class="flex items-center gap-2 text-sm">
												<input
													type="checkbox"
													name="is_tentative"
													checked={it.is_tentative}
													class="size-4"
												/> Maybe
											</label>
											<label class="flex items-center gap-2 text-sm">
												<input
													type="checkbox"
													name="whole_weekend"
													checked={it.whole_weekend}
													class="size-4"
												/> Whole weekend
											</label>
											<div class="flex gap-2">
												<Button
													type="button"
													variant="ghost"
													size="sm"
													onclick={() => (editingId = null)}
												>
													Cancel
												</Button>
												<Button type="submit" size="sm" disabled={pending}>Save</Button>
											</div>
										</div>
									</form>
								{:else}
									<form method="POST" action="?/toggleTentative" use:enhance={submitKeepOpen}>
										<input type="hidden" name="id" value={it.id} />
										<input
											type="hidden"
											name="is_tentative"
											value={it.is_tentative ? 'false' : 'true'}
										/>
										<button
											type="submit"
											disabled={!data.isOwner || pending}
											class={cn(
												'rounded-full border px-2 py-0.5 text-xs whitespace-nowrap',
												it.is_tentative
													? 'border-dashed border-muted-foreground/60 text-muted-foreground'
													: 'border-foreground/30 text-foreground'
											)}
											aria-label={it.is_tentative ? 'Mark as firm' : 'Mark as maybe'}
										>
											{it.is_tentative ? 'Maybe' : 'Firm'}
										</button>
									</form>
									<span
										class={cn(
											'min-w-0 flex-1 text-sm break-words',
											it.is_tentative && 'text-muted-foreground italic'
										)}
									>
										{it.text}
										{#if !it.is_tentative && isWholeWeekend(it, selected.week_of)}
											<span class="ml-1 text-xs text-muted-foreground not-italic">
												· whole weekend
											</span>
										{/if}
										{#if selected.merged_item_ids.includes(it.id)}
											<span class="ml-1 text-xs text-muted-foreground not-italic">
												· same as sermon
											</span>
										{/if}
									</span>
									{#if data.isOwner}
										<Button
											variant="ghost"
											size="icon"
											class="size-8"
											onclick={() => (editingId = it.id)}
											aria-label="Edit"
										>
											<Pencil class="size-4" />
										</Button>
										<form method="POST" action="?/deleteItem" use:enhance={submitKeepOpen}>
											<input type="hidden" name="id" value={it.id} />
											<Button
												type="submit"
												variant="ghost"
												size="icon"
												class="size-8 text-muted-foreground"
												aria-label="Delete"
												disabled={pending}
											>
												<Trash class="size-4" />
											</Button>
										</form>
									{/if}
								{/if}
							</li>
						{/each}
					</ul>
				{/if}

				{#if data.isOwner}
					<form
						method="POST"
						action="?/addItem"
						use:enhance={submitKeepOpen}
						class="flex flex-col gap-2"
					>
						<input type="hidden" name="week_of" value={selected.week_of} />
						<div class="flex gap-2">
							<Input
								name="text"
								placeholder="Add a plan, e.g. 17 Picnic"
								maxlength={300}
								aria-label="New item"
								autocomplete="off"
							/>
							<Button type="submit" disabled={pending}>Add</Button>
						</div>
						<label class="flex items-center gap-2 text-sm text-muted-foreground">
							<input type="checkbox" name="is_tentative" class="size-4" /> Maybe (or type it in parentheses)
						</label>
					</form>

					<form
						method="POST"
						action="?/saveNote"
						use:enhance={submitKeepOpen}
						class="flex flex-col gap-2"
					>
						<input type="hidden" name="week_of" value={selected.week_of} />
						<label class="text-xs font-medium text-muted-foreground" for="week-note">Note</label>
						<div class="flex gap-2">
							<Input
								id="week-note"
								name="note"
								value={selected.note ?? ''}
								maxlength={1000}
								placeholder="Optional"
							/>
							<Button type="submit" variant="outline" disabled={pending}>Save</Button>
						</div>
					</form>
				{:else if selected.note}
					<p class="text-sm text-muted-foreground">{selected.note}</p>
				{/if}

				{#if actionForm?.message && actionForm.kind !== 'previewImport' && actionForm.kind !== 'saveImport' && !actionForm.success}
					<p class="text-sm text-destructive">{actionForm.message}</p>
				{/if}
			</div>
		{/if}
	</Sheet.Content>
</Sheet.Root>

<!-- Paste-a-year import -->
{#if data.isOwner}
	<Sheet.Root bind:open={importOpen}>
		<Sheet.Content
			side="bottom"
			class="max-h-[90dvh] overflow-y-auto pb-[calc(env(safe-area-inset-bottom,0px)+1rem)]"
		>
			<Sheet.Header>
				<Sheet.Title>Paste a year’s list</Sheet.Title>
				<Sheet.Description>
					One line per weekend, like “Dec 6: Christmas Party / Marissa”. Saturday or Sunday dates
					both work. Weeks that already have plans are left alone.
				</Sheet.Description>
			</Sheet.Header>
			<form
				method="POST"
				action="?/previewImport"
				use:enhance={() =>
					async ({ update }) =>
						update({ navigate: false, reset: false, refreshAll: false })}
				class="flex flex-col gap-3 px-4"
			>
				<div class="flex items-center gap-2">
					<label for="import-year" class="text-sm font-medium">Year</label>
					<Input
						id="import-year"
						name="year"
						bind:value={importYear}
						inputmode="numeric"
						class="w-24"
					/>
				</div>
				<textarea
					name="text"
					bind:value={importText}
					rows="8"
					class="w-full rounded-md border border-input bg-transparent p-2 font-mono text-sm"
					placeholder={'Dec 6: 5 Christmas Party\nNov 29: Thanksgiving / Marissa'}></textarea>
				<div class="flex gap-2">
					<Button type="submit" variant="outline">Preview</Button>
					{#if preview}
						<Button
							type="submit"
							formaction="?/saveImport"
							disabled={(preview.duplicates?.length ?? 0) > 0}
						>
							Save {preview.weeks?.filter((w) => !w.existing).length} weeks
						</Button>
					{/if}
				</div>
				{#if importError}<p class="text-sm text-destructive">{importError}</p>{/if}
				{#if saved}
					<p class="text-sm text-emerald-700 dark:text-emerald-300">
						Saved {saved.items} plans across the list{saved.skipped
							? `; skipped ${saved.skipped} week${saved.skipped === 1 ? '' : 's'} that already had plans`
							: ''}.
					</p>
				{/if}
				{#if preview}
					<p class="text-sm text-muted-foreground">
						{preview.weeks?.length} weeks, {preview.weeks?.reduce((n, w) => n + w.items.length, 0)} plans.
						{labelDayText[preview.labelDay ?? 'none']}
					</p>
					{#if preview.duplicates?.length}
						<p class="text-sm text-destructive">Listed twice: {preview.duplicates.join(', ')}</p>
					{/if}
					<ul class="flex flex-col divide-y divide-border rounded-md border border-border text-sm">
						{#each preview.weeks ?? [] as w (w.week_of + w.label_date)}
							<li class={cn('flex gap-3 px-3 py-1.5', w.existing && 'opacity-50')}>
								<span class="w-24 shrink-0 tabular-nums">{formatWeekend(w.week_of)}</span>
								<span class="min-w-0 flex-1">
									{#if w.warning}<span class="block text-xs text-destructive">
											{w.warning}
										</span>{/if}
									{#if w.existing}<span class="text-xs">Already has plans, will skip</span>
									{:else if w.items.length === 0}<span class="text-muted-foreground">Open</span>
									{:else}
										{#each w.items as it, i (i)}<span
												class={cn(it.is_tentative && 'text-muted-foreground italic')}
											>
												{it.text}
											</span>{#if i < w.items.length - 1}<span class="text-muted-foreground">
													·
												</span>{/if}{/each}
									{/if}
								</span>
							</li>
						{/each}
					</ul>
				{/if}
			</form>
		</Sheet.Content>
	</Sheet.Root>
{/if}
