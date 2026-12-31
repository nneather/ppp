<script lang="ts" generics="T extends string">
	import { cn } from '#lib/utils.ts';

	/**
	 * View switch inside a `<SectionCard>` toolbar ([414]): By systematic | By
	 * verse, Author A–Z | Gut feel. Fixed labels with `aria-pressed`. `onSelect`
	 * also fires for the active option, so a section can treat a second tap as
	 * "apply again" (Sources re-sorts).
	 */
	let {
		options,
		value,
		label,
		onSelect
	}: {
		options: readonly { id: T; label: string }[];
		value: T;
		/** Group name for screen readers, e.g. "Sort sources". */
		label: string;
		onSelect: (id: T) => void;
	} = $props();
</script>

<div
	class="inline-flex w-fit rounded-lg border border-border bg-muted/40 p-0.5"
	role="group"
	aria-label={label}
>
	{#each options as option (option.id)}
		<button
			type="button"
			class={cn(
				'min-h-11 rounded-md px-3 text-xs font-medium transition-colors motion-reduce:transition-none md:min-h-8',
				value === option.id
					? 'bg-background text-foreground shadow-sm'
					: 'text-muted-foreground hover:text-foreground'
			)}
			aria-pressed={value === option.id}
			onclick={() => onSelect(option.id)}
		>
			{option.label}
		</button>
	{/each}
</div>
