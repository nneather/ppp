<script lang="ts">
	import { browser } from '$app/env';
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '$app/forms';
	import { tick, untrack } from 'svelte';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import PencilIcon from '@lucide/svelte/icons/pencil';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import XIcon from '@lucide/svelte/icons/x';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import ConfirmDialog from '#lib/components/confirm-dialog.svelte';
	import ContactListToggles from '#lib/components/contact-list-toggles.svelte';
	import OverflowMenu from '#lib/components/overflow-menu.svelte';
	import SectionHeader from '#lib/components/section-header.svelte';
	import { Input } from '#lib/components/ui/input/index.ts';
	import { Label } from '#lib/components/ui/label/index.ts';
	import * as Select from '#lib/components/ui/select/index.ts';
	import * as Sheet from '#lib/components/ui/sheet/index.ts';
	import { formatYmdMediumChicago } from '#lib/invoicing/chicago-date.ts';
	import { formatAddressLines } from '#lib/contacts/address-status.ts';
	import { contactDisplayName, suggestHouseholdName } from '#lib/contacts/names.ts';
	import {
		GIVING_GRADES,
		RELATIONSHIP_GRADES,
		type ContactLite,
		type ContactListDef,
		type GivingGrade,
		type HouseholdChildRow,
		type HouseholdGradeChangeRow,
		type HouseholdRow,
		type RelationshipGrade
	} from '#lib/types/contacts.ts';

	const NONE = '__none__';

	let {
		open = $bindable(false),
		mode,
		household = null,
		lists = [],
		memberListIds = [],
		gradeChanges = [],
		children = [],
		people = [],
		householdNameById = {},
		errorMessage = null,
		onSaved
	}: {
		/** Every live contact (household People section + "existing contact" search). */
		people?: ContactLite[];
		householdNameById?: Record<string, string>;
		open?: boolean;
		mode: 'create' | 'edit';
		household?: HouseholdRow | null;
		lists?: ContactListDef[];
		memberListIds?: string[];
		gradeChanges?: HouseholdGradeChangeRow[];
		children?: HouseholdChildRow[];
		errorMessage?: string | null;
		onSaved?: () => void | Promise<void>;
	} = $props();

	/**
	 * Last-known saved household state. The read view renders from this (not the
	 * `household` prop, which the parent page does not refresh after a people
	 * merge), and Cancel restores the edit fields from it.
	 */
	type SavedHousehold = {
		name: string;
		address_line_1: string;
		address_line_2: string;
		city: string;
		state: string;
		postal_code: string;
		country: string;
		notes: string;
		needs_to_add: string;
		giving_grade: GivingGrade | '';
		relationship_grade: RelationshipGrade | '';
		address_updated_on: string | null;
		listIds: string[];
	};

	const EMPTY_SAVED: SavedHousehold = {
		name: '',
		address_line_1: '',
		address_line_2: '',
		city: '',
		state: '',
		postal_code: '',
		country: '',
		notes: '',
		needs_to_add: '',
		giving_grade: '',
		relationship_grade: '',
		address_updated_on: null,
		listIds: []
	};

	let sheetSide: 'right' | 'bottom' = $state('bottom');
	let pending = $state(false);
	let saved = $state<SavedHousehold>({ ...EMPTY_SAVED });
	/** Edit mode only: false = read view, true = household details form. */
	let editing = $state(false);
	let scrollEl = $state<HTMLDivElement | null>(null);

	let name = $state('');
	let addressLine1 = $state('');
	let addressLine2 = $state('');
	let city = $state('');
	let stateAbbr = $state('');
	let postalCode = $state('');
	let country = $state('');
	let notes = $state('');
	let needsToAdd = $state('');
	let givingGrade = $state<GivingGrade | ''>('');
	let relationshipGrade = $state<RelationshipGrade | ''>('');
	let selectedListIds = $state<string[]>([]);

	let childFirst = $state('');
	let childLast = $state('');
	let childBirthday = $state('');

	const isCreate = $derived(mode === 'create' || !household);
	const showForm = $derived(isCreate || editing);
	const formAction = $derived(isCreate ? '?/createHousehold' : '?/updateHousehold');
	const sheetTitle = $derived(isCreate ? 'New household' : saved.name || 'Household');

	const givingSelectValue = $derived(givingGrade || NONE);
	const givingLabel = $derived(givingGrade ? givingGrade : '—');
	const relSelectValue = $derived(relationshipGrade || NONE);
	const relLabel = $derived(relationshipGrade ? relationshipGrade : '—');

	const addressLines = $derived(formatAddressLines(saved));
	const memberLists = $derived.by(() => {
		const ids = new Set(saved.listIds);
		return lists.filter((l) => ids.has(l.id));
	});

	function savedFromHousehold(h: HouseholdRow, listIds: string[]): SavedHousehold {
		return {
			name: h.name,
			address_line_1: h.address_line_1 ?? '',
			address_line_2: h.address_line_2 ?? '',
			city: h.city ?? '',
			state: h.state ?? '',
			postal_code: h.postal_code ?? '',
			country: h.country ?? '',
			notes: h.notes ?? '',
			needs_to_add: h.needs_to_add ?? '',
			giving_grade: h.giving_grade ?? '',
			relationship_grade: h.relationship_grade ?? '',
			address_updated_on: h.address_updated_on,
			listIds: [...listIds]
		};
	}

	/** Copy the saved snapshot into the editable fields (open, Cancel, after a merge). */
	function fieldsFromSaved() {
		name = saved.name;
		addressLine1 = saved.address_line_1;
		addressLine2 = saved.address_line_2;
		city = saved.city;
		stateAbbr = saved.state;
		postalCode = saved.postal_code;
		country = saved.country;
		notes = saved.notes;
		needsToAdd = saved.needs_to_add;
		givingGrade = saved.giving_grade;
		relationshipGrade = saved.relationship_grade;
		selectedListIds = [...saved.listIds];
	}

	function seedFromHousehold() {
		saved =
			mode === 'edit' && household
				? savedFromHousehold(household, memberListIds)
				: { ...EMPTY_SAVED, listIds: [] };
		fieldsFromSaved();
		editing = false;
		showAddPerson = false;
		showAddChild = false;
		childFirst = '';
		childLast = householdLastName();
		childBirthday = '';
		addMode = 'new';
		peopleMsg = null;
		peopleErr = null;
		childMsg = null;
		copyStatus = '';
		resetPeopleInputs();
	}

	$effect(() => {
		if (!browser) return;
		const mq = window.matchMedia('(min-width: 768px)');
		const sync = () => {
			sheetSide = mq.matches ? 'right' : 'bottom';
		};
		sync();
		mq.addEventListener('change', sync);
		return () => mq.removeEventListener('change', sync);
	});

	$effect(() => {
		if (!open) return;
		untrack(() => seedFromHousehold());
	});

	function scrollToTop() {
		if (scrollEl) scrollEl.scrollTop = 0;
	}

	async function startEdit() {
		fieldsFromSaved();
		editing = true;
		await tick();
		scrollToTop();
	}

	async function cancelForm() {
		if (isCreate) {
			open = false;
			return;
		}
		// Back to the read view without saving; the sheet stays open.
		fieldsFromSaved();
		editing = false;
		await tick();
		scrollToTop();
	}

	const onSubmit: SubmitFunction = () => {
		pending = true;
		return async ({ result, update }) => {
			pending = false;
			await update({ navigate: false, reset: false });
			if (result.type === 'success') {
				open = false;
				await onSaved?.();
			}
		};
	};

	/* ── Copy address ──────────────────────────────────────────────────── */
	let canCopy = $state(false);
	let copyStatus = $state('');
	let copyTimer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		if (!browser) return;
		canCopy =
			typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function';
		return () => clearTimeout(copyTimer);
	});

	async function copyAddress() {
		try {
			await navigator.clipboard.writeText(addressLines.join('\n'));
			copyStatus = 'Address copied';
		} catch {
			copyStatus = 'Could not copy';
		}
		clearTimeout(copyTimer);
		copyTimer = setTimeout(() => (copyStatus = ''), 2000);
	}

	/* ── People (adults) ───────────────────────────────────────────────── */
	const members = $derived(household ? people.filter((p) => p.household_id === household.id) : []);

	/** Same default the "Someone new" last name uses: the first person already in the household. */
	function householdLastName(): string {
		return members[0]?.last_name ?? '';
	}
	let showAddPerson = $state(false);
	let addMode = $state<'new' | 'existing'>('new');
	let newFirst = $state('');
	let newLast = $state('');
	let pickQuery = $state('');
	let pickId = $state('');
	let renameOn = $state(true);
	let peopleMsg = $state<string | null>(null);
	let peopleErr = $state<string | null>(null);

	/** Target of the hidden Move out / Delete / Remove child forms. */
	let actionPersonId = $state('');
	let actionChildId = $state('');
	let moveOutForm = $state<HTMLFormElement | null>(null);
	let deletePersonForm = $state<HTMLFormElement | null>(null);
	let removeChildForm = $state<HTMLFormElement | null>(null);

	type PendingConfirm =
		{ kind: 'person'; id: string; label: string } | { kind: 'child'; id: string; label: string };
	let confirmOpen = $state(false);
	let confirmTarget = $state<PendingConfirm | null>(null);

	const pickMatches = $derived.by(() => {
		const q = pickQuery.trim().toLowerCase();
		if (!q || !household) return [];
		return people
			.filter(
				(p) => p.household_id !== household.id && contactDisplayName(p).toLowerCase().includes(q)
			)
			.slice(0, 6);
	});
	const picked = $derived(people.find((p) => p.id === pickId) ?? null);
	const incoming = $derived(
		addMode === 'new'
			? newFirst.trim()
				? { first_name: newFirst.trim(), last_name: newLast.trim() || null }
				: null
			: picked
	);
	const suggestedName = $derived(
		incoming
			? suggestHouseholdName([...members.filter((m) => m.status === 'active'), incoming])
			: ''
	);
	const offerRename = $derived(!!suggestedName && suggestedName !== name.trim());

	function resetPeopleInputs() {
		newFirst = '';
		newLast = householdLastName();
		pickQuery = '';
		pickId = '';
		renameOn = true;
	}

	async function submitHidden(form: HTMLFormElement | null) {
		await tick();
		form?.requestSubmit();
	}

	function moveOut(m: ContactLite) {
		actionPersonId = m.id;
		void submitHidden(moveOutForm);
	}

	function askDeletePerson(m: ContactLite) {
		confirmTarget = { kind: 'person', id: m.id, label: contactDisplayName(m) };
		confirmOpen = true;
	}

	function askRemoveChild(child: HouseholdChildRow) {
		confirmTarget = { kind: 'child', id: child.id, label: childName(child) };
		confirmOpen = true;
	}

	function confirmRemoval() {
		const t = confirmTarget;
		confirmOpen = false;
		confirmTarget = null;
		if (!t) return;
		if (t.kind === 'person') {
			actionPersonId = t.id;
			void submitHidden(deletePersonForm);
		} else {
			actionChildId = t.id;
			void submitHidden(removeChildForm);
		}
	}

	function childName(child: HouseholdChildRow): string {
		return `${child.first_name}${child.last_name ? ` ${child.last_name}` : ''}`;
	}

	const onPeopleMutation: SubmitFunction = () => {
		peopleErr = null;
		peopleMsg = null;
		return async ({ result, update }) => {
			await update({ navigate: false, reset: false, refreshAll: false });
			if (result.type === 'failure') {
				peopleErr = (result.data?.message as string | undefined) ?? 'Could not save.';
				return;
			}
			if (result.type === 'success') {
				const d = (result.data ?? {}) as {
					message?: string | null;
					household?: Record<string, string | null> | null;
					listIds?: string[];
				};
				// Re-seed from the household's real state. A merge can change the
				// name, address, grades, notes and lists; stale fields here would let
				// a later "Update household" quietly undo it.
				const h = d.household;
				if (h) {
					saved = {
						...saved,
						name: h.name ?? saved.name,
						address_line_1: h.address_line_1 ?? '',
						address_line_2: h.address_line_2 ?? '',
						city: h.city ?? '',
						state: h.state ?? '',
						postal_code: h.postal_code ?? '',
						country: h.country ?? '',
						notes: h.notes ?? '',
						needs_to_add:
							h.needs_to_add !== undefined ? (h.needs_to_add ?? '') : saved.needs_to_add,
						giving_grade: (h.giving_grade as GivingGrade | null) ?? '',
						relationship_grade: (h.relationship_grade as RelationshipGrade | null) ?? '',
						address_updated_on:
							h.address_updated_on !== undefined ? h.address_updated_on : saved.address_updated_on
					};
				}
				if (d.listIds) saved = { ...saved, listIds: [...d.listIds] };
				fieldsFromSaved();
				peopleMsg = d.message ?? null;
				showAddPerson = false;
				resetPeopleInputs();
				await onSaved?.();
			}
		};
	};

	/* ── Children ──────────────────────────────────────────────────────── */
	let showAddChild = $state(false);
	let childMsg = $state<string | null>(null);

	const onChildMutation: SubmitFunction = ({ action }) => {
		const adding = action.search.includes('createHouseholdChild');
		const addedName = childFirst.trim();
		childMsg = null;
		return async ({ result, update }) => {
			await update({ navigate: false, reset: false });
			if (result.type === 'success') {
				if (adding) {
					childFirst = '';
					childLast = householdLastName();
					childBirthday = '';
					showAddChild = false;
					childMsg = addedName ? `Added ${addedName}.` : null;
				} else {
					childMsg = 'Child removed.';
				}
				await onSaved?.();
			}
		};
	};

	const tapTarget = 'min-h-11 md:min-h-9';
