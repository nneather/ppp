<script lang="ts">
	import { browser } from '$app/env';
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import Receipt from '@lucide/svelte/icons/receipt';
	import Plus from '@lucide/svelte/icons/plus';
	import { onDestroy } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { cn } from '#lib/utils.ts';
	import GenerateInvoiceSheet from '#lib/components/generate-invoice-sheet.svelte';
	import InvoicePaidUndoToast from '#lib/components/invoice-paid-undo-toast.svelte';
	import InvoicingViewToggle from '#lib/components/invoicing-view-toggle.svelte';
	import PageHeader from '#lib/components/page-header.svelte';
	import {
		formatYmdMediumChicago,
		formatYmdShortChicago
	} from '#lib/invoicing/chicago-date.ts';
	import type { PageProps } from './$types';
	import type { InvoiceStatus } from '#lib/types/invoicing.ts';

	let { data, form }: PageProps = $props();

	let sheetOpen = $state(false);
	let statusFilter = $state<'all' | 'active' | InvoiceStatus>('active');
	let pendingPaidId = $state<string | null>(null);
	let undoPending = $state(false);
	let undoToast = $state<{ invoiceId: string; invoiceNumber: string } | null>(null);
	let undoTimer = $state<number | null>(null);

	const formMessage = $derived(
		form && 'message' in form && !('kind' in form) ? (form as { message?: string }) : null
	);

	const paidActionError = $derived(
		form &&
			'kind' in form &&
			(form.kind === 'markPaid' || form.kind === 'unmarkPaid') &&
			'message' in form &&
			typeof form.message === 'string'
			? form.message
			: null
	);

	function clearUndoToast() {
		undoToast = null;
		if (undoTimer != null) {
			clearTimeout(undoTimer);
			undoTimer = null;
		}
	}

	function showUndoToast(invoiceId: string, invoiceNumber: string) {
		clearUndoToast();
		undoToast = { invoiceId, invoiceNumber };
		if (browser) {
			undoTimer = window.setTimeout(() => {
				clearUndoToast();
			}, 10_000);
		}
	}

	onDestroy(clearUndoToast);

	const markPaidEnhance: SubmitFunction = ({ formData }) => {
		pendingPaidId = String(formData.get('invoice_id') ?? '');
		return async ({ result, update }) => {
			pendingPaidId = null;
			if (result.type === 'success' && result.data && typeof result.data === 'object') {
				const d = result.data as {
					kind?: string;
					success?: boolean;
					invoiceId?: string;
					invoiceNumber?: string;
				};
				if (d.kind === 'markPaid' && d.success && d.invoiceId && d.invoiceNumber) {
					showUndoToast(d.invoiceId, d.invoiceNumber);
				}
			}
			await update({ navigate: false });
		};
	};

	const unmarkPaidEnhance: SubmitFunction = () => {
		undoPending = true;
		return async ({ result, update }) => {
			undoPending = false;
			if (result.type === 'success') clearUndoToast();
			await update({ navigate: false });
		};
	};

	const filteredInvoices = $derived.by(() => {
		if (statusFilter === 'all') return data.invoices;
		if (statusFilter === 'active')
			return data.invoices.filter((inv) => inv.status === 'draft' || inv.status === 'sent');
		return data.invoices.filter((inv) => inv.status === statusFilter);
	});

	function statusVariant(s: InvoiceStatus): 'default' | 'secondary' | 'outline' | 'destructive' {
		if (s === 'paid') return 'secondary';
		if (s === 'sent') return 'default';
		if (s === 'discarded') return 'destructive';
		return 'outline';
	}

	function formatPeriod(start: string, end: string): string {
		if (start === end) {
			return formatYmdMediumChicago(start);
		}
		const y = start.slice(0, 4);
		return `${formatYmdShortChicago(start)} – ${formatYmdShortChicago(end)}, ${y}`;
	}

	function money(n: number): string {
		return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(n);
	}

	const statusFilters: { id: typeof statusFilter; label: string }[] = [
		{ id: 'active', label: 'Active' },
		{ id: 'draft', label: 'Draft' },
		{ id: 'sent', label: 'Sent' },
		{ id: 'paid', label: 'Paid' },
		{ id: 'discarded', label: 'Discarded' },
		{ id: 'all', label: 'All' }
	];
</script>

<svelte:head>
	<title>Invoices — ppp</title>
</svelte:head>

