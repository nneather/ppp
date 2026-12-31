-- library_dec30_knight_nigtc_pastorals: George W. Knight III, The Pastoral Epistles (NIGTC) (decision 386)
-- Parker asked 2026-12-30: the Knight III NIGTC on the Pastorals "is missing (hardback) if you can add it to the library".
-- Existing series NIGTC. New person George W. Knight III (suffix III, like Tremper Longman III).
-- Idempotent by natural keys. DML only.
-- Note: ISBN 9780802823953 is Knight's, but the existing NIGTC Ellingworth "Commentary on Hebrews" row
-- already carries it (data error, left unchanged). So the book guard matches on title + series, not ISBN.

-- People
INSERT INTO public.people (first_name, middle_name, last_name, suffix, created_by)
SELECT v.first_name, v.middle_name, v.last_name, v.suffix, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('George', 'W.', 'Knight', 'III')
) AS v(first_name, middle_name, last_name, suffix)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL
		AND p.last_name ILIKE 'Knight%'
		AND COALESCE(p.first_name, '') ~* '^George'
);

-- Series book
INSERT INTO public.books (
	title, subtitle, publisher, publisher_id, publisher_location, year, original_year, isbn,
	volume_number, series_id, genre, work_type, language,
	reading_status, owned, needs_review, created_by
)
SELECT
	v.title, v.subtitle, pub.canonical_name, pub.id, v.publisher_location, v.year, v.original_year, v.isbn,
	v.volume_number, s.id, 'Commentary', 'monograph', 'english',
	'reference', true, false, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('The Pastoral Epistles', 'A Commentary on the Greek Text', 'Grand Rapids, MI', 1992, NULL::int, '9780802823953', NULL::text, 'NIGTC')
) AS v(title, subtitle, publisher_location, year, original_year, isbn, volume_number, series_abbr)
JOIN public.series s ON s.abbreviation = v.series_abbr AND s.deleted_at IS NULL
JOIN public.publishers pub ON pub.canonical_name = 'Eerdmans' AND pub.deleted_at IS NULL AND pub.merged_into_id IS NULL
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.title = v.title AND b.series_id = s.id
);

-- Book author
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, 'author', 0
FROM (VALUES
	('The Pastoral Epistles', 'NIGTC')
) AS v(title, series_abbr)
JOIN public.series s ON s.abbreviation = v.series_abbr AND s.deleted_at IS NULL
JOIN public.books b ON b.deleted_at IS NULL AND b.title = v.title AND b.series_id = s.id
JOIN public.people p ON p.deleted_at IS NULL AND p.merged_into_id IS NULL
	AND p.first_name = 'George' AND p.middle_name = 'W.' AND p.last_name = 'Knight' AND p.suffix = 'III'
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_authors ba
	WHERE ba.book_id = b.id AND ba.person_id = p.id
);

-- Bible coverage: 1 Timothy, 2 Timothy, Titus
INSERT INTO public.book_bible_coverage (book_id, bible_book, created_by)
SELECT b.id, v.bible_book, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('The Pastoral Epistles', 'NIGTC', '1 Timothy'),
	('The Pastoral Epistles', 'NIGTC', '2 Timothy'),
	('The Pastoral Epistles', 'NIGTC', 'Titus')
) AS v(title, series_abbr, bible_book)
JOIN public.series s ON s.abbreviation = v.series_abbr AND s.deleted_at IS NULL
JOIN public.books b ON b.deleted_at IS NULL AND b.title = v.title AND b.series_id = s.id
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_bible_coverage c
	WHERE c.book_id = b.id AND c.bible_book = v.bible_book
);
