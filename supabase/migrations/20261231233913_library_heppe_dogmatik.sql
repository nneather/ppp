-- library_heppe_dogmatik: Heinrich Heppe, Die Dogmatik der evangelisch-reformierten Kirche (decision 416)
-- 1935 Bizer edition, added from a photo of the title page.
-- Idempotent by natural keys. DML only.

-- People
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT v.first_name, v.middle_name, v.last_name, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Heinrich', NULL::text, 'Heppe'),
	('Ernst', NULL::text, 'Bizer')
) AS v(first_name, middle_name, last_name)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL
		AND lower(COALESCE(p.first_name, '')) = lower(v.first_name)
		AND lower(COALESCE(p.middle_name, '')) = lower(COALESCE(v.middle_name, ''))
		AND lower(p.last_name) = lower(v.last_name)
);

-- Standalone book. No ISBN (1935 print). No matching publishers registry row.
INSERT INTO public.books (
	title, subtitle, publisher, publisher_id, publisher_location, year, original_year, isbn,
	volume_number, series_id, genre, work_type, language,
	reading_status, owned, needs_review, created_by
)
SELECT
	v.title, NULL::text, v.publisher, NULL::uuid, v.publisher_location, v.year, v.original_year, NULL::text,
	NULL::text, NULL::uuid, 'Systematic Theology', 'monograph', 'german',
	'unread', true, false, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Die Dogmatik der evangelisch-reformierten Kirche', 'Buchhandlung des Erziehungsvereins', 'Neukirchen', 1935, 1861)
) AS v(title, publisher, publisher_location, year, original_year)
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.deleted_at IS NULL
		AND b.title = v.title
		AND b.series_id IS NULL
);

-- Author and editor
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, v.role, v.sort_order
FROM (VALUES
	('Die Dogmatik der evangelisch-reformierten Kirche', 1935, 'Heinrich', 'Heppe', 'author', 0),
	('Die Dogmatik der evangelisch-reformierten Kirche', 1935, 'Ernst', 'Bizer', 'editor', 1)
) AS v(book_title, year, first_name, last_name, role, sort_order)
JOIN public.books b ON b.deleted_at IS NULL AND b.title = v.book_title
	AND b.year = v.year AND b.series_id IS NULL AND b.language = 'german'
JOIN public.people p ON p.deleted_at IS NULL AND p.merged_into_id IS NULL
	AND p.first_name = v.first_name AND p.middle_name IS NULL AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_authors ba
	WHERE ba.book_id = b.id AND ba.person_id = p.id
);
