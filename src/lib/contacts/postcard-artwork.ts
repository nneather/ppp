/**
 * Lob postcard artwork helpers, ported from HeLOS
 * (`helos_app/src/app/events/postcards/lobArtwork.ts`, checked there against a
 * real Lob print).
 *
 * - Postcards are LANDSCAPE. Full bleed = trim + 0.125in on every edge.
 * - An HTML `back` is rendered by Lob at the card size, in inches, and is
 *   capped at 10,000 characters.
 * - Lob auto-prints the recipient address, return address, postage and
 *   barcode in a reserved bottom-right box on the back. The message has to
 *   stay clear of it; nothing else is needed.
 */

export const POSTCARD_SIZES = ['4x6', '5x7', '6x9', '6x11'] as const;
export type PostcardSize = (typeof POSTCARD_SIZES)[number];

export function isPostcardSize(v: unknown): v is PostcardSize {
	return typeof v === 'string' && (POSTCARD_SIZES as readonly string[]).includes(v);
}

export const LOB_HTML_MAX_CHARS = 10_000;

export const SIZE_DIMENSIONS: Record<
	PostcardSize,
	{ widthIn: number; heightIn: number; label: string }
> = {
	'4x6': { widthIn: 6.25, heightIn: 4.25, label: '6.25 × 4.25 in (1875 × 1275 px)' },
	// 5x7 isn't in Lob's public size list but works (proven in HeLOS).
	'5x7': { widthIn: 7.25, heightIn: 5.25, label: '7.25 × 5.25 in (2175 × 1575 px)' },
	'6x9': { widthIn: 9.25, heightIn: 6.25, label: '9.25 × 6.25 in (2775 × 1875 px)' },
	'6x11': { widthIn: 11.25, heightIn: 6.25, label: '11.25 × 6.25 in (3375 × 1875 px)' }
};

/** Lob's reserved address box on the back, bottom-right. */
function inkFreeBox(size: PostcardSize): { widthIn: number; heightIn: number } {
	return size === '4x6' ? { widthIn: 3.2835, heightIn: 2.375 } : { widthIn: 4, heightIn: 2.375 };
}

const MESSAGE_LEFT_IN = 0.4;
const BOX_RIGHT_IN = 0.275;
const MESSAGE_GAP_IN = 0.125;

/** Width of the message column so its right edge clears the address box. */
export function messageColumnWidthIn(size: PostcardSize): number {
	const boxLeftIn = SIZE_DIMENSIONS[size].widthIn - BOX_RIGHT_IN - inkFreeBox(size).widthIn;
	return boxLeftIn - MESSAGE_GAP_IN - MESSAGE_LEFT_IN;
}

function escapeHtml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');
}

/**
 * One block per line, escaped. HTML collapses leading spaces, so a line that
 * starts with spaces or a tab gets a real first-line indent instead; a blank
 * line becomes a small paragraph gap.
 */
function messageToHtml(message: string): string {
	const lines = message
		.replace(/\r\n?/g, '\n')
		.replace(/^\n+|\s+$/g, '')
		.split('\n');
	return lines
		.map((line) => {
			if (!line.trim()) return '<div class="gap"></div>';
			const cls = /^[ \t]/.test(line) ? 'p i' : 'p';
			return `<div class="${cls}">${escapeHtml(line.trim())}</div>`;
		})
		.join('');
}

/** Message type. 10pt is the smallest that still reads comfortably in print. */
export const MESSAGE_FONT_PT = 10;
const MESSAGE_LINE_HEIGHT = 1.35;
const MESSAGE_TOP_IN = 0.45;
const BOX_BOTTOM_IN = 0.25;

/**
 * Text-message back. The message runs the full card width above Lob's address
 * box, then wraps into the left column beside it (ending MESSAGE_GAP_IN short
 * of the box). The wrap comes from two right floats: a zero-width spacer as
 * tall as the full-width band, then a box-sized float cleared beneath it.
 * (The HeLOS formula, width - box - 0.5, ignored the left/right margins and
 * ran 0.175in into the box on a 5x7; caught on a 2026-12-07 Lob proof.)
 */
export function buildBackHtml(message: string, size: PostcardSize): string {
	const d = SIZE_DIMENSIONS[size];
	const box = inkFreeBox(size);
	const areaWidth = d.widthIn - MESSAGE_LEFT_IN - BOX_RIGHT_IN;
	const areaHeight = d.heightIn - MESSAGE_TOP_IN - BOX_BOTTOM_IN;
	const bandHeight = areaHeight - box.heightIn - MESSAGE_GAP_IN;
	const f = (n: number) => n.toFixed(3);
	return `<html><head><meta charset="UTF-8"><link href="https://fonts.googleapis.com/css?family=Lora" rel="stylesheet"><style>
*{margin:0;padding:0;box-sizing:border-box}
body{position:relative;width:${d.widthIn}in;height:${d.heightIn}in;font-family:'Lora',Georgia,serif;color:#1a1a1a;background:#ffffff}
#message{position:absolute;top:${MESSAGE_TOP_IN}in;left:${MESSAGE_LEFT_IN}in;width:${f(areaWidth)}in;height:${f(areaHeight)}in;font-size:${MESSAGE_FONT_PT}pt;line-height:${MESSAGE_LINE_HEIGHT};white-space:normal}
#band{float:right;width:0;height:${f(bandHeight)}in}
#ink-free{float:right;clear:right;width:${f(box.widthIn + MESSAGE_GAP_IN)}in;height:${f(box.heightIn + MESSAGE_GAP_IN)}in}
.i{text-indent:1.5em}
.gap{height:0.6em}
</style></head><body><div id="message"><div id="band"></div><div id="ink-free"></div>${messageToHtml(message)}</div></body></html>`;
}

/** The address box, for drawing a guide over the on-screen preview (inches). */
export function inkFreeGuide(size: PostcardSize) {
	const box = inkFreeBox(size);
	return { right: BOX_RIGHT_IN, bottom: 0.25, ...box };
}
