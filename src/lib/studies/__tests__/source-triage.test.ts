import { describe, expect, it } from 'vitest';
import {
	parseStudyTriageRating,
	readStudyTriageInput,
	studyTriageRank,
	STUDY_TRIAGE_LABELS,
	STUDY_TRIAGE_RATINGS,
	toggleStudyTriage
} from '../source-triage';

describe('parseStudyTriageRating', () => {
	it('accepts the three stored values', () => {
		for (const rating of STUDY_TRIAGE_RATINGS) expect(parseStudyTriageRating(rating)).toBe(rating);
	});

	it('reads null, blank, and unknown values as unrated', () => {
		expect(parseStudyTriageRating(null)).toBeNull();
		expect(parseStudyTriageRating(undefined)).toBeNull();
		expect(parseStudyTriageRating('')).toBeNull();
		expect(parseStudyTriageRating('cited')).toBeNull();
		expect(parseStudyTriageRating('KEY')).toBeNull();
	});

	it('labels each rating', () => {
		expect(STUDY_TRIAGE_LABELS).toEqual({ key: 'Key', maybe: 'Maybe', skip: 'Skip' });
	});
});

describe('readStudyTriageInput', () => {
	it('clears on blank or missing', () => {
		expect(readStudyTriageInput(null)).toEqual({ ok: true, rating: null });
		expect(readStudyTriageInput(undefined)).toEqual({ ok: true, rating: null });
		expect(readStudyTriageInput('')).toEqual({ ok: true, rating: null });
		expect(readStudyTriageInput('   ')).toEqual({ ok: true, rating: null });
	});

	it('accepts ratings, trimmed and case-insensitive', () => {
		expect(readStudyTriageInput('key')).toEqual({ ok: true, rating: 'key' });
		expect(readStudyTriageInput(' Maybe ')).toEqual({ ok: true, rating: 'maybe' });
		expect(readStudyTriageInput('SKIP')).toEqual({ ok: true, rating: 'skip' });
	});

	it('rejects anything else, including usage values', () => {
		expect(readStudyTriageInput('cited')).toEqual({ ok: false });
		expect(readStudyTriageInput('great')).toEqual({ ok: false });
		expect(readStudyTriageInput(new File([], 'x'))).toEqual({ ok: false });
	});
});

describe('toggleStudyTriage', () => {
	it('sets a rating from unrated or from another rating', () => {
		expect(toggleStudyTriage(null, 'key')).toBe('key');
		expect(toggleStudyTriage(undefined, 'maybe')).toBe('maybe');
		expect(toggleStudyTriage('key', 'skip')).toBe('skip');
	});

	it('clears when the active chip is tapped again', () => {
		expect(toggleStudyTriage('key', 'key')).toBeNull();
		expect(toggleStudyTriage('skip', 'skip')).toBeNull();
	});
});

describe('studyTriageRank', () => {
	it('ranks Key < Maybe < unrated < Skip', () => {
		expect(studyTriageRank('key')).toBeLessThan(studyTriageRank('maybe'));
		expect(studyTriageRank('maybe')).toBeLessThan(studyTriageRank(null));
		expect(studyTriageRank(null)).toBe(studyTriageRank(undefined));
		expect(studyTriageRank(null)).toBeLessThan(studyTriageRank('skip'));
	});
});
