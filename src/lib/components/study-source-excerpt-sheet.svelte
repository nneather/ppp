<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Sheet from '#lib/components/ui/sheet/index.ts';
	import { blurFocusedWithin } from '#lib/ui/viewport-drift.ts';
	import {
		EXCERPT_PAGE_MAX,
		EXCERPT_TEXT_MAX,
		type StudySourceExcerptView
	} from '#lib/studies/source-excerpt.ts';

	/**
	 * Add or edit one quote entry on a study source (decision 410; a study note
	 * with a quote, the comment stored as the note body). `excerpt` null =
	 * add. Bottom sheet with 16 px fields so iOS does not zoom; Save sits under
	 * the fields and the body scrolls above the keyboard.
	 */
	let {
		open = $bindable(false),
		sourceId,
		subject,
		excerpt = null,
		onSaved
	}: {
		open?: boolean;
		sourceId: string;
		subject: string;
		excerpt?: StudySourceExcerptView | null;
		onSaved?: () => void | Promise<void>;
	} = $props();

	let page = $state('');
	let quote = $state('');
	let comment = $state('');
	let pending = $state(false);
	let errorMessage = $state<string | null>(null);
	let wasOpen = false;
	let contentEl = $state<HTMLElement | null>(null);

	/**
	 * Close with the keyboard dropped first: blur while the field still exists so
	 * iOS does not leave the document scrolled up by the keyboard height ([411]).
	 */
	function close() {
		blurFocusedWithin(contentEl);
		open = false;
	}

	$effect(() => {
		if (open && !wasOpen) {
			page = excerpt?.page ?? '';
			quote = excerpt?.quote ?? '';
			comment = excerpt?.comment ?? '';
			errorMessage = null;
			pending = false;
		}
		wasOpen = open;
	});

	const editing = $derived(excerpt !== null);
	const fieldId = $derived(`excerpt-${excerpt?.id ?? `new-${sourceId}`}`);
	/** A quote entry needs its quote; page and comment are optional. */
	const empty = $derived(!quote.trim());

	const submit: SubmitFunction = () => {
		pending = true;
		errorMessage = null;
		return async ({ result }) => {
			pending = false;
			if (result.type === 'success') {
				close();
				await onSaved?.();
				return;
			}
			if (result.type === 'failure') {
				errorMessage = (result.data as { message?: string } | undefined)?.message ?? 'Could not save.';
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

<Sheet.Root
	bind:open
	onOpenChange={(next) => {
		if (!next) blurFocusedWithin(contentEl);
	}}
>
	<Sheet.Content
		bind:ref={contentEl}
		side="bottom"
		class="mx-auto flex max-h-[calc(100dvh_-_env(safe-area-inset-top,0px)_-_0.5rem)] w-full flex-col gap-0 overflow-hidden rounded-t-xl p-0 md:max-w-xl"
	>
		<Sheet.Header class="shrink-0 border-b border-border px-4 pt-3 pr-12 pb-3 text-left">
			<Sheet.Title class="text-base">{editing ? 'Edit excerpt' : 'Add excerpt'}</Sheet.Title>
			<Sheet.Description class="line-clamp-2 text-xs text-muted-foreground">{subject}</Sheet.Description>
		</Sheet.Header>

		<form
			method="POST"
			action={editing ? '?/updateStudySourceExcerpt' : '?/createStudySourceExcerpt'}
			use:enhance={submit}
			class="flex min-h-0 flex-1 flex-col"
		>
			{#if excerpt}
				<input type="hidden" name="excerpt_id" value={excerpt.id} />
			{:else}
				<input type="hidden" name="source_id" value={sourceId} />
			{/if}

			<div class="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 pt-3 pb-2">
				<div>
					<label for={`${fieldId}-page`} class="block text-sm font-medium text-foreground">Page</label>
					<input
						id={`${fieldId}-page`}
						name="page"
						type="text"
						inputmode="text"
						autocomplete="off"
						bind:value={page}
						maxlength={EXCERPT_PAGE_MAX}
						placeholder="235"
						class="mt-1 flex h-11 w-36 rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:ring-[3px] focus-visible:ring-ring md:h-9"
					/>
				</div>
				<div>
					<label for={`${fieldId}-quote`} class="block text-sm font-medium text-foreground">Quote</label>
					<textarea
						id={`${fieldId}-quote`}
						name="quote"
						required
						bind:value={quote}
						rows={6}
						maxlength={EXCERPT_TEXT_MAX}
						class="mt-1 flex min-h-32 w-full rounded-lg border border-input bg-background px-3 py-2 text-base leading-relaxed outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
					></textarea>
				</div>
				<div>
					<label for={`${fieldId}-comment`} class="block text-sm font-medium text-foreground">
						My comment
					</label>
					<textarea
						id={`${fieldId}-comment`}
						name="comment"
						bind:value={comment}
						rows={4}
						maxlength={EXCERPT_TEXT_MAX}
						class="mt-1 flex min-h-24 w-full rounded-lg border border-input bg-background px-3 py-2 text-base leading-relaxed outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
					></textarea>
				</div>
				<p role="alert" class="text-sm text-destructive empty:hidden">{errorMessage ?? ''}</p>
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
					onclick={close}
				/>
				<Button
					type="submit"
					class="min-h-11 flex-1 md:min-h-9"
					hotkey="s"
					disabled={pending || empty}
					label={pending ? 'Saving…' : 'Save'}
				/>
			</div>
		</form>
	</Sheet.Content>
</Sheet.Root>
