/**
 * Keep what is on screen in place across a data refresh ([414]).
 *
 * The app shell scrolls `<main>`, not the window ([411]), and iOS Safari has
 * no CSS scroll anchoring. When a refresh changes the height of content above
 * the reader (a streamed section re-rendering, a list growing), the visible
 * card slides away. `keepScrollAnchored` records the top of an anchor element
 * relative to the scroll container before the refresh and scrolls the
 * container by the difference afterwards.
 *
 * The anchor is the element passed in when it is still visible, else the
 * topmost visible `[data-scroll-anchor]` inside the container (source cards
 * and page sections carry it). Focus is never moved, so nothing here can make
 * the browser scroll a focused button into view.
 *
 * The decision helpers are pure so they run in Node tests.
 */
import { tick } from 'svelte';

export const SCROLL_ANCHOR_ATTR = 'data-scroll-anchor';

export type VerticalRect = { top: number; bottom: number };

/**
 * Index of the first rect that is at least partly below the container top
 * (`containerTop`) and starts above its bottom, or -1. Rects are in document
 * order, so this is the topmost visible one.
 */
export function chooseAnchorIndex(rects: readonly VerticalRect[], view: VerticalRect): number {
	for (let i = 0; i < rects.length; i += 1) {
		const rect = rects[i]!;
		if (rect.bottom > view.top && rect.top < view.bottom) return i;
	}
	return -1;
}

/** Scroll delta that puts the anchor back where it was. Sub-pixel noise is ignored. */
export function scrollCorrection(beforeTop: number, afterTop: number): number {
	const delta = afterTop - beforeTop;
	return Math.abs(delta) < 1 ? 0 : delta;
}

function isScrollable(el: Element): boolean {
	const style = getComputedStyle(el);
	return /(auto|scroll|overlay)/.test(style.overflowY) && el.scrollHeight > el.clientHeight;
}

/** Nearest scrolling ancestor of `from`, else the app shell's `<main>`. */
export function findScrollContainer(from: Element | null): HTMLElement | null {
	if (typeof document === 'undefined') return null;
	for (let el = from?.parentElement ?? null; el; el = el.parentElement) {
		if (el === document.body || el === document.documentElement) break;
		if (isScrollable(el)) return el;
	}
	return (
		(document.querySelector('[data-ppp-shell] main') as HTMLElement | null) ??
		(document.querySelector('main') as HTMLElement | null)
	);
}

type Snapshot = {
	container: HTMLElement;
	anchor: Element | null;
	anchorTop: number;
	scrollTop: number;
};

function viewRect(container: HTMLElement): VerticalRect {
	const rect = container.getBoundingClientRect();
	return { top: rect.top, bottom: rect.bottom };
}

function pickAnchor(container: HTMLElement, explicit: Element | null | undefined): Element | null {
	const view = viewRect(container);
	if (explicit && explicit.isConnected && container.contains(explicit)) {
		const rect = explicit.getBoundingClientRect();
		if (chooseAnchorIndex([rect], view) === 0) return explicit;
	}
	const candidates = [...container.querySelectorAll(`[${SCROLL_ANCHOR_ATTR}]`)];
	// Prefer the innermost visible candidate: a card inside a visible section.
	const visible = candidates.filter(
		(el) => chooseAnchorIndex([el.getBoundingClientRect()], view) === 0
	);
	const leaves = visible.filter(
		(el) => !visible.some((other) => other !== el && el.contains(other))
	);
	const index = chooseAnchorIndex(
		leaves.map((el) => el.getBoundingClientRect()),
		view
	);
	return index >= 0 ? leaves[index]! : null;
}

export function captureScrollAnchor(explicit?: Element | null): Snapshot | null {
	const container = findScrollContainer(explicit ?? null);
	if (!container) return null;
	const anchor = pickAnchor(container, explicit);
	return {
		container,
		anchor,
		anchorTop: anchor ? anchor.getBoundingClientRect().top : 0,
		scrollTop: container.scrollTop
	};
}

export function restoreScrollAnchor(snapshot: Snapshot | null): void {
	if (!snapshot) return;
	const { container, anchor } = snapshot;
	if (anchor && anchor.isConnected) {
		const delta = scrollCorrection(snapshot.anchorTop, anchor.getBoundingClientRect().top);
		if (delta !== 0) container.scrollTop += delta;
		return;
	}
	if (Math.abs(container.scrollTop - snapshot.scrollTop) >= 1)
		container.scrollTop = snapshot.scrollTop;
}

function nextFrame(): Promise<void> {
	return new Promise((resolve) => {
		if (typeof requestAnimationFrame === 'undefined') resolve();
		else requestAnimationFrame(() => resolve());
	});
}

/** Run a refresh (e.g. `invalidate`) and keep the reader's place in `<main>`. */
export async function keepScrollAnchored<T>(
	run: () => Promise<T>,
	explicit?: Element | null
): Promise<T> {
	if (typeof document === 'undefined') return run();
	const snapshot = captureScrollAnchor(explicit);
	try {
		return await run();
	} finally {
		await tick();
		restoreScrollAnchor(snapshot);
		// Streamed sections and images can settle a frame later.
		await nextFrame();
		restoreScrollAnchor(snapshot);
	}
}
