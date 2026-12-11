/**
 * Weekends module — parser for Parker's plain-text weekend list
 * ("Nov 15: Grandcoate (17-19) ETS"). Used by the 2026 import and by the add-item
 * form (leading day → starts_on / ends_on). Rules: docs/decisions/369-weekends-module.md.
 */
import { addDays, parseYmd, toYmd } from './weeks';

export type ParsedItem = {
	text: string;
	is_tentative: boolean;
	starts_on: string | null;
	ends_on: string | null;
};

export type ParsedWeek = { week_of: string; items: ParsedItem[] };

const MONTHS: Record<string, number> = {
	jan: 0,
	feb: 1,
	mar: 2,
	apr: 3,
	may: 4,
	jun: 5,
	jul: 6,
	aug: 7,
	sep: 8,
	sept: 8,
	oct: 9,
	nov: 10,
	dec: 11
};

/** A Bible passage like "Mark 9:2-13", "John 2:2-11", "1 Cor 13:1". */
const PASSAGE_RE = /^(?:[1-3]\s?)?[A-Z][A-Za-z.]+\s+\d+:\d+(?:[-–]\d+(?::\d+)?)?$/;
/** A bare day or day range like "26" or "8-11". */
const NUMBER_RE = /^\d{1,2}(?:\s?[-–]\s?\d{1,2})?$/;

type Token = { kind: 'text'; value: string } | { kind: 'paren'; value: string };

function tokenize(segment: string): Token[] {
	const tokens: Token[] = [];
	let buf = '';
	let depth = 0;
	let paren = '';
	for (const ch of segment) {
		if (ch === '(') {
			if (depth === 0) {
				if (buf.trim()) tokens.push({ kind: 'text', value: buf.trim() });
				buf = '';
				paren = '';
			} else paren += ch;
			depth++;
		} else if (ch === ')' && depth > 0) {
			depth--;
			if (depth === 0) tokens.push({ kind: 'paren', value: paren.trim() });
			else paren += ch;
		} else if (depth > 0) paren += ch;
		else buf += ch;
	}
	if (depth > 0) buf += `(${paren}`; // unbalanced: keep as text
	if (buf.trim()) tokens.push({ kind: 'text', value: buf.trim() });
	return tokens;
}

function isDetailParen(value: string): 'passage' | 'number' | 'word' | null {
	if (PASSAGE_RE.test(value)) return 'passage';
	if (NUMBER_RE.test(value)) return 'number';
	if (!/\s/.test(value) && !/\d/.test(value)) return 'word';
	return null;
}

/**
 * Split free text where a second leading day starts ("18 Picnic 19 Cards?").
 * Only when the text itself starts with a day number, and the next number is
 * followed by a capitalized word.
 */
function splitRunningDays(text: string): string[] {
	if (!/^\d{1,2}(?:-\d{1,2})?\s/.test(text)) return [text];
	const parts = text.split(/\s+(?=\d{1,2}(?:-\d{1,2})?\s+[A-Z])/);
	return parts.map((p) => p.trim()).filter(Boolean);
}

/** Items in one " / "-separated segment. */
function parseSegment(segment: string): { text: string; is_tentative: boolean }[] {
	const tokens = tokenize(segment);
	const out: { text: string; is_tentative: boolean }[] = [];
	let current: { text: string; is_tentative: boolean } | null = null;

	const flush = () => {
		if (current && current.text.trim()) out.push({ ...current, text: current.text.trim() });
		current = null;
	};

	for (let i = 0; i < tokens.length; i++) {
		const t = tokens[i];
		if (t.kind === 'text') {
			flush();
			const pieces = splitRunningDays(t.value);
			for (let p = 0; p < pieces.length - 1; p++) out.push({ text: pieces[p], is_tentative: false });
			current = { text: pieces[pieces.length - 1], is_tentative: false };
			continue;
		}
		// Parenthesized group.
		const detail = isDetailParen(t.value);
		const next = tokens[i + 1];
		const nextIsEventParen = next?.kind === 'paren' && isDetailParen(next.value) !== 'passage';
		const hasHost = current != null;

		if (detail === 'passage' && hasHost) {
			current!.text += ` (${t.value})`;
			continue;
		}
		if (detail === 'number') {
			if (next?.kind === 'text') {
				// "Grandcoate (17-19) ETS" → "17-19 ETS", tentative.
				flush();
				const pieces = splitRunningDays(next.value);
				out.push({ text: `${t.value} ${pieces[0]}`, is_tentative: true });
				for (let p = 1; p < pieces.length; p++) out.push({ text: pieces[p], is_tentative: false });
				i++;
				continue;
			}
			if (hasHost) {
				current!.text += ` (${t.value})`;
				continue;
			}
		}
		if (detail === 'word' && hasHost && !nextIsEventParen) {
			// "Restoration (Silas)", "Commencement (Nashville/Knoxville)".
			current!.text += ` (${t.value})`;
			continue;
		}
		// A parenthesized event or visit → its own tentative item.
		flush();
		out.push({ text: t.value, is_tentative: true });
	}
	flush();

	// A trailing "?" marks the item as unsure ("TN?", "19 Cards?").
	return out.map((it) => (it.text.endsWith('?') ? { ...it, is_tentative: true } : it));
}

/** Split one week's text ("Marissa / Fall Break (Crossroads Retreat)") into items. */
export function parseItemsText(raw: string): { text: string; is_tentative: boolean }[] {
	const text = raw.replace(/\s+/g, ' ').trim();
	if (!text) return [];
	return text
		.split(/\s*\/\/\s*|\s+\/\s+/)
		.map((s) => s.trim())
		.filter(Boolean)
		.flatMap(parseSegment);
}

