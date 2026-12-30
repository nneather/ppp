-- library_dec30_anchor_tobit: Carey A. Moore, Tobit (Anchor Bible 40A) (decision 383)
-- Parker confirmed 2026-12-30: "Tobit is Doubleday hardback". Six other books remain held.
-- Existing series AB and existing person reused. Idempotent by natural keys. DML only.

-- Series book
-- Doubleday has no publishers registry entry, as on the existing Doubleday Anchor Bible rows.
INSERT INTO public.books (
	title, subtitle, publisher, publisher_id, publisher_location, year, original_year, isbn,
	volume_number, series_id, genre, work_type, language,
	reading_status, owned, needs_review, created_by
)
SELECT
	v.title, v.subtitle, v.publisher, pub.id, v.publisher_location, v.year, v.original_year, v.isbn,
	v.volume_number, s.id, v.genre, v.work_type, 'english',
	v.reading_status, true, false, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Tobit', 'A New Translation with Introduction and Commentary', 'Doubleday', 'New York', 1996, NULL::int, '9780385189132', '40A', 'AB', 'Commentary', 'monograph', 'reference')
) AS v(title, subtitle, publisher, publisher_location, year, original_year, isbn, volume_number, series_abbr, genre, work_type, reading_status)
JOIN public.series s ON s.abbreviation = v.series_abbr AND s.deleted_at IS NULL
LEFT JOIN LATERAL (
	SELECT p.id FROM public.publishers p
	WHERE p.canonical_name = v.publisher AND p.deleted_at IS NULL AND p.merged_into_id IS NULL
	ORDER BY p.created_at LIMIT 1
) pub ON true
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.deleted_at IS NULL
		AND (
			b.isbn = v.isbn
			OR (b.title = v.title AND b.series_id IS NOT DISTINCT FROM s.id)
		)
);

-- Book author
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, v.role, v.sort_order
FROM (VALUES
	('Tobit', '9780385189132', 'Carey', 'A.', 'Moore', 'author', 0)
) AS v(book_title, isbn, first_name, middle_name, last_name, role, sort_order)
JOIN public.books b ON b.deleted_at IS NULL AND b.isbn = v.isbn AND b.title = v.book_title
JOIN public.people p ON p.deleted_at IS NULL AND p.merged_into_id IS NULL
	AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
	AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
	AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_authors ba
	WHERE ba.book_id = b.id AND ba.person_id = p.id
);

-- No Bible coverage: Apocrypha volume, like the other Anchor Bible Apocrypha volumes.

-- Study set: Apocrypha studies. Members have no ordering column; the app sorts them by title.
INSERT INTO public.resource_set_members (set_id, book_id, kind, bibliographical, created_by)
SELECT rs.id, b.id, 'include', true, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Tobit', 'AB', '9780385189132')
) AS v(title, series_abbr, isbn)
LEFT JOIN public.series s ON s.abbreviation = v.series_abbr AND s.deleted_at IS NULL
JOIN public.books b ON b.title = v.title
	AND b.series_id IS NOT DISTINCT FROM s.id
	AND (v.isbn IS NULL OR b.isbn = v.isbn)
	AND b.deleted_at IS NULL AND b.owned
	AND b.created_by = 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
JOIN public.resource_sets rs ON rs.slug = 'apocrypha-studies' AND rs.deleted_at IS NULL
WHERE NOT EXISTS (
	SELECT 1 FROM public.resource_set_members m
	WHERE m.set_id = rs.id AND m.book_id = b.id AND m.deleted_at IS NULL
);
