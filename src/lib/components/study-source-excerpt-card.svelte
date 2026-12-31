<script lang="ts">
	import ExpandableText from '#lib/components/expandable-text.svelte';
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

<li class="min-w-0 rounded-md border border-border bg-background px-3 py-2">
	<div class="flex min-w-0 items-start gap-2">
		<div class="min-w-0 flex-1 space-y-1.5">
			{#if excerpt.page}
				<p class="text-xs font-medium text-muted-foreground tabular-nums">p. {excerpt.page}</p>
			{/if}
			<!-- Clamped to three lines; tap to read the rest ([411]). -->
			{#if excerpt.quote}
				<ExpandableText
					as="blockquote"
					text={excerpt.quote}
					lines={3}
					class="border-l-2 border-border pl-2.5 text-sm text-foreground"
				/>
			{/if}
			{#if excerpt.comment}
				<ExpandableText text={excerpt.comment} lines={3} class="text-sm text-foreground">
					{#snippet prefix()}<span class="text-xs font-medium text-muted-foreground">My comment:</span>{/snippet}
				</ExpandableText>
			{/if}
		</div>
		{#if isOwner}
			<OverflowMenu label={`More actions for excerpt${excerpt.page ? ` on p. ${excerpt.page}` : ''}`} items={menuItems} />
		{/if}
	</div>

	<p class="mt-2 text-xs wrap-anywhere text-muted-foreground">{footnote.plain}</p>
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
