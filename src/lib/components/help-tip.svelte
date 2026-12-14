<script lang="ts">
	import { Popover } from 'bits-ui';
	import CircleHelp from '@lucide/svelte/icons/circle-question-mark';
	import { cn } from '#lib/utils.ts';

	let {
		topic,
		text,
		id = undefined,
		class: className = ''
	}: {
		/** What the help is about; the button reads "Help: <topic>". */
		topic: string;
		/** The help text. Also rendered visually hidden so a field can point at it with `aria-describedby={id}`. */
		text: string;
		/** Id of the hidden copy of `text`, for `aria-describedby` on the field it explains. */
		id?: string;
		class?: string;
	} = $props();

	const uid = $props.id();
	const descId = $derived(id ?? `help-${uid}`);
</script>

<span id={descId} class="sr-only">{text}</span>
<Popover.Root>
	<Popover.Trigger
		aria-label={`Help: ${topic}`}
		title={`Help: ${topic}`}
		class={cn(
			'inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none md:size-9',
			className
		)}
	>
		<CircleHelp class="size-4" aria-hidden="true" />
	</Popover.Trigger>
	<Popover.Portal>
		<Popover.Content
			align="end"
			sideOffset={4}
			class="z-50 w-72 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-popover p-3 text-sm leading-relaxed text-popover-foreground shadow-lg"
		>
			{text}
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>