<div class="relative mx-auto max-w-3xl px-4 pt-6 pb-28 md:px-6 md:pt-8 md:pb-10">
	<PageHeader title="Invoicing" subtitle="Invoices" class="mb-6" lead={headerLead} actions={headerActions} />

	{#snippet headerLead()}
		<Receipt class="size-7 shrink-0 md:size-6" />
	{/snippet}

	{#snippet headerActions()}
		<div class="flex w-full flex-col gap-3 sm:w-auto sm:items-end">
			<InvoicingViewToggle active="invoices" />
			<Button
				type="button"
				class="hidden h-10 gap-2 md:inline-flex"
				onclick={() => (sheetOpen = true)}
			>
				<Plus class="size-4" />
				Generate invoice
			</Button>
		</div>
	{/snippet}

	{#if data.error}
		<p
			class="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
		>
			{data.error}
		</p>
	{/if}

	{#if paidActionError}
		<p
			class="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
			role="alert"
		>
			{paidActionError}
		</p>
	{/if}

	{#if data.unbilledSummary.length > 0}
		<section
			class="mb-6 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm"
			aria-label="Unbilled entries by client"
		>
			<h2 class="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
				Unbilled
			</h2>
			<div class="flex flex-wrap gap-2">
				{#each data.unbilledSummary as u (u.client_id)}
					<Badge variant="secondary" class="gap-1.5 px-2.5 py-1 text-sm tabular-nums">
						<span class="max-w-[10rem] truncate font-medium text-foreground">{u.client_name}</span>
						<span class="text-muted-foreground">{u.count}</span>
					</Badge>
				{/each}
			</div>
		</section>
	{/if}

	<div
		class="mb-4 flex flex-col gap-3 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-sm sm:flex-row sm:items-center sm:justify-between"
	>
		<div
			class="flex flex-wrap rounded-lg border border-border bg-muted/40 p-0.5"
			role="group"
			aria-label="Filter by status"
		>
			{#each statusFilters as f (f.id)}
				<button
					type="button"
					class={cn(
						'min-h-9 rounded-md px-2.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm',
						statusFilter === f.id
							? 'bg-background text-foreground shadow-sm'
							: 'text-muted-foreground hover:text-foreground'
					)}
					aria-pressed={statusFilter === f.id}
					onclick={() => (statusFilter = f.id)}
				>
					{f.label}
				</button>
			{/each}
		</div>
	</div>

	{#if data.invoices.length === 0}
		<div
			class="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-16 text-center text-sm text-muted-foreground"
		>
			No invoices yet.
			<button
				type="button"
				class="mt-3 block w-full font-medium text-foreground underline-offset-4 hover:underline"
				onclick={() => (sheetOpen = true)}
			>
				Generate your first invoice
			</button>
		</div>
	{:else if filteredInvoices.length === 0}
		<p
			class="rounded-lg border border-border bg-muted/20 px-4 py-8 text-center text-sm text-muted-foreground"
		>
			No invoices match this filter.
		</p>
	{:else}
		<div class="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b border-border bg-muted/40 text-left text-muted-foreground">
						<th class="px-4 py-3 font-medium">Invoice</th>
						<th class="hidden px-2 py-3 font-medium sm:table-cell">Client</th>
						<th class="hidden px-2 py-3 font-medium md:table-cell">Period</th>
						<th class="px-2 py-3 font-medium">Status</th>
						<th class="px-4 py-3 text-right font-medium">Total</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-border">
					{#each filteredInvoices as inv (inv.id)}
						<tr class="hover:bg-muted/30">
							<td class="px-4 py-3">
								<div class="flex flex-wrap items-center gap-2">
									<a
										href="/invoicing/invoices/{inv.id}"
										class="font-medium text-foreground underline-offset-4 hover:underline"
									>
										{inv.invoice_number}
									</a>
									{#if inv.status === 'sent'}
										<form method="POST" action="?/markPaid" use:enhance={markPaidEnhance}>
											<input type="hidden" name="invoice_id" value={inv.id} />
											<Button
												type="submit"
												size="sm"
												variant="outline"
												class="min-h-9 sm:min-h-7"
												disabled={pendingPaidId === inv.id}
												aria-label="Mark {inv.invoice_number} as paid"
											>
												{pendingPaidId === inv.id ? 'Updating…' : 'Mark paid'}
											</Button>
										</form>
									{/if}
								</div>
								<p class="mt-0.5 text-muted-foreground sm:hidden">{inv.client_name}</p>
							</td>
							<td class="hidden px-2 py-3 text-muted-foreground sm:table-cell">{inv.client_name}</td
							>
							<td class="hidden px-2 py-3 text-muted-foreground md:table-cell">
								{formatPeriod(inv.period_start, inv.period_end)}
							</td>
							<td class="px-2 py-3">
								<Badge variant={statusVariant(inv.status)} class="capitalize">{inv.status}</Badge>
							</td>
							<td class="px-4 py-3 text-right font-medium text-foreground tabular-nums">
								{money(inv.total)}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}

	<Button
		type="button"
		class="fixed right-4 z-40 size-14 rounded-full shadow-lg md:hidden"
		style="bottom: calc(4.5rem + env(safe-area-inset-bottom, 0px) + 0.5rem);"
		aria-label="Generate invoice"
		onclick={() => (sheetOpen = true)}
	>
		<Plus class="size-7" />
	</Button>
</div>

<GenerateInvoiceSheet
	bind:open={sheetOpen}
	clients={data.clients}
	unbilledBounds={data.unbilledBounds}
	unbilledEntries={data.unbilledEntries}
	formMessage={sheetOpen ? formMessage : null}
/>

{#if undoToast}
	<InvoicePaidUndoToast
		invoiceId={undoToast.invoiceId}
		invoiceNumber={undoToast.invoiceNumber}
		pending={undoPending}
		liftForFab
		onDismiss={clearUndoToast}
		enhanceUndo={unmarkPaidEnhance}
	/>
{/if}
