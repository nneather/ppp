<script lang="ts">
	import { deserialize } from '$app/forms';
	import { onDestroy } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as Sheet from '#lib/components/ui/sheet/index.ts';
	import {
		NOTES_AUTOSAVE_MS,
		NOTES_SAVE_LABELS,
		SOURCE_NOTES_MAX,
		sourceNotesChanged,
		sourceNotesEditorText,
		sourceNotesValue,
		type NotesSaveState
	} from '#lib/studies/source-notes.ts';
	import { cn } from '#lib/utils.ts';
	import { blurFocusedWithin } from '#lib/ui/viewport-drift.ts';

	/**
	 * Near-full-screen reading-notes editor for one study source (decision 410).
	 * Autosaves after a pause in typing and flushes on blur, close, tab hide, and
	 * page hide. Writes only when the text differs from what is stored, and sends
	 * it verbatim. Done sits at the top so the iPhone keyboard never covers it.
	 */
	let {
		open = $bindable(false),
		sourceId,
		subject,
		notes,
		action = '?/updatePaperSourceNotes',
		onSaved,
		onClosed
	}: {
		open?: boolean;
		sourceId: string;
		/** Source title, shown under the heading. */
		subject: string;
		/** Stored notes. Read when the sheet opens, not while it is open. */
		notes: string | null;
		action?: string;
		/** After each successful save, with the stored value. */
		onSaved?: (notes: string | null) => void;
		/** After the sheet closes; `saved` is true when anything was written. */
		onClosed?: (saved: boolean) => void;
	} = $props();

	let draft = $state('');
	let baseline = $state('');
	let saveState = $state<NotesSaveState>('idle');
	let errorMessage = $state<string | null>(null);
	let savedThisSession = $state(false);
	let textareaEl = $state<HTMLTextAreaElement | null>(null);
	let contentEl = $state<HTMLElement | null>(null);
	let timer: ReturnType<typeof setTimeout> | null = null;
	let inflight: Promise<void> | null = null;
	let wasOpen = false;
	let closing = false;
	const KEEPALIVE_MAX_BYTES = 60_000;

	const dirty = $derived(sourceNotesChanged(baseline, draft));
	const statusLabel = $derived.by(() => {
		if (saveState === 'error' || saveState === 'saving') return NOTES_SAVE_LABELS[saveState];
		return dirty ? NOTES_SAVE_LABELS.dirty : NOTES_SAVE_LABELS[saveState];
	});

	$effect(() => {
		if (open && !wasOpen) {
			baseline = sourceNotesEditorText(notes);
			draft = baseline;
			saveState = 'idle';
			errorMessage = null;
			savedThisSession = false;
			closing = false;
			queueMicrotask(() => {
				const el = textareaEl;
				if (!el) return;
				el.focus({ preventScroll: true });
				el.setSelectionRange(el.value.length, el.value.length);
			});
		}
		wasOpen = open;
	});

	function clearTimer() {
		if (timer) clearTimeout(timer);
		timer = null;
	}

	function schedule() {
		clearTimer();
		timer = setTimeout(() => {
			timer = null;
			void save();
		}, NOTES_AUTOSAVE_MS);
	}

	function onInput() {
		if (saveState === 'error') errorMessage = null;
		if (sourceNotesChanged(baseline, draft)) {
			if (saveState !== 'saving') saveState = 'dirty';
			schedule();
		} else {
			clearTimer();
			if (saveState === 'dirty' || saveState === 'error') saveState = savedThisSession ? 'saved' : 'idle';
		}
	}

	async function post(text: string, keepalive: boolean): Promise<void> {
		const body = new URLSearchParams();
		body.set('source_id', sourceId);
		// URLSearchParams keeps the text as typed (form posts rewrite line breaks to CRLF).
		body.set('notes', text);
		const encoded = body.toString();
		// Browsers reject keepalive bodies over 64 KB; a long note sends a normal request instead.
		const res = await fetch(action, {
			method: 'POST',
			body: encoded,
			keepalive: keepalive && encoded.length < KEEPALIVE_MAX_BYTES,
			headers: {
				accept: 'application/json',
				'content-type': 'application/x-www-form-urlencoded;charset=UTF-8',
				'x-sveltekit-action': 'true'
			}
		});
		let result: ReturnType<typeof deserialize>;
		try {
			result = deserialize(await res.text());
		} catch {
			// An expired session answers with the login page, not an action result.
			throw new Error('Could not save. Reload the page and sign in again.');
		}
		if (result.type === 'success') return;
		if (result.type === 'failure') {
			const msg = (result.data as { message?: string } | undefined)?.message;
			throw new Error(msg ?? 'Could not save.');
		}
		if (result.type === 'error') throw new Error(result.error?.message ?? 'Could not save.');
		throw new Error('Signed out? Notes were not saved.');
	}

	/** Save the current draft if it differs from the stored text. One request at a time. */
	async function save(keepalive = false): Promise<void> {
		clearTimer();
		if (inflight) {
			await inflight;
			if (sourceNotesChanged(baseline, draft)) return save(keepalive);
			return;
		}
		const text = draft;
		if (!sourceNotesChanged(baseline, text)) return;
		if (text.length > SOURCE_NOTES_MAX) {
			saveState = 'error';
			errorMessage = `Notes are limited to ${SOURCE_NOTES_MAX.toLocaleString('en-US')} characters.`;
			return;
		}
		saveState = 'saving';
		errorMessage = null;
		let ok = false;
		inflight = (async () => {
			try {
				await post(text, keepalive);
				baseline = text;
				savedThisSession = true;
				onSaved?.(sourceNotesValue(text));
				saveState = 'saved';
				ok = true;
			} catch (e) {
				saveState = 'error';
				errorMessage =
					e instanceof TypeError
						? 'No connection. Notes were not saved.'
						: e instanceof Error
							? e.message
							: 'Could not save.';
			}
		})();
		try {
			await inflight;
		} finally {
			inflight = null;
		}
		// Typing continued during the request: queue the next save.
		if (ok && sourceNotesChanged(baseline, draft)) {
			saveState = 'dirty';
			schedule();
		}
	}

	function finishClose() {
		blurFocusedWithin(contentEl);
		clearTimer();
		closing = false;
		open = false;
		onClosed?.(savedThisSession);
	}

	async function requestClose() {
		if (closing) return;
		closing = true;
		// Drop the keyboard while the textarea still exists; unmounting a focused
		// field leaves iOS with the document scrolled up by the keyboard height ([411]).
		blurFocusedWithin(contentEl);
		await save();
		if (saveState === 'error') {
			closing = false;
			return;
		}
		finishClose();
	}

	/** Leaving the page or app: send what is pending without waiting for the response. */
	function flushOnHide() {
		if (!open) return;
		if (sourceNotesChanged(baseline, draft)) void save(true);
	}

	function onVisibility() {
		if (document.visibilityState === 'hidden') flushOnHide();
	}

	onDestroy(() => {
		// Navigating away with the keyboard up: blur before the field is removed ([411]).
		if (textareaEl) blurFocusedWithin(textareaEl);
		clearTimer();
		if (open && sourceNotesChanged(baseline, draft)) void save(true);
	});
