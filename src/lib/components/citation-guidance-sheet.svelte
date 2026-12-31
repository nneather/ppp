<script lang="ts" module>
	import type { CitationGuidance } from '#lib/library/citation-guidance.ts';

	export type CitationGuidanceSaved = {
		target: 'book' | 'essay';
		id: string;
		citation_guidance: CitationGuidance | null;
		citation_guidance_note: string | null;
	};
</script>

<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Sheet from '#lib/components/ui/sheet/index.ts';
	import {
		CITATION_GUIDANCE_EDITOR_OPTIONS,
		CITATION_GUIDANCE_NOTE_MAX,
		parseCitationGuidance
	} from '#lib/library/citation-guidance.ts';
	import { cn } from '#lib/utils.js';

	/**
	 * Owner-only bottom sheet to set or clear citation guidance on a book or
	 * one article ([390]). One instance per page; callers swap `target` / `id`.
	 * Posts `?/updateCitationGuidance` and hands the saved values to `onSaved`
	 * without `invalidateAll`, so long article lists keep their scroll position.
	 */
	let {
		open = $bindable(false),
		target,
		id,
		subject,
		guidance,
		note,
		action = '?/updateCitationGuidance',
		onSaved
	}: {
		open?: boolean;
		target: 'book' | 'essay';
		id: string;
		/** What is being labeled, shown under the title (book or article title). */
		subject: string;
		guidance: string | null | undefined;
		note: string | null | undefined;
		action?: string;
		onSaved?: (saved: CitationGuidanceSaved) => void;
	} = $props();

	let choice = $state<CitationGuidance | ''>('');
	let noteDraft = $state('');
	let pending = $state(false);
	let errorMessage = $state<string | null>(null);
	let wasOpen = false;

	// Prefill each time the sheet opens (not while it is open).
	$effect(() => {
		if (open && !wasOpen) {
			choice = parseCitationGuidance(guidance) ?? '';
			noteDraft = note ?? '';
			errorMessage = null;
			pending = false;
		}
		wasOpen = open;
	});

	const noteDisabled = $derived(choice === '');
	const radioName = $derived(`citation-guidance-${target}`);

	const submit: SubmitFunction = () => {
		pending = true;
		errorMessage = null;
		return async ({ result }) => {
			pending = false;
			if (result.type === 'success') {
				const data = result.data as Partial<CitationGuidanceSaved> & { success?: boolean };
				if (data?.success && data.id && (data.target === 'book' || data.target === 'essay')) {
					onSaved?.({
						target: data.target,
						id: data.id,
						citation_guidance: parseCitationGuidance(data.citation_guidance),
						citation_guidance_note: data.citation_guidance_note ?? null
					});
					open = false;
					return;
				}
				errorMessage = 'Could not save.';
				return;
			}
			if (result.type === 'failure') {
				const msg = (result.data as { message?: string } | undefined)?.message;
				errorMessage = msg ?? 'Could not save.';
				return;
			}
			if (result.type === 'error') {
				errorMessage = result.error?.message ?? 'Could not save.';
				return;
			}
			errorMessage = 'Could not save.';
		};
	};
</script>

<Sheet.Root bind:open>
	<Sheet.Content
		side="bottom"
		class="mx-auto flex max-h-[calc(100dvh_-_env(safe-area-inset-top,0px)_-_0.75rem)] w-full flex-col gap-0 overflow-hidden rounded-t-xl p-0 md:max-w-lg"
	>
		<Sheet.Header class="shrink-0 border-b border-border px-4 pt-3 pb-3 pr-12 text-left">
			<Sheet.Title class="text-base">Citation guidance</Sheet.Title>
			<Sheet.Description class="line-clamp-2 text-xs text-muted-foreground">
				{subject}
			</Sheet.Description>
		</Sheet.Header>

		<form
			method="POST"
			{action}
			use:enhance={submit}
			class="flex min-h-0 flex-1 flex-col"
		>
			<input type="hidden" name="target" value={target} />
			<input type="hidden" name="id" value={id} />

			<div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-2">
				<fieldset>
					<legend class="sr-only">For new papers</legend>
					<div class="flex flex-col gap-1">
						{#each CITATION_GUIDANCE_EDITOR_OPTIONS as opt (opt.value)}
							<label
								class={cn(
									'flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border px-3 text-sm md:min-h-9',
									choice === opt.value
										? 'border-primary bg-primary/5 font-medium text-foreground'
										: 'border-border text-foreground'
								)}
							>
								<input
									type="radio"
									name="citation_guidance"
									value={opt.value}
									checked={choice === opt.value}
									onchange={() => (choice = opt.value)}
									class="size-4 shrink-0"
								/>
								<span>{opt.label}</span>
							</label>
						{/each}
					</div>
				</fieldset>

				<label for={`${radioName}-note`} class="mt-3 block text-xs font-medium text-muted-foreground">
					Note (optional)
				</label>
				<textarea
					id={`${radioName}-note`}
					name="citation_guidance_note"
					bind:value={noteDraft}
					rows={3}
					maxlength={CITATION_GUIDANCE_NOTE_MAX}
					disabled={noteDisabled}
					aria-describedby={`${radioName}-note-hint`}
					class="mt-1 flex min-h-20 w-full rounded-lg border border-input bg-background px-3 py-2 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring disabled:opacity-50"
					placeholder="Why, in a few words"
				></textarea>
				<p id={`${radioName}-note-hint`} class="mt-1 text-xs text-muted-foreground">
					{noteDisabled
						? target === 'essay'
							? 'None clears the label and the note; the article then follows the book.'
							: 'None clears the label and the note.'
						: 'Shown under the label.'}
				</p>

				<p role="alert" class="mt-2 text-sm text-destructive empty:hidden">{errorMessage ?? ''}</p>
			</div>

			<div
				class="flex shrink-0 gap-2 border-t border-border bg-popover px-4 pt-3 pb-[max(1rem,calc(env(safe-area-inset-bottom,0px)+0.75rem))]"
			>
				<Button
					type="button"
					variant="outline"
					class="min-h-11 flex-1 md:min-h-9"
					hotkey="Escape"
					label="Cancel"
					onclick={() => (open = false)}
				/>
				<Button
					type="submit"
					class="min-h-11 flex-1 md:min-h-9"
					hotkey="s"
					disabled={pending}
					label={pending ? 'Saving…' : 'Save'}
				/>
			</div>
		</form>
	</Sheet.Content>
</Sheet.Root>
