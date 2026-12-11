<script lang="ts">
	import CircleUser from '@lucide/svelte/icons/circle-user';
	import Receipt from '@lucide/svelte/icons/receipt';
	import ScrollText from '@lucide/svelte/icons/scroll-text';
	import Shield from '@lucide/svelte/icons/shield';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import FolderKanban from '@lucide/svelte/icons/folder-kanban';
	import Mic from '@lucide/svelte/icons/mic';
	import Mail from '@lucide/svelte/icons/mail';
	import Users from '@lucide/svelte/icons/users';
	import { cn } from '#lib/utils.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type Card = {
		href: string;
		title: string;
		description: string;
		icon: typeof CircleUser;
		summary: string;
	};

	const cards = $derived.by((): Card[] => {
		const list: Card[] = [
			{
				href: '/settings/profile',
				title: 'Profile',
				description: 'Name and password',
				icon: CircleUser,
				summary: data.userEmail || 'Signed in'
			},
			{
				href: '/settings/invoicing',
				title: 'Invoicing',
				description: 'Clients, rates, and defaults',
				icon: Receipt,
				summary:
					data.clientCount != null
						? `${data.clientCount} client${data.clientCount === 1 ? '' : 's'}`
						: '—'
			},
			{
				href: '/settings/projects',
				title: 'Projects & tasks',
				description: 'Default New Task project and saved task views',
				icon: FolderKanban,
				summary:
					data.savedViewCount != null
						? `${data.savedViewCount} saved view${data.savedViewCount === 1 ? '' : 's'}`
						: 'Defaults · views'
			},
			{
				href: '/settings/library',
				title: 'Library',
				description: 'People, genres, shelving categories, and Bible book canon',
				icon: BookOpen,
				summary:
					data.bookCount != null ? `${data.bookCount} books in library` : 'People · genres · canon'
			},
			{
				href: '/settings/sermons/venues',
				title: 'Sermons',
				description: 'Venues and churches where you have preached',
				icon: Mic,
				summary:
					data.sermonVenueCount != null
						? `${data.sermonVenueCount} venue${data.sermonVenueCount === 1 ? '' : 's'}`
						: 'Venues'
			},
			{
				href: '/contacts?tab=lists',
				title: 'Contacts',
				description: 'Christmas cards, lists, and default meet cadence',
				icon: Users,
				summary:
					data.contactListCount != null
						? `${data.contactListCount} list${data.contactListCount === 1 ? '' : 's'}`
						: 'Lists'
			}
		];
		if (data.isOwner) {
			list.push({
				href: '/settings/email-templates',
				title: 'Email templates',
				description: 'Checkout, reminders, invoices, and other messages you can edit',
				icon: Mail,
				summary:
					data.emailTemplateCount != null
						? `${data.emailTemplateCount} template${data.emailTemplateCount === 1 ? '' : 's'}`
						: 'Owner-only'
			});
		}
		if (data.isOwner) {
			list.push({
				href: '/settings/permissions',
				title: 'Permissions',
				description: 'Viewer access to library and other modules',
				icon: Shield,
				summary: 'Owner-only'
			});
		}
		if (data.isOwner) {
			list.push({
				href: '/settings/audit-log',
				title: 'Audit log',
				description: 'Every change across the app',
				icon: ScrollText,
				summary: 'Owner-only'
			});
		}
		return list;
	});
</script>

<svelte:head>
	<title>Settings — ppp</title>
</svelte:head>

<div class="mx-auto max-w-5xl px-4 py-6 md:px-6 md:py-8">
	<h1 class="text-2xl font-semibold tracking-tight text-foreground">Settings</h1>
	<p class="mt-1 text-sm text-muted-foreground">Manage your account and module preferences.</p>

	{#if data.settingsHubError}
		<p
			class="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
			role="alert"
		>
			{data.settingsHubError}
		</p>
	{/if}

	<ul class="mt-8 grid gap-4 sm:grid-cols-2">
		{#each cards as { href, title, description, icon: Icon, summary } (href)}
			<li>
				<a
					{href}
					class={cn(
						'flex h-full flex-col rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm transition-colors hover:border-ring/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
					)}
				>
					<div class="mb-4 flex items-center gap-2 text-muted-foreground">
						<Icon class="size-5 shrink-0" />
						<span class="text-base font-semibold tracking-tight text-foreground">{title}</span>
					</div>
					<p class="text-sm text-muted-foreground">{description}</p>
					<p class="mt-3 text-sm font-medium text-foreground">{summary}</p>
				</a>
			</li>
		{/each}
	</ul>

	<p class="mt-10 text-center text-xs text-muted-foreground">Build {__APP_BUILD__}</p>
</div>
