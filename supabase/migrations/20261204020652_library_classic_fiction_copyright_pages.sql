-- library_classic_fiction_copyright_pages (2026-12-03)
-- Owner copyright-page answers for the first classic-fiction group.
-- Robinson Crusoe, Animal Farm, and Brave New World had no answer and are
-- not touched. Heart of Darkness (Bedford/St. Martin's 2011) is a second
-- copy, added as a new row; the B&N Classics volume is left alone.
-- ISBN only where a single edition is certain (none of these, including the
-- 2011 Heart of Darkness, which has a Bedford US ISBN and a Palgrave UK ISBN).
-- Idempotent, guarded on old values. DML only.

-- Oliver Twist: Book-of-the-Month Club, 1997. original_year 1838 already set.
UPDATE public.books SET
	publisher = 'Book-of-the-Month Club',
	publisher_id = NULL,
	publisher_location = NULL,
	year = 1997,
	isbn = NULL,
	needs_review = false,
	needs_review_note = NULL,
	updated_at = now()
WHERE id = '8402b538-3427-405d-92cc-aa6ce9e3f3f4'::uuid
	AND deleted_at IS NULL
	AND title = 'Oliver Twist'
	AND (publisher IS DISTINCT FROM 'Book-of-the-Month Club' OR year IS DISTINCT FROM 1997);

-- Great Expectations: Barnes & Noble, 2018 (not the earlier Classics series).
-- 1861 is the original year.
UPDATE public.books SET
	publisher = 'Barnes & Noble',
	publisher_id = NULL,
	publisher_location = NULL,
	year = 2018,
	original_year = COALESCE(original_year, 1861),
	isbn = NULL,
	updated_at = now()
WHERE id = 'f305e93f-3a04-4901-8813-03bc2c17825c'::uuid
	AND deleted_at IS NULL
	AND title = 'Great Expectations'
	AND (publisher IS DISTINCT FROM 'Barnes & Noble' OR year IS DISTINCT FROM 2018);

-- David Copperfield: Oxford University Press / Oxford World's Classics, 1991.
-- 1800 was a bad import year; original publication is 1850.
UPDATE public.books SET
	publisher = 'Oxford University Press',
	publisher_id = '2d99214c-4b11-4ec1-ac8f-b2fd1e4b73f2'::uuid,
	publisher_location = 'Oxford',
	series_id = '9f8d964b-1599-40f1-be0b-4325397abc74'::uuid,
	year = 1991,
	original_year = COALESCE(original_year, 1850),
	isbn = NULL,
	updated_at = now()
WHERE id = 'f403df28-05c8-4bae-a221-380793adde05'::uuid
	AND deleted_at IS NULL
	AND title = 'David Copperfield'
	AND (publisher IS DISTINCT FROM 'Oxford University Press' OR year IS DISTINCT FROM 1991);

-- Ben-Hur: Harper & Brothers, Wallace Memorial Edition. Year given as 1908
-- but the owner was unsure; catalogs also say ca. 1910. Flag for review.
-- original_year 1880 already set. Pre-ISBN; clear the modern reprint ISBN.
UPDATE public.books SET
	title = 'Ben-Hur',
	publisher = 'Harper & Brothers',
	publisher_id = NULL,
	publisher_location = 'New York',
	edition = 'Wallace Memorial Edition',
	year = 1908,
	isbn = NULL,
	needs_review = true,
	needs_review_note = 'Wallace Memorial Edition year given as 1908 but not certain; catalogs also give ca. 1910',
	updated_at = now()
WHERE id = '900c3f83-3d33-4739-bfe8-496dce3f4237'::uuid
	AND deleted_at IS NULL
	AND title = 'Ben Hur'
	AND (publisher IS DISTINCT FROM 'Harper & Brothers' OR edition IS DISTINCT FROM 'Wallace Memorial Edition');

-- The Great Gatsby: Simon & Schuster, 2004. original_year 1925 already set.
-- Publisher left as Simon & Schuster with no city, matching sibling S&S rows
-- (including Fahrenheit 451). ISBN not set (the well-known 2004 trade
-- paperback is a Scribner imprint).
UPDATE public.books SET
	publisher = 'Simon & Schuster',
	publisher_id = NULL,
	publisher_location = NULL,
	year = 2004,
	isbn = NULL,
	needs_review = false,
	needs_review_note = NULL,
	updated_at = now()
WHERE id = '595d0743-f117-4337-8c6d-1339479c985d'::uuid
	AND deleted_at IS NULL
	AND title = 'The Great Gatsby'
	AND (publisher IS DISTINCT FROM 'Simon & Schuster' OR year IS DISTINCT FROM 2004);

-- Frankenstein: Bantam Classics, 2003. 1818 is the original year.
UPDATE public.books SET
	publisher = 'Bantam Classics',
	publisher_id = NULL,
	publisher_location = NULL,
	year = 2003,
	original_year = COALESCE(original_year, 1818),
	isbn = NULL,
	updated_at = now()
WHERE id = '856bf242-c9c5-4ff1-8b16-ef637904b191'::uuid
	AND deleted_at IS NULL
	AND title = 'Frankenstein'
	AND (publisher IS DISTINCT FROM 'Bantam Classics' OR year IS DISTINCT FROM 2003);

-- Heart of Darkness: new Bedford/St. Martin's 2011 row (3rd ed., Case Studies
-- in Contemporary Criticism, ed. Ross C. Murfin). Same Joseph Conrad person.
-- ISBN left null: the US Bedford ISBN is 9780312457532; Palgrave issued the
-- same 2011 edition outside North America as 9780230333451.
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT 'Ross C.', NULL, 'Murfin', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL AND p.first_name = 'Ross C.' AND p.middle_name IS NULL AND p.last_name = 'Murfin'
);

INSERT INTO public.books (
	title, publisher, publisher_location, year, original_year, edition,
	genre, work_type, language, reading_status, owned, needs_review, created_by
)
SELECT
	'Heart of Darkness',
	'Bedford/St. Martin''s',
	'Boston',
	2011,
	1899,
	'Third edition',
	'Literature',
	'monograph',
	'english',
	'unread',
	true,
	false,
	'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.deleted_at IS NULL
		AND b.title = 'Heart of Darkness'
		AND b.publisher = 'Bedford/St. Martin''s'
		AND b.year = 2011
);

INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, v.role, v.sort_order
FROM public.books b
JOIN (VALUES
	('Joseph', NULL::text, 'Conrad', 'author', 1),
	('Ross C.', NULL::text, 'Murfin', 'editor', 2)
) AS v(first_name, middle_name, last_name, role, sort_order) ON TRUE
JOIN public.people p
	ON p.deleted_at IS NULL
	AND p.first_name = v.first_name
	AND p.middle_name IS NOT DISTINCT FROM v.middle_name
	AND p.last_name = v.last_name
WHERE b.deleted_at IS NULL
	AND b.title = 'Heart of Darkness'
	AND b.publisher = 'Bedford/St. Martin''s'
	AND b.year = 2011
	AND NOT EXISTS (
		SELECT 1 FROM public.book_authors ba
		WHERE ba.book_id = b.id AND ba.person_id = p.id AND ba.role = v.role
	);
