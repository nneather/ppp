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
	 * Actions, help and menu show only while the section is open, unless
	 * `toolsWhenClosed` (an every-visit action such as Find sources).
	 *
	 * `stackSummary` ([414]) puts the summary on its own full-width line under
	 * the header row, so the header-right tools never squeeze it; the toggle
	 * (or heading) points at it with `aria-describedby`.
	 *
	 * `<SectionCard>` wraps this for page sections; use it directly only for
	 * sub-sections or places that cannot take a card.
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
		stackSummary = false,
		toolsWhenClosed = false,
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
		/** Put the summary on its own full-width line under the header row (section cards). */
		stackSummary?: boolean;
		/** Keep actions, ? and ⋯ visible while collapsed. */
		toolsWhenClosed?: boolean;
		class?: string;
	} = $props();

	const showTools = $derived(!collapsible || open || toolsWhenClosed);
	const summaryBelow = $derived(stackSummary && !!summary);
	const summaryId = $derived(id ? `${id}-summary` : undefined);
	const describedBy = $derived(summaryBelow ? summaryId : undefined);
</script>

{#snippet label()}
	<span class={stackSummary ? 'min-w-0 truncate' : 'shrink-0'}>{title}</span>
	{#if count != null}
		<span class="shrink-0 font-normal text-muted-foreground tabular-nums">{count}</span>
	{/if}
	{#if summary && !stackSummary}
		<span class="min-w-0 truncate text-sm font-normal text-muted-foreground">{summary}</span>
	{/if}
{/snippet}

<div class={className}>
	<div class="flex min-h-11 items-center gap-2">
		<svelte:element
			this={level === 3 ? 'h3' : 'h2'}
			{id}
			class="flex min-w-0 flex-1 items-center gap-2 text-base leading-tight font-semibold text-foreground"
			aria-describedby={collapsible ? undefined : describedBy}
		>
			{#if collapsible}
				<button
					type="button"
					class="-mx-1 flex min-h-11 w-full min-w-0 items-center gap-2 rounded-md px-1 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
					aria-expanded={open}
					aria-controls={controls}
					aria-describedby={describedBy}
					onclick={() => (open = !open)}
				>
					<ChevronRight
						class={cn(
							'size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none',
							open && 'rotate-90'
						)}
						aria-hidden="true"
					/>
					{@render label()}
				</button>
			{:else}
				{@render label()}
			{/if}
		</svelte:element>
		{#if showTools && (actions || help || menu)}
			<div class="flex shrink-0 items-center gap-1">
				{#if actions}{@render actions()}{/if}
				{#if help}<HelpTip topic={help.topic ?? title} text={help.text} id={help.id} />{/if}
				{#if menu}<OverflowMenu label={menu.label} items={menu.items} />{/if}
			</div>
		{/if}
	</div>
	{#if summaryBelow}
		<!-- Tapping the summary toggles too, like the title (the button keeps the 44 px target). -->
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
		<p
			id={summaryId}
			class={cn(
				'-mt-2 pb-2 text-sm leading-snug break-words text-muted-foreground',
				collapsible && 'cursor-pointer pl-6'
			)}
			onclick={collapsible ? () => (open = !open) : undefined}
		>
			{summary}
		</p>
	{/if}
</div>
