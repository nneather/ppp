<script lang="ts">
	import { beforeNavigate, goto, invalidate } from '$app/navigation';
	import { browser } from '$app/env';
	import { onMount } from 'svelte';
	import BookForm from '#lib/components/book-form.svelte';
	import ConfirmDialog from '#lib/components/confirm-dialog.svelte';
	import {
		LIBRARY_OL_PREFILL_KEY,
		type OpenLibraryBookPrefill
	} from '#lib/library/open-library-prefill.ts';
	import { LIBRARY_SCAN_SESSION_KEY } from '#lib/library/scan-session.ts';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import PageHeader from '#lib/components/page-header.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let olPrefill = $state<OpenLibraryBookPrefill | null>(null);
	let scanSessionFromAdd = $state(false);

	$effect(() => {
		if (!browser) return;
		const raw = sessionStorage.getItem(LIBRARY_OL_PREFILL_KEY);
		if (!raw) return;
		try {
			const parsed = JSON.parse(raw) as OpenLibraryBookPrefill;
			if (parsed && typeof parsed.isbn === 'string') olPrefill = parsed;
		} catch {
			olPrefill = null;
		}
	});

	onMount(() => {
		if (!browser) return;
		try {
			if (sessionStorage.getItem(LIBRARY_SCAN_SESSION_KEY) === '1') {
				scanSessionFromAdd = true;
				sessionStorage.removeItem(LIBRARY_SCAN_SESSION_KEY);
			}
		} catch {
			/* ignore */
		}
	});

	function clearOlPrefill() {
		if (browser) sessionStorage.removeItem(LIBRARY_OL_PREFILL_KEY);
		olPrefill = null;
	}

	const formMessage = $derived.by(() => {
		const f = form as { kind?: string; message?: string } | null;
		if (!f) return null;
		if (f.kind === 'createBook') return f;
		return null;
	});

	let dirty = $state(false);
	let confirmDiscardOpen = $state(false);
	let pendingNav = $state<URL | null>(null);
	let confirmedDiscard = $state(false);

	beforeNavigate(({ cancel, to, type, shallow }) => {
		// Kit 3: shallow goto (URL-only updates) now fires nav hooks; never treat it as leaving.
		if (shallow) return;
		if (!dirty || confirmedDiscard) return;
		if (type === 'leave') return;
		if (!to) return;
		cancel();
		pendingNav = to.url;
		confirmDiscardOpen = true;
	});

	function discardAndGo() {
		confirmedDiscard = true;
		confirmDiscardOpen = false;
		const next = pendingNav;
		pendingNav = null;
		if (next) goto(next);
	}

	async function onSaved(bookId: string, opts?: { returnToScanner?: boolean }) {
		confirmedDiscard = true; // success path; bypass beforeNavigate
		await invalidate('app:library:facets');
		await invalidate('app:library:list');
		if (opts?.returnToScanner) {
			goto('/library/add');
		} else {
			goto(`/library/books/${bookId}`);
		}
	}

	function handleCancel() {
		pendingNav = new URL('/library', window.location.origin);
		if (dirty) {
			confirmDiscardOpen = true;
		} else {
			goto('/library');
		}
	}

	function handleBackToScanner() {
		pendingNav = new URL('/library/add', window.location.origin);
		if (dirty) {
			confirmDiscardOpen = true;
		} else {
			goto('/library/add');
		}
	}
</script>

<svelte:head>
	<title>New book — Library — ppp</title>
</svelte:head>

{#snippet newBookLead()}
	<BookOpen class="size-6" />
{/snippet}

<div class="mx-auto max-w-5xl px-4 py-6 md:px-6 md:py-8">
	<PageHeader
		back={{ href: '/library', label: 'Library' }}
		title="New book"
		lead={newBookLead}
		class="mb-6"
	/>

	<BookForm
		mode="create"
		book={null}
		people={data.people}
		personBookCounts={data.personBookCounts}
		series={data.series}
		publishers={data.publishers}
		bibleBooks={data.bibleBooks}
		{formMessage}
		{onSaved}
		onDirtyChange={(d) => (dirty = d)}
		openLibraryPrefill={olPrefill}
		onOpenLibraryPrefillConsumed={clearOlPrefill}
		onCancel={handleCancel}
		scanSessionLayout={scanSessionFromAdd}
		onBackToScanner={scanSessionFromAdd ? handleBackToScanner : undefined}
	/>
</div>

<ConfirmDialog
	bind:open={confirmDiscardOpen}
	title="Discard unsaved changes?"
	description="You have unsaved edits to this book. Leaving will lose them."
	confirmLabel="Discard"
	cancelLabel="Keep editing"
	destructive
	onConfirm={discardAndGo}
/>
