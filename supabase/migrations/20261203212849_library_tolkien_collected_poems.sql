-- library_tolkien_collected_poems: three-volume US boxed set of
-- The Collected Poems of J. R. R. Tolkien, ed. Christina Scull and
-- Wayne G. Hammond. William Morrow, New York, NY, 2024.
-- Owner confirm 2026-12-03 (1a / 2a).
-- Idempotent by natural keys (title + volume_number, series_id null).
-- Hosted push only. DML-only.
--
-- One row per volume, like Bavinck Reformed Dogmatics: shared title,
-- date-span subtitle, volume_number 1-3, total_volumes 3. No series
-- (same shape as Alter's Hebrew Bible). Boxed-set ISBN 9780063422711
-- on volume 1 only; volumes 2-3 have no separate ISBN. No coverage
-- or set-member rows. Genre Poetry. Tolkien is reused as author;
-- Scull and Hammond are new editor rows.

-- ---------------------------------------------------------------------------
-- New people. Reused as-is: J. R. R. Tolkien (first_name is the initials).
-- ---------------------------------------------------------------------------
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT v.first_name, v.middle_name, v.last_name, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Christina', NULL::text, 'Scull'),
	('Wayne', 'G.', 'Hammond')
) AS v(first_name, middle_name, last_name)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL
		AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
		AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
		AND p.last_name = v.last_name
);

-- ---------------------------------------------------------------------------
-- Three volume rows. William Morrow is not in the publishers registry,
-- so publisher_id stays null (free text), same as other HarperCollins rows.
-- ---------------------------------------------------------------------------
INSERT INTO public.books (
	title, subtitle, publisher, publisher_id, publisher_location,
	year, original_year, isbn, volume_number, total_volumes, series_id,
	genre, work_type, language, reading_status, needs_review, created_by
)
SELECT
	v.title, v.subtitle, v.publisher, pub.id, v.publisher_location,
	v.year, v.original_year, v.isbn, v.volume_number, v.total_volumes, NULL,
	'Poetry', 'monograph', 'english', 'unread', false,
	'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('The Collected Poems of J. R. R. Tolkien', '1910–1919',
		'William Morrow', 'New York, NY', 2024, NULL::int, '9780063422711', '1', 3),
	('The Collected Poems of J. R. R. Tolkien', '1919–1931',
		'William Morrow', 'New York, NY', 2024, NULL::int, NULL::text, '2', 3),
	('The Collected Poems of J. R. R. Tolkien', '1931–1967',
		'William Morrow', 'New York, NY', 2024, NULL::int, NULL::text, '3', 3)
) AS v(
	title, subtitle, publisher, publisher_location,
	year, original_year, isbn, volume_number, total_volumes
)
LEFT JOIN public.publishers pub
	ON pub.canonical_name = v.publisher AND pub.deleted_at IS NULL
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.deleted_at IS NULL
		AND b.title = v.title
		AND b.series_id IS NULL
		AND b.volume_number IS NOT DISTINCT FROM v.volume_number
);

-- ---------------------------------------------------------------------------
-- Authors and editors. Same people on each volume.
-- ---------------------------------------------------------------------------
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, v.role, v.sort_order
FROM (VALUES
	('1', 'J. R. R.', NULL::text, 'Tolkien', 'author', 0),
	('1', 'Christina', NULL::text, 'Scull', 'editor', 1),
	('1', 'Wayne', 'G.', 'Hammond', 'editor', 2),
	('2', 'J. R. R.', NULL::text, 'Tolkien', 'author', 0),
	('2', 'Christina', NULL::text, 'Scull', 'editor', 1),
	('2', 'Wayne', 'G.', 'Hammond', 'editor', 2),
	('3', 'J. R. R.', NULL::text, 'Tolkien', 'author', 0),
	('3', 'Christina', NULL::text, 'Scull', 'editor', 1),
	('3', 'Wayne', 'G.', 'Hammond', 'editor', 2)
) AS v(volume_number, first_name, middle_name, last_name, role, sort_order)
JOIN public.books b
	ON b.title = 'The Collected Poems of J. R. R. Tolkien'
	AND b.series_id IS NULL
	AND b.volume_number IS NOT DISTINCT FROM v.volume_number
	AND b.deleted_at IS NULL
JOIN public.people p
	ON p.deleted_at IS NULL
	AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
	AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
	AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_authors ba
	WHERE ba.book_id = b.id AND ba.person_id = p.id
);
