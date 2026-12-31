import { describe, expect, it, vi } from 'vitest';
import {
	isKeyboardEditable,
	resetDocumentScrollDrift,
	shouldResetDocumentScroll
} from './viewport-drift.ts';

describe('isKeyboardEditable', () => {
	it('treats textareas and text inputs as editable', () => {
		expect(isKeyboardEditable({ tagName: 'TEXTAREA' })).toBe(true);
		expect(isKeyboardEditable({ tagName: 'input', type: 'text' })).toBe(true);
		expect(isKeyboardEditable({ tagName: 'INPUT' })).toBe(true);
		expect(isKeyboardEditable({ tagName: 'INPUT', type: 'search' })).toBe(true);
		expect(isKeyboardEditable({ tagName: 'DIV', isContentEditable: true })).toBe(true);
	});

	it('ignores buttons, checkboxes, read-only and disabled fields', () => {
		expect(isKeyboardEditable(null)).toBe(false);
		expect(isKeyboardEditable({ tagName: 'BUTTON' })).toBe(false);
		expect(isKeyboardEditable({ tagName: 'INPUT', type: 'checkbox' })).toBe(false);
		expect(isKeyboardEditable({ tagName: 'INPUT', type: 'submit' })).toBe(false);
		expect(isKeyboardEditable({ tagName: 'TEXTAREA', readOnly: true })).toBe(false);
		expect(isKeyboardEditable({ tagName: 'INPUT', disabled: true })).toBe(false);
		expect(isKeyboardEditable({ tagName: 'BODY' })).toBe(false);
	});
});

describe('shouldResetDocumentScroll', () => {
	it('resets drift once no field is focused', () => {
		expect(shouldResetDocumentScroll({ scrollX: 0, scrollY: 380, editableFocused: false })).toBe(
			true
		);
		expect(shouldResetDocumentScroll({ scrollX: 4, scrollY: 0, editableFocused: false })).toBe(
			true
		);
	});

	it('leaves the page alone while typing or when not drifted', () => {
		expect(shouldResetDocumentScroll({ scrollX: 0, scrollY: 380, editableFocused: true })).toBe(
			false
		);
		expect(shouldResetDocumentScroll({ scrollX: 0, scrollY: 0, editableFocused: false })).toBe(
			false
		);
		expect(shouldResetDocumentScroll({ scrollX: 0, scrollY: 0.4, editableFocused: false })).toBe(
			false
		);
	});
});

describe('resetDocumentScrollDrift', () => {
	function fakeWindow(scrollY: number, active: { tagName: string } | null) {
		const documentElement = { scrollTop: scrollY };
		const body = { scrollTop: 0 };
		const scrollTo = vi.fn();
		const win = {
			scrollX: 0,
			scrollY,
			scrollTo,
			document: { activeElement: active, documentElement, body }
		};
		return { win: win as unknown as Window, scrollTo, documentElement };
	}

	it('scrolls back to the top after the keyboard closes', () => {
		const { win, scrollTo, documentElement } = fakeWindow(412, { tagName: 'BODY' });
		expect(resetDocumentScrollDrift(win)).toBe(true);
		expect(scrollTo).toHaveBeenCalledWith(0, 0);
		expect(documentElement.scrollTop).toBe(0);
	});

	it('does nothing while a textarea is still focused', () => {
		const { win, scrollTo } = fakeWindow(412, { tagName: 'TEXTAREA' });
		expect(resetDocumentScrollDrift(win)).toBe(false);
		expect(scrollTo).not.toHaveBeenCalled();
	});

	it('does nothing when the document is not scrolled', () => {
		const { win, scrollTo } = fakeWindow(0, null);
		expect(resetDocumentScrollDrift(win)).toBe(false);
		expect(scrollTo).not.toHaveBeenCalled();
	});
});
