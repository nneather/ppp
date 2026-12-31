/**
 * iOS Safari / standalone PWA keyboard scroll drift guard ([411]).
 *
 * The app shell is a fixed, full-viewport box and only `<main>` scrolls, so the
 * document itself should never be scrolled. When a focused field near the
 * bottom of a sheet opens the iOS keyboard, Safari scrolls the layout viewport
 * (window.scrollY) by up to the keyboard height to keep the caret visible, and
 * it does not always scroll back when the field unmounts or blurs (Done while
 * the keyboard is up). The shell then sits a keyboard-height above the bottom
 * of the screen with a blank band under the tab bar.
 *
 * Client-safe. The decision helpers are pure so they can be unit tested in
 * Node; the installers take a window so they never run during SSR.
 */

/** Input types that never raise the on-screen keyboard. */
const NON_TEXT_INPUT_TYPES = new Set([
	'button',
	'checkbox',
	'color',
	'file',
	'hidden',
	'image',
	'radio',
	'range',
	'reset',
	'submit'
]);

/** Minimal element shape so the check runs without a DOM. */
export type EditableCandidate =
	| {
			tagName: string;
			type?: string;
			isContentEditable?: boolean;
			readOnly?: boolean;
			disabled?: boolean;
	  }
	| null
	| undefined;

/** True when focusing this element would keep (or raise) the iOS keyboard. */
export function isKeyboardEditable(el: EditableCandidate): boolean {
	if (!el) return false;
	if (el.isContentEditable) return true;
	const tag = el.tagName.toUpperCase();
	if (tag === 'TEXTAREA') return !el.readOnly && !el.disabled;
	if (tag === 'INPUT') {
		if (el.readOnly || el.disabled) return false;
		return !NON_TEXT_INPUT_TYPES.has((el.type ?? 'text').toLowerCase());
	}
	return false;
}

/**
 * Reset the document scroll only when it has drifted and no text field still
 * holds focus (scrolling while the keyboard is up would fight Safari).
 */
export function shouldResetDocumentScroll(state: {
	scrollX: number;
	scrollY: number;
	editableFocused: boolean;
}): boolean {
	if (state.editableFocused) return false;
	return Math.abs(state.scrollX) >= 1 || Math.abs(state.scrollY) >= 1;
}

/** Scroll the document back to 0,0 when it has drifted. Returns true when it did. */
export function resetDocumentScrollDrift(win: Window): boolean {
	const doc = win.document;
	const editableFocused = isKeyboardEditable(doc.activeElement as EditableCandidate);
	if (!shouldResetDocumentScroll({ scrollX: win.scrollX, scrollY: win.scrollY, editableFocused })) {
		return false;
	}
	win.scrollTo(0, 0);
	// Some iOS builds scroll the root element instead of the window.
	if (doc.documentElement) doc.documentElement.scrollTop = 0;
	if (doc.body) doc.body.scrollTop = 0;
	return true;
}

/**
 * Blur the focused element when it sits inside `container` (or anywhere, with
 * no container). Call before closing a sheet so iOS dismisses the keyboard
 * while the field still exists, instead of after the field is unmounted.
 */
export function blurFocusedWithin(container?: Element | null): void {
	if (typeof document === 'undefined') return;
	const active = document.activeElement;
	if (!(active instanceof HTMLElement)) return;
	if (container && !container.contains(active)) return;
	active.blur();
}

/**
 * Watch focus changes, the visual viewport, and page show, and reset document
 * scroll drift once the keyboard is gone. Returns a cleanup function.
 */
export function installViewportDriftGuard(win: Window): () => void {
	let timer: ReturnType<typeof setTimeout> | null = null;
	let raf = 0;

	const check = () => {
		raf = 0;
		resetDocumentScrollDrift(win);
	};
	const schedule = (delay: number) => {
		if (timer) clearTimeout(timer);
		timer = setTimeout(() => {
			timer = null;
			if (raf) win.cancelAnimationFrame(raf);
			raf = win.requestAnimationFrame(check);
		}, delay);
	};

	// The keyboard animates out over ~250ms after blur; check again once it settles.
	const onFocusOut = () => schedule(300);
	const onViewport = () => schedule(120);
	const onScroll = () => {
		// The shell never scrolls the document, so any scroll without a focused field is drift.
		if (!isKeyboardEditable(win.document.activeElement as EditableCandidate)) schedule(120);
	};
	const onPageShow = () => schedule(0);

	const vv = win.visualViewport;
	win.document.addEventListener('focusout', onFocusOut, true);
	win.addEventListener('scroll', onScroll, { passive: true });
	win.addEventListener('pageshow', onPageShow);
	win.addEventListener('orientationchange', onViewport);
	vv?.addEventListener('resize', onViewport);

	schedule(0);

	return () => {
		if (timer) clearTimeout(timer);
		if (raf) win.cancelAnimationFrame(raf);
		win.document.removeEventListener('focusout', onFocusOut, true);
		win.removeEventListener('scroll', onScroll);
		win.removeEventListener('pageshow', onPageShow);
		win.removeEventListener('orientationchange', onViewport);
		vv?.removeEventListener('resize', onViewport);
	};
}