/** Nearest date with this day-of-month to `sunday` (within ±16 days), or null. */
function nearestDay(sunday: string, day: number, month?: number): Date | null {
	const s = parseYmd(sunday);
	if (!s || day < 1 || day > 31) return null;
	let best: Date | null = null;
	let bestDist = Infinity;
	for (const off of [-1, 0, 1]) {
		const y = s.getUTCFullYear();
		const mo = s.getUTCMonth() + off;
		const d = new Date(Date.UTC(y, mo, day, 12));
		if (d.getUTCDate() !== day) continue; // e.g. Feb 30
		if (month != null && d.getUTCMonth() !== month) continue;
		const dist = Math.abs(d.getTime() - s.getTime()) / 86_400_000;
		if (dist < bestDist) {
			best = d;
			bestDist = dist;
		}
	}
	return best && bestDist <= 16 ? best : null;
}

/**
 * Optional date span from an item's leading day text, resolved against its
 * week's Sunday. Handles "17 Picnic", "22-26 GA", "28-4 Leo" (crosses month),
 * "3/7 Gibbs move", "8/20ish Tanner", "Jan 27-31 Sam", "Mar 9- Gloria".
 * The item text is never changed.
 */
export function parseLeadingDate(
	text: string,
	sunday: string
): { starts_on: string | null; ends_on: string | null } {
	const none = { starts_on: null, ends_on: null };
	const t = text.trim();

	let startDay: number;
	let endDay: number | null = null;
	let month: number | undefined;

	const md = /^(\d{1,2})\/(\d{1,2})(?!\d)/.exec(t);
	const named = /^([A-Za-z]{3,4})\.?\s+(\d{1,2})(?:\s?[-–]\s?(\d{1,2}))?(?!\d|:)/.exec(t);
	const bare = /^(\d{1,2})(?:\s?[-–]\s?(\d{1,2}))?(?=\s|$)/.exec(t);
	if (md) {
		month = Number(md[1]) - 1;
		startDay = Number(md[2]);
		if (month < 0 || month > 11) return none;
	} else if (named && MONTHS[named[1].toLowerCase()] != null) {
		month = MONTHS[named[1].toLowerCase()];
		startDay = Number(named[2]);
		endDay = named[3] ? Number(named[3]) : null;
	} else if (bare) {
		startDay = Number(bare[1]);
		endDay = bare[2] ? Number(bare[2]) : null;
	} else return none;

	const start = nearestDay(sunday, startDay, month);
	if (!start) return none;
	const starts_on = toYmd(start);
	if (endDay == null) return { starts_on, ends_on: null };

	// End: same month if later in it, else the next month ("28-4").
	let end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), endDay, 12));
	if (end.getUTCDate() !== endDay || endDay <= startDay) {
		end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, endDay, 12));
	}
	if (end.getUTCDate() !== endDay) return { starts_on, ends_on: null };
	if (toYmd(end) > addDays(starts_on, 31)) return { starts_on, ends_on: null };
	return { starts_on, ends_on: toYmd(end) };
}

/**
 * Dates for an item: its leading day ("17 Picnic"), else a trailing day detail
 * ("Thanksgiving (26)", "Mt. Zion, Gma, and Mom (8-11)").
 */
export function itemDates(
	text: string,
	sunday: string
): { starts_on: string | null; ends_on: string | null } {
	const lead = parseLeadingDate(text, sunday);
	if (lead.starts_on) return lead;
	const trail = /\((\d{1,2}(?:\s?[-–]\s?\d{1,2})?)\)$/.exec(text.trim());
	return trail ? parseLeadingDate(trail[1], sunday) : lead;
}

/**
 * One line of the paper list: "Nov 15: Grandcoate (17-19) ETS". `year` is the
 * list's year (each label is a Sunday in that year). Returns null when the
 * line has no "Mon D:" label.
 */
export function parseWeekLine(line: string, year: number): ParsedWeek | null {
	const cleaned = line.replace(/^[\s◦✓•\-*]+/, '').trim();
	const m = /^([A-Za-z]{3,4})\.?\s+(\d{1,2})\s*:\s*(.*)$/.exec(cleaned);
	if (!m) return null;
	const month = MONTHS[m[1].toLowerCase()];
	if (month == null) return null;
	const d = new Date(Date.UTC(year, month, Number(m[2]), 12));
	if (d.getUTCMonth() !== month) return null;
	const week_of = toYmd(d);
	const items = parseItemsText(m[3]).map((it) => ({ ...it, ...itemDates(it.text, week_of) }));
	return { week_of, items };
}

/** Whole list → weeks sorted oldest first. Unlabeled lines are skipped. */
export function parseWeekList(text: string, year: number): ParsedWeek[] {
	return text
		.split(/\r?\n/)
		.map((l) => parseWeekLine(l, year))
		.filter((w): w is ParsedWeek => w != null)
		.sort((a, b) => a.week_of.localeCompare(b.week_of));
}

/**
 * Add-item form: "(Crossroads Picnic)" typed in parentheses means tentative.
 * Returns the stored text and tentative flag; never splits.
 */
export function normalizeTypedItem(
	raw: string,
	tentativeChecked: boolean
): { text: string; is_tentative: boolean } {
	const text = raw.replace(/\s+/g, ' ').trim();
	const wrapped = /^\(([^()]*)\)$/.exec(text);
	if (wrapped) return { text: wrapped[1].trim(), is_tentative: true };
	return { text, is_tentative: tentativeChecked };
}