</script>

<svelte:window onpagehide={flushOnHide} />
<svelte:document onvisibilitychange={onVisibility} />

<Sheet.Root
	{open}
	onOpenChange={(next) => {
		if (next) open = true;
		else void requestClose();
	}}
>
	<Sheet.Content
		bind:ref={contentEl}
		side="bottom"
		showCloseButton={false}
		class="mx-auto flex h-[calc(100dvh_-_env(safe-area-inset-top,0px)_-_0.5rem)] w-full flex-col gap-0 overflow-hidden rounded-t-xl p-0 md:h-[min(85dvh,48rem)] md:max-w-2xl"
		onEscapeKeydown={(e) => {
			e.preventDefault();
			void requestClose();
		}}
		onInteractOutside={(e) => {
			e.preventDefault();
			void requestClose();
		}}
	>
		<div class="flex shrink-0 items-center gap-2 border-b border-border px-4 py-2">
			<Sheet.Header class="min-w-0 flex-1 gap-0 p-0 text-left">
				<Sheet.Title class="text-base">Notes</Sheet.Title>
				<Sheet.Description class="truncate text-xs text-muted-foreground">{subject}</Sheet.Description>
			</Sheet.Header>
			<p
				role="status"
				class={cn(
					'shrink-0 text-xs tabular-nums',
					saveState === 'error' ? 'font-medium text-destructive' : 'text-muted-foreground'
				)}
			>
				{statusLabel}
			</p>
			<Button
				type="button"
				class="min-h-11 shrink-0 px-4 md:min-h-9"
				hotkey="Escape"
				label="Done"
				onclick={() => void requestClose()}
			/>
		</div>

		{#if saveState === 'error'}
			<div
				role="alert"
				class="flex shrink-0 flex-wrap items-center gap-2 border-b border-destructive/30 bg-destructive/5 px-4 py-2 text-sm text-destructive"
			>
				<span class="min-w-0 flex-1">{errorMessage ?? 'Could not save.'}</span>
				<Button
					type="button"
					variant="outline"
					class="min-h-11 md:min-h-9"
					onclick={() => void save()}
				>
					Retry
				</Button>
				<Button
					type="button"
					variant="ghost"
					class="min-h-11 text-destructive md:min-h-9"
					onclick={finishClose}
				>
					Close without saving
				</Button>
			</div>
		{/if}

		<textarea
			bind:this={textareaEl}
			bind:value={draft}
			oninput={onInput}
			onblur={() => void save()}
			aria-label={`Research notes for ${subject}`}
			placeholder="Reading notes: argument, key pages, where it fits…"
			autocapitalize="sentences"
			spellcheck="true"
			class="min-h-0 w-full flex-1 resize-none overscroll-contain bg-background px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom,0px))] text-base leading-relaxed outline-none placeholder:text-muted-foreground"
		></textarea>
	</Sheet.Content>
</Sheet.Root>
