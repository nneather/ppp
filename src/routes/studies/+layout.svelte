<script lang="ts">
	import { page } from '$app/state';
	import StudiesNav from '#lib/components/studies-nav.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Detail pages have a Back link, so the module tabs would repeat it (373/374).
	const isDetail = $derived(/^\/studies\/(papers|sermons|sets)\/[^/]+/.test(page.url.pathname));
</script>

{#if !isDetail}
	<div class="mx-auto max-w-3xl px-4 pt-4 md:px-6">
		<StudiesNav />
	</div>
{/if}
{@render children()}
