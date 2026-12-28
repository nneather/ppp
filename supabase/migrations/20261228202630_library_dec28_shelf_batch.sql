-- library_dec28_shelf_batch: shelf add (research + owner confirm, decision 380)
-- Swanson, New Testament Greek Manuscripts: 1 Corinthians (NTGM 7, William Carey International University Press 2003)
-- Balz & Schneider (eds), Exegetical Dictionary of the New Testament, Vols. 1-3 (EDNT, Eerdmans 1990/1991/1993, hardcover)
-- Chadwick, Augustine of Hippo: A Life (Oxford University Press 2010 paperback; orig. 2009)
-- Ince, Hope Ain't a Hustle (IVP 2024)
-- Ryan & Kaiser, Best of Classic Card Games (Callisto 2022)
-- New series "New Testament Greek Manuscripts" (NTGM): title is the volume title '1 Corinthians',
--   include_in_citation = true (default), total_volumes null, so citations read "1 Corinthians ... NTGM 7".
-- New series "Exegetical Dictionary of the New Testament" (EDNT), include_in_citation = false (like TDNT, NIDNTTE);
--   title = series name, total_volumes = 3.
-- William Carey International University Press and Callisto have no publishers registry row; publisher_id left null
--   (no new registry rows mid-batch).
-- Idempotent by natural keys. DML only.

-- Series
INSERT INTO public.series (name, abbreviation, include_in_citation, created_by)
SELECT v.name, v.abbreviation, v.include_in_citation, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('New Testament Greek Manuscripts', 'NTGM', true),
	('Exegetical Dictionary of the New Testament', 'EDNT', false)
) AS v(name, abbreviation, include_in_citation)
WHERE NOT EXISTS (
	SELECT 1 FROM public.series s
	WHERE s.deleted_at IS NULL
		AND (s.abbreviation = v.abbreviation OR s.name = v.name)
);

-- People (Irwyn L. Ince Jr. already exists: f0126718-9ea1-4bbf-9aa2-2b46d5993c29)
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT v.first_name, v.middle_name, v.last_name, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Reuben', 'J.', 'Swanson'),
	('Horst', NULL, 'Balz'),
	('Gerhard', NULL, 'Schneider'),
	('Henry', NULL, 'Chadwick'),
	('Ash', NULL, 'Ryan'),
	('C. S.', NULL, 'Kaiser')
) AS v(first_name, middle_name, last_name)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL
		AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
		AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
		AND p.last_name = v.last_name
);

-- Series book: NTGM 7, Swanson 1 Corinthians
INSERT INTO public.books (
	title, publisher, publisher_location, year, isbn,
	series_id, volume_number,
	genre, work_type, language, reading_status, owned, needs_review, created_by
)
SELECT
	'1 Corinthians', 'William Carey International University Press', 'Pasadena, CA', 2003, '9780865850729',
	s.id, '7',
	'Greek Language Tools', 'monograph', 'english', 'reference', true, false,
	'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM public.series s
WHERE s.abbreviation = 'NTGM' AND s.deleted_at IS NULL
	AND NOT EXISTS (
		SELECT 1 FROM public.books b
		WHERE b.deleted_at IS NULL
			AND (
				(b.title = '1 Corinthians' AND b.series_id = s.id)
				OR b.isbn = '9780865850729'
			)
	);

-- Series books: EDNT Vols. 1-3 (guard on title + series + volume_number, plus live ISBN)
INSERT INTO public.books (
	title, publisher, publisher_id, publisher_location, year, isbn,
	series_id, volume_number, total_volumes,
	genre, work_type, language, reading_status, owned, needs_review, created_by
)
SELECT
	'Exegetical Dictionary of the New Testament', 'Eerdmans', '3dcc4901-0a14-4dca-ac12-9588508a4529'::uuid,
	'Grand Rapids, MI', v.year, v.isbn,
	s.id, v.volume_number, 3,
	'Biblical Reference', 'reference_work', 'english', 'reference', true, false,
	'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('1', 1990, '9780802824097'),
	('2', 1991, '9780802824103'),
	('3', 1993, '9780802824110')
) AS v(volume_number, year, isbn)
JOIN public.series s ON s.abbreviation = 'EDNT' AND s.deleted_at IS NULL
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.deleted_at IS NULL
		AND (
			(b.title = 'Exegetical Dictionary of the New Testament' AND b.series_id = s.id AND b.volume_number = v.volume_number)
			OR b.isbn = v.isbn
		)
);

