<script lang="ts" module>
	/** One row in an {@link OverflowMenu}. Hidden rows are skipped; a menu with no visible rows renders nothing. */
	export type OverflowItem =
		| {
				kind?: 'item';
				label: string;
				onSelect: () => void;
				destructive?: boolean;
				disabled?: boolean;
				/** Shown as a chord hint. Register the chord itself with `<PageHotkey>` so it works while the menu is closed. */
				hotkey?: string;
				hidden?: boolean;
		  }
		| {
				kind: 'checkbox';
				label: string;
				checked: boolean;
				onCheckedChange: (checked: boolean) => void;
				disabled?: boolean;
				hidden?: boolean;
		  }
		| { kind: 'separator'; hidden?: boolean };
</script>

<script lang="ts">
	import { DropdownMenu } from 'bits-ui';
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import Check from '@lucide/svelte/icons/check';
	import { formatChord } from '#lib/hotkeys/platform.ts';
	import { cn } from '#lib/utils.ts';

	let {
		label,
		items,
		align = 'end',
		class: className = ''
	}: {
		/** Screen-reader name for the ⋯ button, e.g. "More sermon actions". */
		label: string;
		items: OverflowItem[];
		align?: 'start' | 'center' | 'end';
		class?: string;
	} = $props();

	const visible = $derived(items.filter((item) => !item.hidden));
	const itemClass =
		'flex min-h-11 w-full cursor-default items-center gap-2 rounded-md px-3 text-left text-sm outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-muted md:min-h-9';
</script>

{#if visible.length > 0}
	<DropdownMenu.Root>
		<DropdownMenu.Trigger
			aria-label={label}
			title={label}
			class={cn(
				'inline-flex size-11 shrink-0 items-center justify-center rounded-md border border-border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none md:size-9',
				className
			)}
		>
			<Ellipsis class="size-4" aria-hidden="true" />
		</DropdownMenu.Trigger>
		<DropdownMenu.Portal>
			<DropdownMenu.Content
				{align}
				sideOffset={4}
				class="z-50 max-h-[70vh] min-w-56 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg"
			>
				{#each visible as item, i (i)}
					{#if item.kind === 'separator'}
						<DropdownMenu.Separator class="my-1 h-px bg-border" />
					{:else if item.kind === 'checkbox'}
						<DropdownMenu.CheckboxItem
							checked={item.checked}
							onCheckedChange={item.onCheckedChange}
							disabled={item.disabled}
							closeOnSelect={false}
							class={itemClass}
						>
							{#snippet children({ checked })}
								<span class="flex size-4 shrink-0 items-center justify-center" aria-hidden="true">
									{#if checked}<Check class="size-4" />{/if}
								</span>
								<span class="flex-1">{item.label}</span>
							{/snippet}
						</DropdownMenu.CheckboxItem>
					{:else}
						<DropdownMenu.Item
							onSelect={item.onSelect}
							disabled={item.disabled}
							class={cn(
								itemClass,
								item.destructive && 'text-destructive data-highlighted:text-destructive'
							)}
						>
							<span class="flex-1">{item.label}</span>
							{#if item.hotkey}
								<kbd class="font-sans text-xs text-muted-foreground">
									{formatChord(item.hotkey)}
								</kbd>
							{/if}
						</DropdownMenu.Item>
					{/if}
				{/each}
			</DropdownMenu.Content>
		</DropdownMenu.Portal>
	</DropdownMenu.Root>
{/if}