</script>

<Sheet.Root bind:open>
	<Sheet.Content
		side={sheetSide}
		showCloseButton={false}
		class="household-sheet flex w-full flex-col gap-0 overflow-hidden p-0 data-[side=bottom]:max-h-[calc(100dvh_-_env(safe-area-inset-top,0px)_-_0.75rem)] data-[side=bottom]:rounded-t-xl data-[side=right]:pt-[env(safe-area-inset-top,0px)] sm:max-w-lg"
	>
		<!-- Header stays put; only the region below scrolls. -->
		<div class="flex shrink-0 items-center gap-2 border-b border-border py-2 pr-2 pl-4">
			<div class="min-w-0 flex-1">
				<Sheet.Title class="truncate text-base font-semibold">{sheetTitle}</Sheet.Title>
				{#if isCreate}
					<Sheet.Description class="text-xs text-muted-foreground">
						Envelope name + mailing address.
					</Sheet.Description>
				{:else}
					<Sheet.Description class="text-xs text-muted-foreground">
						{editing ? 'Editing household' : 'Household'}
					</Sheet.Description>
				{/if}
			</div>
			{#if !isCreate && !editing}
				<Button
					type="button"
					variant="outline"
					class={tapTarget}
					hotkey="e"
					aria-label="Edit household"
					onclick={startEdit}
				>
					<PencilIcon aria-hidden="true" />
					Edit
				</Button>
			{/if}
			<Sheet.Close>
				{#snippet child({ props })}
					<Button
						variant="ghost"
						class="size-11 md:size-9"
						size="icon"
						aria-label="Close household"
						{...props}
					>
						<XIcon aria-hidden="true" />
					</Button>
				{/snippet}
			</Sheet.Close>
		</div>

		<div
			bind:this={scrollEl}
			class="min-h-0 flex-1 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch]"
		>
			{#if errorMessage}
				<p
					class="mx-4 mt-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
					role="alert"
				>
					{errorMessage}
				</p>
			{/if}

			{#if showForm}
				<form
					method="POST"
					action={formAction}
					use:enhance={onSubmit}
					class="flex flex-col gap-4 px-4 pt-4"
				>
					{#if !isCreate && household}
						<input type="hidden" name="household_id" value={household.id} />
					{/if}

					<div class="space-y-2">
						<Label for="hh_name">Name</Label>
						<Input
							id="hh_name"
							name="name"
							bind:value={name}
							required
							placeholder="The Jones Family"
						/>
					</div>

					<div class="space-y-2">
						<Label for="hh_line1">Address line 1</Label>
						<Input
							id="hh_line1"
							name="address_line_1"
							bind:value={addressLine1}
							autocomplete="address-line1"
						/>
					</div>
					<div class="space-y-2">
						<Label for="hh_line2">Address line 2</Label>
						<Input
							id="hh_line2"
							name="address_line_2"
							bind:value={addressLine2}
							autocomplete="address-line2"
						/>
					</div>
					<div class="grid grid-cols-2 gap-3">
						<div class="space-y-2">
							<Label for="hh_city">City</Label>
							<Input id="hh_city" name="city" bind:value={city} autocomplete="address-level2" />
						</div>
						<div class="space-y-2">
							<Label for="hh_state">State</Label>
							<Input
								id="hh_state"
								name="state"
								bind:value={stateAbbr}
								placeholder="WI"
								autocomplete="address-level1"
							/>
						</div>
					</div>
					<div class="grid grid-cols-2 gap-3">
						<div class="space-y-2">
							<Label for="hh_postal">Postal code</Label>
							<Input
								id="hh_postal"
								name="postal_code"
								bind:value={postalCode}
								autocomplete="postal-code"
							/>
						</div>
						<div class="space-y-2">
							<Label for="hh_country">Country</Label>
							<Input id="hh_country" name="country" bind:value={country} placeholder="US" />
						</div>
					</div>

					{#if !isCreate && saved.address_updated_on}
						<p class="text-xs text-muted-foreground">
							Address as of {formatYmdMediumChicago(saved.address_updated_on)}
						</p>
					{/if}

					<div class="grid grid-cols-2 gap-3">
						<div class="space-y-2">
							<Label>Giving</Label>
							<input type="hidden" name="giving_grade" value={givingGrade} />
							<Select.Root
								type="single"
								value={givingSelectValue}
								onValueChange={(v) => {
									givingGrade =
										!v || v === NONE
											? ''
											: (GIVING_GRADES as readonly string[]).includes(v)
												? (v as GivingGrade)
												: '';
								}}
							>
								<Select.Trigger class="w-full" size="lg">{givingLabel}</Select.Trigger>
								<Select.Content>
									<Select.Item value={NONE}>—</Select.Item>
									{#each GIVING_GRADES as g (g)}
										<Select.Item value={g}>{g}</Select.Item>
									{/each}
								</Select.Content>
							</Select.Root>
						</div>
						<div class="space-y-2">
							<Label>Relationship</Label>
							<input type="hidden" name="relationship_grade" value={relationshipGrade} />
							<Select.Root
								type="single"
								value={relSelectValue}
								onValueChange={(v) => {
									relationshipGrade =
										!v || v === NONE
											? ''
											: (RELATIONSHIP_GRADES as readonly string[]).includes(v)
												? (v as RelationshipGrade)
												: '';
								}}
							>
								<Select.Trigger class="w-full" size="lg">{relLabel}</Select.Trigger>
								<Select.Content>
									<Select.Item value={NONE}>—</Select.Item>
									{#each RELATIONSHIP_GRADES as g (g)}
										<Select.Item value={g}>{g}</Select.Item>
									{/each}
								</Select.Content>
							</Select.Root>
						</div>
					</div>

					<div class="space-y-2">
						<Label for="hh_needs_to_add">Need to add</Label>
						<Input
							id="hh_needs_to_add"
							name="needs_to_add"
							bind:value={needsToAdd}
							placeholder="spouse, kid…"
							maxlength={80}
						/>
					</div>

					<div class="space-y-2">
						<Label for="hh_notes">Notes</Label>
						<textarea
							id="hh_notes"
							name="notes"
							bind:value={notes}
							rows={2}
							class="flex min-h-[56px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
						></textarea>
					</div>

					<!-- Mounted with the form, so every member_list_id checkbox submits with it. -->
					<ContactListToggles {lists} bind:selectedIds={selectedListIds} />

					<div
						class="sticky bottom-0 -mx-4 flex gap-2 border-t border-border bg-popover px-4 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]"
					>
						<Button
							type="button"
							variant="outline"
							class={tapTarget}
							hotkey="Escape"
							label="Cancel"
							onclick={cancelForm}
						/>
						<Button
							type="submit"
							class={tapTarget}
							hotkey={isCreate ? 's' : 'u'}
							label={pending ? 'Saving…' : isCreate ? 'Save household' : 'Update household'}
							disabled={pending || !name.trim()}
						/>
					</div>
				</form>
			{:else if household}
				<!-- Read view: what you look up on a phone, no open edit controls. -->
				<div class="space-y-5 px-4 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+1.5rem)]">
					<section aria-labelledby="hh-address-heading" class="space-y-1">
						<SectionHeader title="Mailing address" level={3} id="hh-address-heading">
							{#snippet actions()}
								{#if canCopy && addressLines.length > 0}
									<Button
										type="button"
										variant="outline"
										class={tapTarget}
										aria-label="Copy mailing address"
										onclick={copyAddress}
									>
										<CopyIcon aria-hidden="true" />
										Copy
									</Button>
								{/if}
							{/snippet}
						</SectionHeader>
						{#if addressLines.length > 0}
							<address class="text-base leading-snug text-foreground not-italic select-text">
								{#each addressLines as line, i (i)}
									<span class="block">{line}</span>
								{/each}
							</address>
						{:else}
							<p class="text-sm text-muted-foreground">No address on file.</p>
						{/if}
						{#if saved.address_updated_on}
							<p class="text-xs text-muted-foreground">
								Address as of {formatYmdMediumChicago(saved.address_updated_on)}
							</p>
						{/if}
						<p class="min-h-4 text-xs text-emerald-700 dark:text-emerald-400" role="status">
							{copyStatus}
						</p>
					</section>

					{#if saved.giving_grade || saved.relationship_grade || saved.needs_to_add || saved.notes}
						<section aria-labelledby="hh-details-heading" class="space-y-2">
							<SectionHeader title="Details" level={3} id="hh-details-heading" />
							{#if saved.giving_grade || saved.relationship_grade}
								<div class="flex flex-wrap gap-2">
									{#if saved.giving_grade}
										<Badge variant="outline">Giving {saved.giving_grade}</Badge>
									{/if}
									{#if saved.relationship_grade}
										<Badge variant="outline">Relationship {saved.relationship_grade}</Badge>
									{/if}
								</div>
							{/if}
							{#if saved.needs_to_add}
								<p class="text-sm text-foreground">
									<span class="font-medium">Need to add:</span>
									{saved.needs_to_add}
								</p>
							{/if}
							{#if saved.notes}
								<p class="text-sm whitespace-pre-line text-foreground">{saved.notes}</p>
							{/if}
						</section>
					{/if}

					<section aria-labelledby="hh-lists-heading" class="space-y-2">
						<SectionHeader
							title="Lists"
							level={3}
							id="hh-lists-heading"
							count={memberLists.length || null}
						/>
						{#if memberLists.length > 0}
							<ul class="flex flex-wrap gap-1.5">
								{#each memberLists as list (list.id)}
									<li><Badge variant="secondary">{list.name}</Badge></li>
								{/each}
							</ul>
						{:else}
							<p class="text-sm text-muted-foreground">Not on any list.</p>
						{/if}
					</section>

					<section aria-labelledby="hh-people-heading" class="space-y-2">
						<SectionHeader
							title="People"
							level={3}
							id="hh-people-heading"
							count={members.length || null}
							help={members.length > 1
								? {
										text: 'Move out gives someone their own household. Delete is for a mistaken add or a duplicate.'
									}
								: undefined}
						>
							{#snippet actions()}
								<Button
									type="button"
									variant="outline"
									class={tapTarget}
									aria-expanded={showAddPerson}
									aria-controls="hh-add-person"
									onclick={() => {
										showAddPerson = !showAddPerson;
										if (showAddPerson) resetPeopleInputs();
									}}
								>
									<PlusIcon aria-hidden="true" />
									Add person
								</Button>
							{/snippet}
						</SectionHeader>

						{#if members.length > 0}
							<ul class="divide-y divide-border rounded-md border border-border">
								{#each members as m (m.id)}
									<li class="flex min-h-11 items-center justify-between gap-2 px-3 py-1 text-sm">
										<span class="min-w-0 truncate text-foreground">
											{contactDisplayName(m)}
											{#if m.status !== 'active'}
												<span class="text-xs text-muted-foreground">· retired</span>
											{/if}
										</span>
										{#if members.length > 1}
											<OverflowMenu
												label="More actions for {contactDisplayName(m)}"
												items={[
													{
														label: 'Move out to own household',
														onSelect: () => moveOut(m)
													},
													{ kind: 'separator' },
													{
														label: 'Delete (mistake or duplicate)…',
														destructive: true,
														onSelect: () => askDeletePerson(m)
													}
												]}
											/>
										{/if}
									</li>
								{/each}
							</ul>
						{:else}
							<p class="text-sm text-muted-foreground">Nobody in this household yet.</p>
						{/if}
						{#if peopleErr}
							<p class="text-xs text-destructive" role="alert">{peopleErr}</p>
						{/if}
						<p class="text-xs text-emerald-700 empty:hidden dark:text-emerald-400" role="status">
							{peopleMsg ?? ''}
						</p>

						<!-- Hidden action forms driven by the ⋯ menus. -->
						<form
							bind:this={moveOutForm}
							method="POST"
							action="?/removeHouseholdPerson"
							use:enhance={onPeopleMutation}
							hidden
						>
							<input type="hidden" name="contact_id" value={actionPersonId} />
						</form>
						<form
							bind:this={deletePersonForm}
							method="POST"
							action="?/deleteHouseholdPerson"
							use:enhance={onPeopleMutation}
							hidden
						>
							<input type="hidden" name="contact_id" value={actionPersonId} />
						</form>

						{#if showAddPerson}
							<form
								id="hh-add-person"
								method="POST"
								action="?/addHouseholdPerson"
								use:enhance={onPeopleMutation}
								class="space-y-2 rounded-md border border-border p-3"
							>
								<input type="hidden" name="household_id" value={household.id} />
								<input type="hidden" name="mode" value={addMode} />
								<div class="flex gap-4 text-sm" role="radiogroup" aria-label="Add person">
									<label class="flex items-center gap-1.5 {tapTarget}">
										<input type="radio" bind:group={addMode} value="new" /> Someone new
									</label>
									<label class="flex items-center gap-1.5 {tapTarget}">
										<input type="radio" bind:group={addMode} value="existing" /> Existing contact
									</label>
								</div>

								{#if addMode === 'new'}
									<div class="grid grid-cols-2 gap-2">
										<div class="space-y-1">
											<Label for="person_first" class="text-xs">First</Label>
											<Input id="person_first" name="first_name" bind:value={newFirst} />
										</div>
										<div class="space-y-1">
											<Label for="person_last" class="text-xs">Last</Label>
											<Input id="person_last" name="last_name" bind:value={newLast} />
										</div>
									</div>
								{:else}
									<input type="hidden" name="contact_id" value={pickId} />
									{#if picked}
										<div
											class="flex items-center justify-between gap-2 rounded-md bg-muted px-2 py-1.5 text-sm"
										>
											<span class="min-w-0 truncate">
												{contactDisplayName(picked)}
												{#if picked.household_id && householdNameById[picked.household_id] && householdNameById[picked.household_id] !== contactDisplayName(picked)}
													<span class="text-xs text-muted-foreground">
														· from {householdNameById[picked.household_id]}
													</span>
												{/if}
											</span>
											<Button
												type="button"
												variant="ghost"
												class={tapTarget}
												label="Change"
												onclick={() => (pickId = '')}
											/>
										</div>
									{:else}
										<Input
											type="search"
											placeholder="Search contacts…"
											aria-label="Search contacts"
											bind:value={pickQuery}
										/>
										{#if pickMatches.length}
											<ul class="divide-y divide-border rounded-md border border-border">
												{#each pickMatches as p (p.id)}
													<li>
														<button
															type="button"
															class="min-h-11 w-full px-2 py-1.5 text-left text-sm hover:bg-muted md:min-h-9"
															onclick={() => (pickId = p.id)}
														>
															{contactDisplayName(p)}
															{#if p.household_id && householdNameById[p.household_id] && householdNameById[p.household_id] !== contactDisplayName(p)}
																<span class="text-xs text-muted-foreground">
																	· {householdNameById[p.household_id]}
																</span>
															{/if}
														</button>
													</li>
												{/each}
											</ul>
										{/if}
									{/if}
									<p class="text-xs text-muted-foreground">
										If their old household ends up empty, it's merged in: lists, children, and its
										address if this one has none.
									</p>
								{/if}

								{#if offerRename}
									<label class="flex items-center gap-2 text-xs {tapTarget}">
										<input type="checkbox" name="rename" bind:checked={renameOn} />
										Rename household to “{suggestedName}”
									</label>
									<input type="hidden" name="rename_to" value={suggestedName} />
								{/if}

								<div class="flex justify-end gap-2">
									<Button
										type="button"
										variant="ghost"
										class={tapTarget}
										label="Cancel"
										onclick={() => {
											showAddPerson = false;
											resetPeopleInputs();
										}}
									/>
									<Button
										type="submit"
										variant="outline"
										class={tapTarget}
										label="Add person"
										disabled={addMode === 'new' ? !newFirst.trim() : !pickId}
									/>
								</div>
							</form>
						{/if}
					</section>

					<section aria-labelledby="hh-children-heading" class="space-y-2">
						<SectionHeader
							title="Children"
							level={3}
							id="hh-children-heading"
							count={children.length || null}
						>
							{#snippet actions()}
								<Button
									type="button"
									variant="outline"
									class={tapTarget}
									aria-expanded={showAddChild}
									aria-controls="hh-add-child"
									onclick={() => {
										showAddChild = !showAddChild;
										if (showAddChild && !childFirst) childLast = householdLastName();
									}}
								>
									<PlusIcon aria-hidden="true" />
									Add child
								</Button>
							{/snippet}
						</SectionHeader>

						{#if children.length > 0}
							<ul class="divide-y divide-border rounded-md border border-border">
								{#each children as child (child.id)}
									<li class="flex min-h-11 items-center justify-between gap-2 px-3 py-1 text-sm">
										<span class="min-w-0 truncate text-foreground">
											{childName(child)}
											{#if child.birthday}
												<span class="text-xs text-muted-foreground">
													· {formatYmdMediumChicago(child.birthday)}
												</span>
											{/if}
										</span>
										<OverflowMenu
											label="More actions for {childName(child)}"
											items={[
												{
													label: 'Remove child…',
													destructive: true,
													onSelect: () => askRemoveChild(child)
												}
											]}
										/>
									</li>
								{/each}
							</ul>
						{:else}
							<p class="text-sm text-muted-foreground">No children recorded.</p>
						{/if}
						<p class="text-xs text-emerald-700 empty:hidden dark:text-emerald-400" role="status">
							{childMsg ?? ''}
						</p>

						<form
							bind:this={removeChildForm}
							method="POST"
							action="?/softDeleteHouseholdChild"
							use:enhance={onChildMutation}
							hidden
						>
							<input type="hidden" name="child_id" value={actionChildId} />
						</form>

						{#if showAddChild}
							<form
								id="hh-add-child"
								method="POST"
								action="?/createHouseholdChild"
								use:enhance={onChildMutation}
								class="grid grid-cols-2 gap-2 rounded-md border border-border p-3"
							>
								<input type="hidden" name="household_id" value={household.id} />
								<div class="space-y-1">
									<Label for="child_first" class="text-xs">First</Label>
									<Input id="child_first" name="first_name" bind:value={childFirst} required />
								</div>
								<div class="space-y-1">
									<Label for="child_last" class="text-xs">Last</Label>
									<Input id="child_last" name="last_name" bind:value={childLast} />
								</div>
								<div class="col-span-2 space-y-1">
									<Label for="child_bday" class="text-xs">Birthday</Label>
									<Input id="child_bday" name="birthday" type="date" bind:value={childBirthday} />
								</div>
								<div class="col-span-2 flex justify-end gap-2">
									<Button
										type="button"
										variant="ghost"
										class={tapTarget}
										label="Cancel"
										onclick={() => (showAddChild = false)}
									/>
									<Button
										type="submit"
										variant="outline"
										class={tapTarget}
										label="Add child"
										disabled={!childFirst.trim()}
									/>
								</div>
							</form>
						{/if}
					</section>

					{#if gradeChanges.length > 0}
						<details class="rounded-md border border-border px-3 py-2">
							<summary
								class="flex min-h-11 cursor-pointer items-center text-sm font-medium md:min-h-9"
							>
								Grade history ({gradeChanges.length})
							</summary>
							<ul class="mt-2 space-y-1.5 border-t border-border pt-2">
								{#each gradeChanges as row (row.id)}
									<li class="text-xs text-muted-foreground">
										<span class="font-medium text-foreground">
											{formatYmdMediumChicago(row.changed_on)}
										</span>
										{#if row.giving_grade}
											· Giving {row.giving_grade}
										{/if}
										{#if row.relationship_grade}
											· Rel {row.relationship_grade}
										{/if}
										{#if row.note}
											· {row.note}
										{/if}
									</li>
								{/each}
							</ul>
						</details>
					{/if}
				</div>
			{/if}
		</div>
	</Sheet.Content>
</Sheet.Root>

<ConfirmDialog
	bind:open={confirmOpen}
	title={confirmTarget?.kind === 'child' ? 'Remove child?' : 'Delete person?'}
	description={confirmTarget?.kind === 'child'
		? `Remove ${confirmTarget.label} from this household.`
		: `Delete ${confirmTarget?.label ?? 'this person'}. Use this for a mistaken add or a duplicate; to give them their own household, use Move out instead.`}
	confirmLabel={confirmTarget?.kind === 'child' ? 'Remove child' : 'Delete person'}
	destructive
	onConfirm={confirmRemoval}
	onCancel={() => (confirmTarget = null)}
/>
