import { describe, expect, it } from 'vitest';
import { fieldText, passageSearchParams } from './passage-form';

describe('fieldText', () => {
	it('handles strings, numbers and empties', () => {
		expect(fieldText('  8 ')).toBe('8');
		expect(fieldText(8)).toBe('8');
		expect(fieldText(null)).toBe('');
		expect(fieldText(undefined)).toBe('');
		expect(fieldText('')).toBe('');
	});
});

describe('passageSearchParams', () => {
	it('works when number inputs give back numbers (Romans 8:28-30)', () => {
		const p = passageSearchParams({ bibleBook: 'Romans', chapter: 8, verse: 28, verseEnd: 30 });
		expect(p.toString()).toBe('bible_book=Romans&chapter=8&verse=28&verse_end=30');
	});
	it('works with a cleared number field (null) and string fields', () => {
		const p = passageSearchParams({ bibleBook: 'John', chapter: '3', verse: null, verseEnd: '' });
		expect(p.toString()).toBe('bible_book=John&chapter=3');
	});
	it('keeps chapter_end and returnTo', () => {
		const p = passageSearchParams({
			bibleBook: 'Romans',
			chapter: 8,
			verse: null,
			verseEnd: null,
			chapterEnd: 9,
			returnTo: '/studies/by-book'
		});
		expect(p.get('chapter_end')).toBe('9');
		expect(p.get('returnTo')).toBe('/studies/by-book');
	});
});
