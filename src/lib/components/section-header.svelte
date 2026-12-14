<script lang="ts">
	import type { Snippet } from 'svelte';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import HelpTip from '#lib/components/help-tip.svelte';
	import OverflowMenu, { type OverflowItem } from '#lib/components/overflow-menu.svelte';
	import { cn } from '#lib/utils.ts';

	/**
	 * The one section header shape (docs/ui-guidelines.md): title, count or one-line
	 * summary, one primary action, ⋯ menu, ? help. Collapsible sections put the
	 * toggle inside the heading so screen readers announce "Commentaries, collapsed".
	 * Actions, help and menu show only while the section is open.
	 */
	let {
		title,
		count = null,
		summary = null,
		level = 2,
		id = undefined,
		collapsible = false,
		open = $bindable(true),
		controls = undefined,
		help = undefined,
		menu = undefined,
		actions = undefined,
		class: className = ''
	}: {
		title: string;
		count?: number | null;
		/** Short context beside the title, e.g. "1 Timothy · 6". Shown muted and truncated. */
		summary?: string | null;
		level?: 2 | 3;
		/** Heading element id (for aria-labelledby on the section body). */
		id?: string;
		collapsible?: boolean;
		open?: boolean;
		/** Id of the collapsible body, for aria-controls. */
		controls?: string;
		help?: { text: string; topic?: string; id?: string };
		menu?: { label: string; items: OverflowItem[] };
		/** The one primary action for the section. */
		actions?: Snippet;
		class?: string;
	} = $props();

	const showTools = $derived(!collapsible || open);
</script>

<div class={cn('flex min-h-11 items-center gap-2', className)}>
	<svelte:element
		this={level === 3 ? 'h3' : 'h2'}
		{id}
		class="flex min-w-0 flex-1 items-center gap-2 text-base leading-tight font-semibold text-foreground"
	>
		{#if collapsible}
			<button
				type="button"
				class="-mx-1 flex min-h-11 w-full min-w-0 items-center gap-2 rounded-md px-1 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
				aria-expanded={open}
				aria-controls={controls}
				onclick={() => (open = !open)}
			>
				<ChevronRight
					class={cn(
						'size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none',
						open && 'rotate-90'
					)}
					aria-hidden="true"
				/>
				<span class="shrink-0">{title}</span>
				{#if count != null}
					<span class="shrink-0 font-normal text-muted-foreground tabular-nums">{count}</span>
				{/if}
				{#if summary}
					<span class="min-w-0 truncate text-sm font-normal text-muted-foreground">{summary}</span>
				{/if}
			</button>
		{:else}
			<span class="shrink-0">{title}</span>
			{#if count != null}
				<span class="shrink-0 font-normal text-muted-foreground tabular-nums">{count}</span>
			{/if}
			{#if summary}
				<span class="min-w-0 truncate text-sm font-normal text-muted-foreground">{summary}</span>
			{/if}
		{/if}
	</svelte:element>
	{#if showTools}
		{#if actions}{@render actions()}{/if}
		{#if help}<HelpTip topic={help.topic ?? title} text={help.text} id={help.id} />{/if}
		{#if menu}<OverflowMenu label={menu.label} items={menu.items} />{/if}
	{/if}
</div>
