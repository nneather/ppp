<script lang="ts">
	import type { Snippet } from 'svelte';
	import SectionHeader from '#lib/components/section-header.svelte';
	import type { OverflowItem } from '#lib/components/overflow-menu.svelte';
	import { readPersistedOpen, writePersistedOpen } from '#lib/ui/persisted-open.svelte.ts';
	import { SCROLL_ANCHOR_ATTR } from '#lib/ui/scroll-anchor.ts';
	import { cn } from '#lib/utils.ts';

	/**
	 * One page section ([414], docs/ui-guidelines.md): a bordered card whose
	 * header is `<SectionHeader>` — chevron, title, count, a one-line summary
	 * under the title, then the header-right slot (one primary action, ?, ⋯).
	 *
	 * Slots, top to bottom:
	 * - `actions` — the section's one primary action, in the header.
	 * - `lead` — an always-visible quick-entry row (e.g. the note line), shown
	 *   open or closed.
	 * - `toolbar` — view controls (segmented sort, filters), first row of the
	 *   open body.
	 * - children — the body, rendered only while open.
	 *
	 * Open state: pass `storageKey` to remember it on this device (same '1'/'0'
	 * format as `persistedOpen`), or bind `open` to own it.
	 */
	let {
		title,
		id,
		count = null,
		summary = null,
		collapsible = true,
		defaultOpen = true,
		open = $bindable(defaultOpen),
		storageKey = undefined,
		help = undefined,
		menu = undefined,
		toolsWhenClosed = false,
		actions = undefined,
		lead = undefined,
		toolbar = undefined,
		children = undefined,
		hasBody = true,
		class: className = ''
	}: {
		/** False when the body would be empty (e.g. no notes yet), so no empty band renders. */
		hasBody?: boolean;
		title: string;
		/** Unique per page; heading is `${id}-heading`, body `${id}-body`. */
		id: string;
		count?: number | null;
		summary?: string | null;
		collapsible?: boolean;
		/** First-visit state when `open` is not bound; a stored value wins after mount. */
		defaultOpen?: boolean;
		open?: boolean;
		/** Remember open/closed on this device under this localStorage key. */
		storageKey?: string;
		help?: { text: string; topic?: string; id?: string };
		menu?: { label: string; items: OverflowItem[] };
		/** Keep the header tools visible while collapsed (every-visit actions). */
		toolsWhenClosed?: boolean;
		actions?: Snippet;
		lead?: Snippet;
		toolbar?: Snippet;
		children?: Snippet;
		class?: string;
	} = $props();

	const headingId = $derived(`${id}-heading`);
	const bodyId = $derived(`${id}-body`);
	const expanded = $derived(!collapsible || open);

	// Stored value is read after mount so server and client render the same first frame.
	$effect(() => {
		if (!storageKey) return;
		const stored = readPersistedOpen(storageKey);
		if (stored !== null) open = stored;
	});

	function setOpen(next: boolean) {
		open = next;
		if (storageKey) writePersistedOpen(storageKey, next);
	}
</script>

<section
	class={cn('mt-4 min-w-0 rounded-xl border border-border bg-card text-card-foreground', className)}
	aria-labelledby={headingId}
	{...{ [SCROLL_ANCHOR_ATTR]: '' }}
>
	<div class="px-3 md:px-4">
		<SectionHeader
			{title}
			{count}
			{summary}
			id={headingId}
			{collapsible}
			bind:open={() => open, setOpen}
			controls={bodyId}
			{help}
			{menu}
			{actions}
			{toolsWhenClosed}
			stackSummary
		/>
	</div>
	{#if lead}
		<div class="min-w-0 px-3 pb-3 md:px-4">{@render lead()}</div>
	{/if}
	{#if expanded && hasBody && (children || toolbar)}
		<div id={bodyId} class="min-w-0 border-t border-border px-3 py-3 md:px-4">
			{#if toolbar}
				<div class="mb-3 flex min-w-0 flex-wrap items-center gap-2">{@render toolbar()}</div>
			{/if}
			{@render children?.()}
		</div>
	{/if}
</section>
