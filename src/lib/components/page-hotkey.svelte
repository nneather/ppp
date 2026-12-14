<script lang="ts">
	import { shortcut } from '#lib/hotkeys/shortcut.svelte.ts';

	/**
	 * Registers a Mod+letter chord for the life of the page, independent of any
	 * button. Use it when the action's button lives inside a closed ⋯ menu, so
	 * the chord keeps working (docs/ui-guidelines.md). Letters come from
	 * `src/lib/hotkeys/registry.ts`.
	 */
	let {
		hotkey,
		onTrigger,
		disabled = false
	}: { hotkey: string; onTrigger: () => void; disabled?: boolean } = $props();
</script>

<span
	class="hidden"
	aria-hidden="true"
	aria-disabled={disabled ? 'true' : undefined}
	use:shortcut={{ key: hotkey, handler: () => onTrigger() }}
></span>
