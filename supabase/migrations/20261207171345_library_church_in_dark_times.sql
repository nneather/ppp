-- library_church_in_dark_times: Mike Cosper, The Church in Dark Times
-- (paperback). Brazos Press, Grand Rapids, MI, 2024.
-- Owner confirm 2026-12-07 (1a / 2b).
-- Idempotent by natural keys. Hosted push only. DML-only.
--
-- Standalone monograph, genre Christian Living (to match Cosper's
-- Land of My Sojourn). Existing Mike Cosper person reused; no new
-- series or set-member rows. Paperback ISBN 9781587435737.

-- ---------------------------------------------------------------------------
-- Book. Brazos Press is already in the publishers registry.
-- ---------------------------------------------------------------------------
INSERT INTO public.books (
	title, subtitle, publisher, publisher_id, publisher_location,
	year, original_year, isbn,
	genre, work_type, language, reading_status, needs_review, created_by
)
SELECT
	v.title, v.subtitle, v.publisher, pub.id, v.publisher_location,
	v.year, v.original_year, v.isbn,
	'Christian Living', 'monograph', 'english', 'unread', false,
	'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	(
		'The Church in Dark Times',
		'Understanding and Resisting the Evil That Seduced the Evangelical Movement',
		'Brazos Press',
		'Grand Rapids, MI',
		2024,
		NULL::int,
		'9781587435737'
	)
) AS v(title, subtitle, publisher, publisher_location, year, original_year, isbn)
LEFT JOIN public.publishers pub
	ON pub.canonical_name = v.publisher AND pub.deleted_at IS NULL
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.deleted_at IS NULL
		AND b.title = v.title
		AND b.series_id IS NULL
);

-- ---------------------------------------------------------------------------
-- Author. Reuse existing Mike Cosper (no middle name).
-- ---------------------------------------------------------------------------
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, 'author', 0
FROM public.books b
JOIN public.people p
	ON p.deleted_at IS NULL
	AND p.first_name = 'Mike'
	AND p.middle_name IS NULL
	AND p.last_name = 'Cosper'
WHERE b.deleted_at IS NULL
	AND b.title = 'The Church in Dark Times'
	AND b.series_id IS NULL
	AND NOT EXISTS (
		SELECT 1 FROM public.book_authors ba
		WHERE ba.book_id = b.id AND ba.person_id = p.id
	);
