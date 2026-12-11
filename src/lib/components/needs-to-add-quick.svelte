<script lang="ts">
	/**
	 * Quick-flag strip for `households.needs_to_add` ("+ spouse").
	 * Posts to `?/setNeedsToAdd`, so the host page must expose that action.
	 * One tap on a chip saves and closes; tapping a selected chip removes it.
	 * Custom text (Enter) is appended to whatever is already flagged.
	 */
	import { enhance } from '$app/forms';
	import { tick } from 'svelte';
	import type { SubmitFunction } from '$app/forms';
	import { cn } from '#lib/utils.ts';
	import X from '@lucide/svelte/icons/x';

	const CHIPS = ['spouse', 'kid', 'kids'] as const;

	let {
		householdId,
		value,
		onDone
	}: {
		householdId: string;
		value: string | null;
		/** Called after a successful save (or when the strip is dismissed). */
		onDone: (saved: boolean) => void | Promise<void>;
	} = $props();

	let formEl = $state<HTMLFormElement | null>(null);
	let pending = $state('');
	let custom = $state('');
	let busy = $state(false);
	let err = $state<string | null>(null);

	const current = $derived(
		(value ?? '')
			.split(',')
			.map((s) => s.trim())
			.filter(Boolean)
	);

	async function save(next: string[]) {
		pending = next.join(', ');
		await tick();
		formEl?.requestSubmit();
	}

	function toggleChip(chip: string) {
		const has = current.some((c) => c.toLowerCase() === chip);
		void save(has ? current.filter((c) => c.toLowerCase() !== chip) : [...current, chip]);
	}

	function addCustom() {
		const v = custom.trim();
		if (!v) return;
		if (current.some((c) => c.toLowerCase() === v.toLowerCase())) return onDone(false);
		void save([...current, v]);
	}

	const submit: SubmitFunction = () => {
		busy = true;
		err = null;
		return async ({ result, update }) => {
			busy = false;
			if (result.type === 'success') {
				await update({ navigate: false, reset: false, refreshAll: false });
				custom = '';
				await onDone(true);
			} else if (result.type === 'failure') {
				err = (result.data?.message as string | undefined) ?? 'Could not save.';
			} else {
				err = 'Could not save.';
			}
		};
	};
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="mt-1.5 flex flex-wrap items-center justify-end gap-1.5 rounded-md border border-amber-300/70 bg-amber-50 px-2 py-1.5 dark:border-amber-800 dark:bg-amber-950/40"
	onkeydown={(e) => {
		if (e.key === 'Escape') onDone(false);
	}}
>
	<span class="text-xs font-medium text-amber-900 dark:text-amber-200" title="Need to add">
		Add:
	</span>
	{#each CHIPS as chip (chip)}
		{@const on = current.some((c) => c.toLowerCase() === chip)}
		<button
			type="button"
			disabled={busy}
			aria-pressed={on}
			class={cn(
				'rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize disabled:opacity-50',
				on
					? 'border-amber-500 bg-amber-500 text-white dark:bg-amber-600'
					: 'border-amber-300 bg-background text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:text-amber-200 dark:hover:bg-amber-900'
			)}
			onclick={() => toggleChip(chip)}
		>
			{on ? '✓ ' : '+ '}{chip}
		</button>
	{/each}
	<input
		type="text"
		bind:value={custom}
		maxlength={40}
		placeholder="other…"
		aria-label="Someone else to add"
		disabled={busy}
		class="h-7 w-16 min-w-16 flex-1 rounded-md border border-amber-300 bg-background px-2 text-xs sm:max-w-40 dark:border-amber-700"
		onkeydown={(e) => {
			if (e.key === 'Enter') {
				e.preventDefault();
				addCustom();
			}
		}}
	/>
	{#if current.length}
		<button
			type="button"
			disabled={busy}
			class="text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
			onclick={() => save([])}
		>
			Clear
		</button>
	{/if}
	<button
		type="button"
		class="rounded p-0.5 text-muted-foreground hover:text-foreground"
		aria-label="Close"
		onclick={() => onDone(false)}
	>
		<X class="size-3.5" />
	</button>
	{#if err}
		<p class="w-full text-xs text-destructive" role="alert">{err}</p>
	{/if}
	<form bind:this={formEl} method="POST" action="?/setNeedsToAdd" use:enhance={submit} hidden>
		<input type="hidden" name="household_id" value={householdId} />
		<input type="hidden" name="needs_to_add" value={pending} />
	</form>
</div>