-- Standalone books
INSERT INTO public.books (
	title, subtitle, publisher, publisher_id, publisher_location, year, original_year, isbn,
	genre, work_type, language, reading_status, owned, needs_review, created_by
)
SELECT
	v.title, v.subtitle, v.publisher, v.publisher_id, v.publisher_location, v.year, v.original_year, v.isbn,
	v.genre, 'monograph', 'english', 'unread', true, false,
	'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Augustine of Hippo', 'A Life', 'Oxford University Press', '2d99214c-4b11-4ec1-ac8f-b2fd1e4b73f2'::uuid, 'Oxford', 2010, 2009, '9780199588060', 'Biography'),
	('Hope Ain''t a Hustle', 'Persevering by Faith in a Wearying World—Wisdom from the Book of Hebrews', 'IVP', 'bf68550c-374e-4d74-a3ab-25989755a357'::uuid, 'Downers Grove, IL', 2024, NULL::int, '9781514005743', 'Applied Theology'),
	('Best of Classic Card Games', 'A Rule and Play Reference for Your Favorite Games', 'Callisto', NULL::uuid, 'Emeryville, CA', 2022, NULL::int, '9781638786528', 'Hobbies')
) AS v(title, subtitle, publisher, publisher_id, publisher_location, year, original_year, isbn, genre)
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.deleted_at IS NULL
		AND ((b.title = v.title AND b.series_id IS NULL) OR b.isbn = v.isbn)
);

-- Contributors: series books
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, 'editor', v.sort_order
FROM (VALUES
	('NTGM', '1 Corinthians', '7', 'Reuben', 'J.', 'Swanson', 0),
	('EDNT', 'Exegetical Dictionary of the New Testament', '1', 'Horst', NULL, 'Balz', 0),
	('EDNT', 'Exegetical Dictionary of the New Testament', '1', 'Gerhard', NULL, 'Schneider', 1),
	('EDNT', 'Exegetical Dictionary of the New Testament', '2', 'Horst', NULL, 'Balz', 0),
	('EDNT', 'Exegetical Dictionary of the New Testament', '2', 'Gerhard', NULL, 'Schneider', 1),
	('EDNT', 'Exegetical Dictionary of the New Testament', '3', 'Horst', NULL, 'Balz', 0),
	('EDNT', 'Exegetical Dictionary of the New Testament', '3', 'Gerhard', NULL, 'Schneider', 1)
) AS v(series_abbr, title, volume_number, first_name, middle_name, last_name, sort_order)
JOIN public.series s ON s.abbreviation = v.series_abbr AND s.deleted_at IS NULL
JOIN public.books b ON b.series_id = s.id AND b.deleted_at IS NULL
	AND b.title = v.title AND b.volume_number = v.volume_number
JOIN public.people p ON p.deleted_at IS NULL AND p.merged_into_id IS NULL
	AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
	AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
	AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_authors ba
	WHERE ba.book_id = b.id AND ba.person_id = p.id
);

-- Contributors: standalone books
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, 'author', v.sort_order
FROM (VALUES
	('Augustine of Hippo', 'Henry', NULL, 'Chadwick', 0),
	('Hope Ain''t a Hustle', 'Irwyn', 'L.', 'Ince Jr.', 0),
	('Best of Classic Card Games', 'Ash', NULL, 'Ryan', 0),
	('Best of Classic Card Games', 'C. S.', NULL, 'Kaiser', 1)
) AS v(title, first_name, middle_name, last_name, sort_order)
JOIN public.books b ON b.title = v.title AND b.series_id IS NULL AND b.deleted_at IS NULL
JOIN public.people p ON p.deleted_at IS NULL AND p.merged_into_id IS NULL
	AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
	AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
	AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_authors ba
	WHERE ba.book_id = b.id AND ba.person_id = p.id
);
