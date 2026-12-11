import { fail } from '@sveltejs/kit';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
	detectLabelDay,
	duplicateWeeks,
	itemDates,
	normalizeTypedItem,
	parseWeekList
} from '#lib/weekends/parse.ts';
import type { ImportPreviewWeek } from '#lib/types/weekends.ts';
import { isSunday } from '#lib/weekends/weeks.ts';

export type WeekendActionKind =
	| 'addItem'
	| 'updateItem'
	| 'toggleTentative'
	| 'deleteItem'
	| 'saveNote'
	| 'setOverride'
	| 'previewImport'
	| 'saveImport';

export type WeekendActionResult = {
	kind: WeekendActionKind;
	success?: boolean;
	message?: string;
	weekOf?: string;
	itemId?: string;
	year?: number;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_TEXT = 300;

function str(fd: FormData, key: string): string {
	return String(fd.get(key) ?? '').trim();
}

function bool(fd: FormData, key: string): boolean {
	const v = str(fd, key);
	return v === 'true' || v === 'on' || v === '1';
}

function bad(kind: WeekendActionKind, message: string, extra: Partial<WeekendActionResult> = {}) {
	return fail(400, { kind, message, ...extra });
}

/** Get (or create) the week row for a Sunday. */
async function ensureWeek(
	supabase: SupabaseClient,
	weekOf: string,
	userId: string
): Promise<{ id: string } | { error: string }> {
	const { data, error } = await supabase
		.from('weekends')
		.upsert({ week_of: weekOf, created_by: userId, deleted_at: null }, { onConflict: 'week_of' })
		.select('id')
		.single();
	if (error || !data) return { error: error?.message ?? 'Could not save the week.' };
	return { id: data.id as string };
}

export async function addItemAction(supabase: SupabaseClient, fd: FormData, userId: string) {
	const kind = 'addItem' as const;
	const weekOf = str(fd, 'week_of');
	if (!isSunday(weekOf)) return bad(kind, 'Pick a week.');
	const { text, is_tentative } = normalizeTypedItem(str(fd, 'text'), bool(fd, 'is_tentative'));
	if (!text) return bad(kind, 'Type something first.', { weekOf });
	if (text.length > MAX_TEXT) return bad(kind, 'That is too long.', { weekOf });

	const week = await ensureWeek(supabase, weekOf, userId);
	if ('error' in week) return fail(500, { kind, weekOf, message: week.error });

	const { data: last } = await supabase
		.from('weekend_items')
		.select('sort_order')
		.eq('weekend_id', week.id)
		.is('deleted_at', null)
		.order('sort_order', { ascending: false })
		.limit(1)
		.maybeSingle();
	const sort_order = ((last?.sort_order as number | undefined) ?? 0) + 1;

	const { data, error } = await supabase
		.from('weekend_items')
		.insert({
			weekend_id: week.id,
			text,
			is_tentative,
			sort_order,
			...itemDates(text, weekOf),
			created_by: userId
		})
		.select('id')
		.single();
	if (error) return fail(500, { kind, weekOf, message: error.message });
	return { kind, success: true, weekOf, itemId: data?.id as string } satisfies WeekendActionResult;
}

export async function updateItemAction(supabase: SupabaseClient, fd: FormData) {
	const kind = 'updateItem' as const;
	const id = str(fd, 'id');
	const weekOf = str(fd, 'week_of');
	if (!UUID_RE.test(id) || !isSunday(weekOf)) return bad(kind, 'Missing item.');
	const { text, is_tentative } = normalizeTypedItem(str(fd, 'text'), bool(fd, 'is_tentative'));
	if (!text) return bad(kind, 'Text cannot be empty. Use Delete to remove it.', { itemId: id });
	if (text.length > MAX_TEXT) return bad(kind, 'That is too long.', { itemId: id });

	const { error } = await supabase
		.from('weekend_items')
		.update({
			text,
			is_tentative,
			whole_weekend: bool(fd, 'whole_weekend'),
			...itemDates(text, weekOf)
		})
		.eq('id', id)
		.is('deleted_at', null);
	if (error) return fail(500, { kind, itemId: id, message: error.message });
	return { kind, success: true, weekOf, itemId: id } satisfies WeekendActionResult;
}

export async function toggleTentativeAction(supabase: SupabaseClient, fd: FormData) {
	const kind = 'toggleTentative' as const;
	const id = str(fd, 'id');
	if (!UUID_RE.test(id)) return bad(kind, 'Missing item.');
	const { error } = await supabase
		.from('weekend_items')
		.update({ is_tentative: bool(fd, 'is_tentative') })
		.eq('id', id)
		.is('deleted_at', null);
	if (error) return fail(500, { kind, itemId: id, message: error.message });
	return { kind, success: true, itemId: id } satisfies WeekendActionResult;
}

/** Soft delete (deleted_at). */
export async function deleteItemAction(supabase: SupabaseClient, fd: FormData) {
	const kind = 'deleteItem' as const;
	const id = str(fd, 'id');
	if (!UUID_RE.test(id)) return bad(kind, 'Missing item.');
	const { error } = await supabase
		.from('weekend_items')
		.update({ deleted_at: new Date().toISOString() })
		.eq('id', id)
		.is('deleted_at', null);
	if (error) return fail(500, { kind, itemId: id, message: error.message });
	return { kind, success: true, itemId: id } satisfies WeekendActionResult;
}

/** Week-level busy override: 'open' | 'light' | 'busy', or 'auto' to clear. */
export async function setOverrideAction(supabase: SupabaseClient, fd: FormData, userId: string) {
	const kind = 'setOverride' as const;
	const weekOf = str(fd, 'week_of');
	if (!isSunday(weekOf)) return bad(kind, 'Pick a week.');
	const raw = str(fd, 'level');
	if (!['auto', 'open', 'light', 'busy'].includes(raw))
		return bad(kind, 'Pick a level.', { weekOf });
	const week = await ensureWeek(supabase, weekOf, userId);
	if ('error' in week) return fail(500, { kind, weekOf, message: week.error });
	const { error } = await supabase
		.from('weekends')
		.update({ busy_override: raw === 'auto' ? null : raw })
		.eq('id', week.id);
	if (error) return fail(500, { kind, weekOf, message: error.message });
	return { kind, success: true, weekOf } satisfies WeekendActionResult;
}

export async function saveNoteAction(supabase: SupabaseClient, fd: FormData, userId: string) {
	const kind = 'saveNote' as const;
	const weekOf = str(fd, 'week_of');
	if (!isSunday(weekOf)) return bad(kind, 'Pick a week.');
	const note = str(fd, 'note');
	if (note.length > 1000) return bad(kind, 'That note is too long.', { weekOf });
	const week = await ensureWeek(supabase, weekOf, userId);
	if ('error' in week) return fail(500, { kind, weekOf, message: week.error });
	const { error } = await supabase
		.from('weekends')
		.update({ note: note || null })
		.eq('id', week.id);
	if (error) return fail(500, { kind, weekOf, message: error.message });
	return { kind, success: true, weekOf } satisfies WeekendActionResult;
}

// ─── Paste-a-year import (owner only; same parser as the repo imports) ──────

export type ImportResult = {
	kind: 'previewImport' | 'saveImport';
	success?: boolean;
	message?: string;
	year?: number;
	labelDay?: ReturnType<typeof detectLabelDay>;
	weeks?: ImportPreviewWeek[];
	duplicates?: string[];
	saved?: { weeks: number; items: number; skipped: number };
};

const MAX_IMPORT_CHARS = 20_000;

function readImport(fd: FormData, kind: ImportResult['kind']) {
	const year = Number(str(fd, 'year'));
	const text = String(fd.get('text') ?? '');
	if (!Number.isInteger(year) || year < 1990 || year > 2200)
		return { error: bad(kind, 'Enter the list’s year, like 2021.') };
	if (!text.trim()) return { error: bad(kind, 'Paste the list first.', { year }) };
	if (text.length > MAX_IMPORT_CHARS)
		return { error: bad(kind, 'That list is too long.', { year }) };
	const weeks = parseWeekList(text, year);
	if (weeks.length === 0)
		return {
			error: bad(kind, 'No dated lines found. Each line should start like “Dec 6”.', { year })
		};
	return { year, weeks };
}

async function existingWeeks(supabase: SupabaseClient, keys: string[]): Promise<Set<string>> {
	const { data } = await supabase
		.from('weekends')
		.select('week_of, weekend_items(id, deleted_at)')
		.in('week_of', keys);
	const out = new Set<string>();
	for (const r of (data ?? []) as {
		week_of: string;
		weekend_items: { deleted_at: string | null }[];
	}[]) {
		if ((r.weekend_items ?? []).some((i) => i.deleted_at == null)) out.add(r.week_of);
	}
	return out;
}

export async function previewImportAction(
	supabase: SupabaseClient,
	fd: FormData
): Promise<ImportResult | ReturnType<typeof fail>> {
	const kind = 'previewImport' as const;
	const parsed = readImport(fd, kind);
	if ('error' in parsed) return parsed.error!;
	const existing = await existingWeeks(
		supabase,
		parsed.weeks.map((w) => w.week_of)
	);
	return {
		kind,
		success: true,
		year: parsed.year,
		labelDay: detectLabelDay(parsed.weeks),
		duplicates: duplicateWeeks(parsed.weeks),
		weeks: parsed.weeks.map((w) => ({ ...w, existing: existing.has(w.week_of) }))
	};
}

/** Adds weeks and items. Weeks that already have items are skipped, never merged or overwritten. */
export async function saveImportAction(
	supabase: SupabaseClient,
	fd: FormData,
	userId: string
): Promise<ImportResult | ReturnType<typeof fail>> {
	const kind = 'saveImport' as const;
	const parsed = readImport(fd, kind);
	if ('error' in parsed) return parsed.error!;
	const dupes = duplicateWeeks(parsed.weeks);
	if (dupes.length)
		return bad(kind, `These weeks appear twice: ${dupes.join(', ')}. Fix the list and try again.`);

	const keys = parsed.weeks.map((w) => w.week_of);
	const existing = await existingWeeks(supabase, keys);

	const { data: weekRows, error: weekErr } = await supabase
		.from('weekends')
		.upsert(
			keys.map((week_of) => ({ week_of, created_by: userId })),
			{ onConflict: 'week_of', ignoreDuplicates: true }
		)
		.select('id, week_of');
	if (weekErr) return fail(500, { kind, message: weekErr.message });

	// ignoreDuplicates returns only new rows; read ids for all keys.
	const { data: allRows, error: readErr } = await supabase
		.from('weekends')
		.select('id, week_of')
		.in('week_of', keys);
	if (readErr) return fail(500, { kind, message: readErr.message });
	const idByWeek = new Map((allRows ?? []).map((r) => [String(r.week_of), String(r.id)]));

	const toInsert = parsed.weeks
		.filter((w) => !existing.has(w.week_of))
		.flatMap((w) =>
			w.items.map((it, i) => ({
				weekend_id: idByWeek.get(w.week_of),
				sort_order: i + 1,
				text: it.text,
				is_tentative: it.is_tentative,
				starts_on: it.starts_on,
				ends_on: it.ends_on,
				created_by: userId
			}))
		)
		.filter((r) => r.weekend_id);
	if (toInsert.length) {
		const { error } = await supabase.from('weekend_items').insert(toInsert);
		if (error) return fail(500, { kind, message: error.message });
	}
	return {
		kind,
		success: true,
		year: parsed.year,
		saved: {
			weeks: (weekRows ?? []).length,
			items: toInsert.length,
			skipped: parsed.weeks.filter((w) => existing.has(w.week_of)).length
		}
	};
}
