<script lang="ts">
	import type { Snippet } from 'svelte';
	import { cn } from '#lib/utils.ts';

	/**
	 * Text clamped to a few lines; tap the text or "More" to show it all ([411]).
	 * The toggle only appears when the text is actually cut off. Keeps line
	 * breaks as typed and wraps long words / URLs so nothing overflows on phones.
	 */
	let {
		text,
		lines = 2,
		as = 'p',
		class: className = '',
		prefix
	}: {
		text: string;
		/** Lines shown while collapsed. */
		lines?: 1 | 2 | 3 | 4;
		as?: 'p' | 'blockquote' | 'div';
		class?: string;
		/** Inline lead-in rendered before the text (e.g. "My comment:"). */
		prefix?: Snippet;
	} = $props();

	// Static class names so Tailwind sees them.
	const CLAMP = {
		1: 'line-clamp-1',
		2: 'line-clamp-2',
		3: 'line-clamp-3',
		4: 'line-clamp-4'
	} as const;

	let expanded = $state(false);
	let overflowing = $state(false);
	let el = $state<HTMLElement | null>(null);

	$effect(() => {
		const node = el;
		void text;
		if (!node || expanded) return;
		const measure = () => {
			overflowing = node.scrollHeight > node.clientHeight + 1;
		};
		measure();
		if (typeof ResizeObserver === 'undefined') return;
		const ro = new ResizeObserver(measure);
		ro.observe(node);
		return () => ro.disconnect();
	});

	const toggleable = $derived(overflowing || expanded);

	function toggle() {
		// Leave a text selection alone (long-press to copy part of a quote).
		const selection = typeof window !== 'undefined' ? window.getSelection() : null;
		if (selection && !selection.isCollapsed) return;
		expanded = !expanded;
	}
</script>

<div class="min-w-0">
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<svelte:element
		this={as}
		bind:this={el}
		class={cn(
			'wrap-anywhere whitespace-pre-wrap',
			!expanded && CLAMP[lines],
			toggleable && 'cursor-pointer',
			className
		)}
		onclick={toggleable ? toggle : undefined}
	>
		{#if prefix}{@render prefix()}{' '}{/if}{text}
	</svelte:element>
	{#if toggleable}
		<button
			type="button"
			class="-ml-1 min-h-8 rounded-md px-1 text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
			aria-expanded={expanded}
			onclick={() => (expanded = !expanded)}
		>
			{expanded ? 'Less' : 'More'}
		</button>
	{/if}
</div>
