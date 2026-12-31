<script lang="ts">
	import {
		CITATION_GUIDANCE_BADGE_CLASSES,
		CITATION_GUIDANCE_LABELS,
		citationGuidanceNote,
		parseCitationGuidance
	} from '#lib/library/citation-guidance.ts';
	import { cn } from '#lib/utils.js';

	/**
	 * Small pill for `citation_guidance` on a book or article ([387]).
	 * Renders nothing when there is no guidance. The note rides along as a
	 * title tooltip; callers that want it visible render it themselves.
	 */
	let {
		guidance,
		note = null,
		class: className = ''
	}: {
		guidance: string | null | undefined;
		note?: string | null;
		class?: string;
	} = $props();

	const value = $derived(parseCitationGuidance(guidance));
	const tip = $derived(citationGuidanceNote(note));
</script>

{#if value}
	<span
		class={cn(
			'inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] leading-tight font-medium tracking-wide uppercase',
			CITATION_GUIDANCE_BADGE_CLASSES[value],
			className
		)}
		title={tip ?? undefined}
	>
		{CITATION_GUIDANCE_LABELS[value]}
	</span>
{/if}
