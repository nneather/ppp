<script lang="ts">
	import { browser } from '$app/env';
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { onDestroy } from 'svelte';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import ConfirmDialog from '#lib/components/confirm-dialog.svelte';
	import InvoicePaidUndoToast from '#lib/components/invoice-paid-undo-toast.svelte';
	import PageHeader from '#lib/components/page-header.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Separator } from '#lib/components/ui/separator/index.ts';
	import {
		formatInstantInChicago,
		formatYmdLongChicago
	} from '#lib/invoicing/chicago-date.ts';
	import type { PageProps } from './$types';
	import type { InvoiceStatus } from '#lib/types/invoicing.ts';

	let { data, form }: PageProps = $props();

	const discardMessage = $derived(
		form && 'message' in form ? (form as { message?: string }).message : undefined
	);

	const sendError = $derived(
		form && 'sendError' in form ? (form as { sendError?: string }).sendError : undefined
	);

	const sendTestError = $derived(
		form && 'sendTestError' in form ? (form as { sendTestError?: string }).sendTestError : undefined
	);

	const markPaidError = $derived(
		form &&
			'kind' in form &&
			(form.kind === 'markPaid' || form.kind === 'unmarkPaid') &&
			'message' in form &&
			typeof form.message === 'string'
			? form.message
			: undefined
	);

	const downloadError = $derived(
		form && 'downloadError' in form ? (form as { downloadError?: string }).downloadError : undefined
	);

	let discardPending = $state(false);
	let dialogPending = $state(false);
	let downloadPending = $state(false);
	let markPaidPending = $state(false);
	let unmarkPaidPending = $state(false);
	let sendOpen = $state(false);
	let undoToast = $state<{ invoiceId: string; invoiceNumber: string } | null>(null);
	let undoTimer = $state<number | null>(null);

	// Shared confirm dialog for the destructive discard flows.
	let confirmOpen = $state(false);
	let confirmTitle = $state('');
	let confirmDescription = $state('');
	let confirmLabel = $state('Confirm');
	let confirmDestructive = $state(true);
	let confirmFormId = $state<string | null>(null);
	const confirmPending = $derived(discardPending);
	let emailBody = $state('');
	let toEmail = $state('');
	let ccEmails = $state('');
	let bccEmails = $state('');
	/** Shown after a successful test send (cleared when opening the dialog again). */
	let testSentNotice = $state<string | null>(null);

	const inv = $derived(data.invoice);

	function defaultEmailBody(): string {
		return `Please find attached invoice ${inv.invoice_number} for the billing period ${formatPeriod(inv.period_start, inv.period_end)}. Total due: ${money(inv.total)}.`;
	}

	function openSendDialog() {
		emailBody = defaultEmailBody();
		testSentNotice = null;
		toEmail = data.sendDefaults.to;
		ccEmails = data.sendDefaults.cc.join(', ');
		bccEmails = data.sendDefaults.bcc.join(', ');
		sendOpen = true;
	}

	const discardEnhance: SubmitFunction = () => {
		discardPending = true;
		return async ({ update }) => {
			discardPending = false;
			confirmOpen = false;
			await update({ navigate: false });
		};
	};

	const sendDialogEnhance: SubmitFunction = () => {
		dialogPending = true;
		return async ({ result, update }) => {
			dialogPending = false;
			if (result.type === 'success' && result.data && typeof result.data === 'object') {
				const d = result.data as {
					success?: boolean;
					testSent?: boolean;
					testEmail?: string;
				};
				if (d.success) {
					sendOpen = false;
					testSentNotice = null;
				} else if (d.testSent && d.testEmail) {
					testSentNotice = d.testEmail;
				}
			}
			await update({ navigate: false });
		};
	};

	const downloadEnhance: SubmitFunction = () => {
		downloadPending = true;
		return async ({ result, update }) => {
			downloadPending = false;
			if (
				result.type === 'success' &&
				result.data &&
				typeof result.data === 'object' &&
				'pdfDownload' in result.data
			) {
				const pd = (result.data as { pdfDownload: { pdf: string; filename: string } }).pdfDownload;
				const bytes = Uint8Array.from(atob(pd.pdf), (c) => c.charCodeAt(0));
				const blob = new Blob([bytes], { type: 'application/pdf' });
				const url = URL.createObjectURL(blob);
				const a = document.createElement('a');
				a.href = url;
				a.download = pd.filename;
				a.click();
				URL.revokeObjectURL(url);
			}
			await update({ navigate: false });
		};
	};

	const markPaidEnhance: SubmitFunction = () => {
		markPaidPending = true;
		return async ({ result, update }) => {
			markPaidPending = false;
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
		unmarkPaidPending = true;
		return async ({ result, update }) => {
			unmarkPaidPending = false;
			if (result.type === 'success') clearUndoToast();
			await update({ navigate: false });
		};
	};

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

	function askDiscard(kind: 'draft' | 'sent') {
		confirmTitle = kind === 'draft' ? 'Discard this draft?' : 'Discard this sent invoice?';
		confirmDescription =
			kind === 'draft'
				? 'Time entries will return to unbilled and this invoice will be removed.'
				: 'Linked time entries will return to unbilled so you can bill them again on a new invoice. The sent invoice record will be archived as discarded.';
		confirmLabel = kind === 'draft' ? 'Discard draft' : 'Discard invoice';
		confirmDestructive = true;
		confirmFormId = 'discard-invoice-form';
		confirmOpen = true;
	}

	function submitConfirm() {
		if (typeof document === 'undefined' || !confirmFormId) return;
		const formEl = document.getElementById(confirmFormId) as HTMLFormElement | null;
		formEl?.requestSubmit();
	}

	function statusVariant(s: InvoiceStatus): 'default' | 'secondary' | 'outline' | 'destructive' {
		if (s === 'paid') return 'secondary';
		if (s === 'sent') return 'default';
		if (s === 'discarded') return 'destructive';
		return 'outline';
	}

	function formatPeriod(start: string, end: string): string {
		if (start === end) {
			return formatYmdLongChicago(start);
		}
		return `${fmtLong(start)} – ${fmtLong(end)}`;
	}

	function fmtLong(ymd: string): string {
		return formatYmdLongChicago(ymd);
	}

	function money(n: number): string {
		return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(n);
	}

	function fmtTs(iso: string | null): string {
		if (!iso) return '';
		return formatInstantInChicago(iso);
	}
</script>

<svelte:head>
	<title>{inv.invoice_number} — ppp</title>
</svelte:head>

<div class="relative mx-auto max-w-3xl px-4 pt-6 pb-16 md:px-6 md:pt-8 md:pb-10">
	<PageHeader
		back={{ href: '/invoicing/invoices', label: 'All invoices' }}
		title={inv.invoice_number}
		class="mb-8 border-b border-border pb-6"
		meta={headerMeta}
		actions={headerStatus}
	/>

	{#snippet headerMeta()}
		<p class="text-lg text-foreground">{inv.client_name}</p>
		<p class="mt-2 text-sm text-muted-foreground">
			Billing period: {formatPeriod(inv.period_start, inv.period_end)}
		</p>
	{/snippet}

	{#snippet headerStatus()}
		<div class="flex flex-col items-start gap-2 md:items-end">
			<Badge variant={statusVariant(inv.status)} class="capitalize">{inv.status}</Badge>
			<p class="text-xs text-muted-foreground">
				Created {new Date(inv.created_at).toLocaleString()}
			</p>
			{#if inv.sent_at}
				<p class="text-xs text-muted-foreground">Sent {fmtTs(inv.sent_at)}</p>
			{/if}
			{#if inv.paid_at}
				<p class="text-xs text-muted-foreground">Paid {fmtTs(inv.paid_at)}</p>
			{/if}
			{#if markPaidError}
				<p
					class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
					role="alert"
				>
					{markPaidError}
				</p>
			{/if}
		</div>
	{/snippet}

	<section class="mb-8">
		<h2 class="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
			Line items
		</h2>
		<div class="overflow-hidden rounded-xl border border-border">
			<table class="w-full text-sm">
				<thead>
					<tr class="border-b border-border bg-muted/40 text-left text-muted-foreground">
						<th class="px-4 py-3 font-medium">Description</th>
						<th class="hidden w-28 px-2 py-3 text-right font-medium sm:table-cell">Start</th>
						<th class="hidden w-28 px-2 py-3 text-right font-medium sm:table-cell">End</th>
						<th class="hidden w-20 px-2 py-3 text-right font-medium md:table-cell">Qty</th>
						<th class="hidden w-28 px-2 py-3 text-right font-medium lg:table-cell">Rate</th>
						<th class="w-28 px-4 py-3 text-right font-medium">Amount</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-border">
					{#each inv.line_items as line (line.id)}
						<tr>
							<td class="px-4 py-3">
								<span class="text-foreground">{line.description}</span>
								{#if line.is_one_off}
									<Badge variant="outline" class="ml-2 align-middle text-[0.65rem]">One-off</Badge>
								{/if}
							</td>
							<td class="hidden px-2 py-3 text-right text-muted-foreground tabular-nums sm:table-cell">
								{line.start_date ?? '—'}
							</td>
							<td class="hidden px-2 py-3 text-right text-muted-foreground tabular-nums sm:table-cell">
								{line.end_date ?? '—'}
							</td>
							<td
								class="hidden px-2 py-3 text-right text-muted-foreground tabular-nums md:table-cell"
							>
								{line.quantity != null ? line.quantity : '—'}
							</td>
							<td
								class="hidden px-2 py-3 text-right text-muted-foreground tabular-nums lg:table-cell"
							>
								{line.unit_price != null ? money(line.unit_price) : '—'}
							</td>
							<td class="px-4 py-3 text-right font-medium text-foreground tabular-nums">
								{money(line.total)}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<div class="space-y-2 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm">
		<div class="flex justify-between text-sm">
			<span class="text-muted-foreground">Subtotal</span>
			<span class="font-medium tabular-nums">{money(inv.subtotal)}</span>
		</div>
		<Separator />
		<div class="flex justify-between text-base">
			<span class="font-semibold text-foreground">Total</span>
			<span class="font-semibold text-foreground tabular-nums">{money(inv.total)}</span>
		</div>
	</div>

	{#if inv.status !== 'discarded'}
		<form method="POST" action="?/downloadPdf" use:enhance={downloadEnhance} class="mt-6">
			<Button type="submit" variant="outline" class="w-full sm:w-auto" disabled={downloadPending}>
				{downloadPending ? 'Preparing…' : 'Download PDF'}
			</Button>
			{#if downloadError}
				<p class="mt-2 text-sm text-destructive" role="alert">{downloadError}</p>
			{/if}
		</form>
	{/if}

	{#if inv.status === 'draft'}
		<div class="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
			<Button type="button" class="w-full sm:w-auto" onclick={openSendDialog}>Send invoice</Button>

			<Dialog.Root bind:open={sendOpen}>
				<Dialog.Content
					class="sm:max-w-lg max-h-[min(90dvh,calc(100dvh-2rem))] overflow-y-auto overscroll-contain"
				>
					<Dialog.Header>
						<Dialog.Title>Send invoice</Dialog.Title>
						<Dialog.Description>
							Review the summary and edit the email message. Use &quot;Send test to myself&quot; to
							verify the PDF and delivery before sending to the client.
						</Dialog.Description>
					</Dialog.Header>
					<div class="space-y-3 py-2">
						<div class="rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm">
							<p class="font-medium text-foreground">{inv.invoice_number}</p>
							<p class="text-muted-foreground">{inv.client_name}</p>
							<p class="mt-1 font-medium text-foreground">{money(inv.total)}</p>
						</div>
						{#if sendError}
							<p
								class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
								role="alert"
							>
								{sendError}
							</p>
						{/if}
						{#if sendTestError}
							<p
								class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
								role="alert"
							>
								{sendTestError}
							</p>
						{/if}
						{#if testSentNotice}
							<p
								class="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-800 dark:text-emerald-200"
								role="status"
							>
								Test invoice sent to {testSentNotice}
							</p>
						{/if}
						<form method="POST" use:enhance={sendDialogEnhance} class="space-y-3">
							<div class="space-y-2">
								<Label for="invoice_email_to">To</Label>
								<Input
									id="invoice_email_to"
									name="to"
									type="text"
									autocomplete="email"
									required
									bind:value={toEmail}
									placeholder="client@example.com, other@example.com"
									aria-describedby="invoice_email_to_hint"
								/>
								<p id="invoice_email_to_hint" class="text-xs text-muted-foreground">
									Separate multiple addresses with commas. All recipients will appear on the To line.
								</p>
							</div>
							<div class="space-y-2">
								<Label for="invoice_email_cc">CC</Label>
								<Input
									id="invoice_email_cc"
									name="cc"
									type="text"
									bind:value={ccEmails}
									placeholder="name@example.com, other@example.com"
									aria-describedby="invoice_email_cc_hint"
								/>
								<p id="invoice_email_cc_hint" class="text-xs text-muted-foreground">
									Default CC comes from your profile setting. Separate multiple addresses with commas.
								</p>
							</div>
							<div class="space-y-2">
								<Label for="invoice_email_bcc">BCC</Label>
								<Input
									id="invoice_email_bcc"
									name="bcc"
									type="text"
									bind:value={bccEmails}
									placeholder="Optional"
								/>
							</div>
							<div class="space-y-2">
								<Label for="custom_message">Email message</Label>
								<textarea
									id="custom_message"
									name="custom_message"
									bind:value={emailBody}
									rows={5}
									aria-describedby="custom_message_hint"
									class="flex min-h-[120px] w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
								></textarea>
								<p id="custom_message_hint" class="text-xs text-muted-foreground">
									This note fills {'{{invoice.message}}'} in the
									<a href="/settings/email-templates" class="underline underline-offset-2">invoice email template</a>.
									The PDF is still attached.
								</p>
							</div>
							<Dialog.Footer class="flex-col gap-2 sm:flex-row sm:justify-end">
								<Button
									type="button"
									variant="outline"
									onclick={() => (sendOpen = false)}
									hotkey="Escape"
									label="Cancel"
								/>
								<Button
									type="submit"
									formaction="?/sendTest"
									variant="secondary"
									disabled={dialogPending}
								>
									{dialogPending ? 'Sending…' : 'Send test to myself'}
								</Button>
								<Button
									type="submit"
									formaction="?/send"
									disabled={dialogPending}
									hotkey="s"
									label={dialogPending ? 'Sending…' : 'Send to client'}
								/>
							</Dialog.Footer>
						</form>
					</div>
				</Dialog.Content>
			</Dialog.Root>

			{#if discardMessage}
				<p
					class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive sm:order-last sm:w-full"
					role="alert"
				>
					{discardMessage}
				</p>
			{/if}
			<Button
				type="button"
				variant="outline"
				class="w-full text-destructive sm:ml-auto sm:w-auto"
				disabled={discardPending}
				onclick={() => askDiscard('draft')}
				label={discardPending ? 'Discarding…' : 'Discard draft'}
			/>
		</div>
	{/if}

	{#if inv.status === 'sent'}
		<div class="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
			<form method="POST" action="?/markPaid" use:enhance={markPaidEnhance}>
				<Button
					type="submit"
					variant="secondary"
					class="w-full sm:w-auto"
					disabled={markPaidPending}
				>
					{markPaidPending ? 'Updating…' : 'Mark as paid'}
				</Button>
			</form>

			{#if discardMessage}
				<p
					class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive sm:order-last sm:w-full"
					role="alert"
				>
					{discardMessage}
				</p>
			{/if}
			<Button
				type="button"
				variant="outline"
				class="w-full text-destructive sm:ml-auto sm:w-auto"
				disabled={discardPending}
				onclick={() => askDiscard('sent')}
				label={discardPending ? 'Discarding…' : 'Discard sent invoice'}
			/>
		</div>
	{/if}

	{#if inv.status === 'paid'}
		<form method="POST" action="?/unmarkPaid" use:enhance={unmarkPaidEnhance} class="mt-6">
			<Button type="submit" variant="outline" disabled={unmarkPaidPending}>
				{unmarkPaidPending ? 'Updating…' : 'Mark unpaid'}
			</Button>
		</form>
	{/if}

	{#if inv.notes}
		<section class="mt-8">
			<h2 class="mb-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
				Notes
			</h2>
			<p class="text-sm whitespace-pre-wrap text-foreground">{inv.notes}</p>
		</section>
	{/if}
</div>

<!-- Hidden forms driven by the shared confirm dialog. -->
{#if inv.status === 'draft' || inv.status === 'sent'}
	<form
		id="discard-invoice-form"
		method="POST"
		action="?/discard"
		use:enhance={discardEnhance}
		class="hidden"
	></form>
{/if}

<ConfirmDialog
	bind:open={confirmOpen}
	title={confirmTitle}
	description={confirmDescription}
	confirmLabel={confirmLabel}
	destructive={confirmDestructive}
	pending={confirmPending}
	onConfirm={submitConfirm}
/>

{#if undoToast}
	<InvoicePaidUndoToast
		invoiceId={undoToast.invoiceId}
		invoiceNumber={undoToast.invoiceNumber}
		pending={unmarkPaidPending}
		onDismiss={clearUndoToast}
		enhanceUndo={unmarkPaidEnhance}
	/>
{/if}
