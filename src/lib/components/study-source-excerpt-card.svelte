<script lang="ts">
	import OverflowMenu, { type OverflowItem } from '#lib/components/overflow-menu.svelte';
	import type { CitationFormatted } from '#lib/library/turabian/index.ts';
	import type { PaperSourceView } from '#lib/studies/paper-sources.ts';
	import {
		excerptFootnote,
		excerptShortForm,
		type StudySourceExcerptView
	} from '#lib/studies/source-excerpt.ts';

	/**
	 * One excerpt: page, quote, comment, and the copy-ready Turabian note built
	 * from the source's catalog data (decision 410). Footnote / Short copy; owner
	 * edit, move, and delete live in ⋯.
	 */
	let {
		source,
		excerpt,
		isOwner = false,
		first = false,
		last = false,
		pending = false,
		onCopy,
		onEdit,
		onMove,
		onDelete
	}: {
		source: PaperSourceView;
		excerpt: StudySourceExcerptView;
		isOwner?: boolean;
		first?: boolean;
		last?: boolean;
		pending?: boolean;
		onCopy: (formatted: CitationFormatted, label: string) => void;
		onEdit?: () => void;
		onMove?: (direction: 'up' | 'down') => void;
		onDelete?: () => void;
	} = $props();

	const footnote = $derived(excerptFootnote(source, excerpt));
	const shortForm = $derived(excerptShortForm(source, excerpt));

	const menuItems = $derived<OverflowItem[]>([
		{ label: 'Edit excerpt', onSelect: () => onEdit?.() },
		{ label: 'Move up', onSelect: () => onMove?.('up'), disabled: first || pending },
		{ label: 'Move down', onSelect: () => onMove?.('down'), disabled: last || pending },
		{ kind: 'separator' },
		{ label: 'Delete excerpt', onSelect: () => onDelete?.(), destructive: true }
	]);
</script>

<li class="rounded-md border border-border bg-background px-3 py-2">
	<div class="flex items-start gap-2">
		<div class="min-w-0 flex-1 space-y-1.5">
			{#if excerpt.page}
				<p class="text-xs font-medium text-muted-foreground tabular-nums">p. {excerpt.page}</p>
			{/if}
			{#if excerpt.quote}
				<blockquote class="border-l-2 border-border pl-2.5 text-sm whitespace-pre-wrap text-foreground">
					{excerpt.quote}
				</blockquote>
			{/if}
			{#if excerpt.comment}
				<p class="text-sm whitespace-pre-wrap text-foreground">
					<span class="text-xs font-medium text-muted-foreground">My comment:</span>
					{excerpt.comment}
				</p>
			{/if}
		</div>
		{#if isOwner}
			<OverflowMenu label={`More actions for excerpt${excerpt.page ? ` on p. ${excerpt.page}` : ''}`} items={menuItems} />
		{/if}
	</div>

	<p class="mt-2 text-xs break-words text-muted-foreground">{footnote.plain}</p>
	<div class="mt-1.5 inline-flex overflow-hidden rounded-md border border-border">
		<button
			type="button"
			class="min-h-11 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground motion-reduce:transition-none md:min-h-8"
			aria-label={`Copy footnote${excerpt.page ? ` for p. ${excerpt.page}` : ''}`}
			onclick={() => onCopy(footnote, 'Footnote')}
		>
			Footnote
		</button>
		<button
			type="button"
			class="min-h-11 border-l border-border px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/80 hover:text-foreground motion-reduce:transition-none md:min-h-8"
			aria-label={`Copy short form${excerpt.page ? ` for p. ${excerpt.page}` : ''}`}
			onclick={() => onCopy(shortForm, 'Short form')}
		>
			Short
		</button>
	</div>
</li>
