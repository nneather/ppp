-- library_muller_prrd_vols_1_2_4: shelf add (research + owner confirm, decision 379)
-- Richard A. Muller, Post-Reformation Reformed Dogmatics, 2nd ed. (Baker Academic, Grand Rapids, MI, 2003)
-- Vol. 1 Prolegomena to Theology (orig. 1987); Vol. 2 Holy Scripture (orig. 1993); Vol. 4 The Triunity of God.
-- Vol. 3 intentionally not added (owner: only vols. 1, 2, 4).
-- New series "Post-Reformation Reformed Dogmatics (Muller)" (PRRD), include_in_citation = false.
-- books.total_volumes = 4 matches the sibling multi-volume dogmatics series (Bavinck RD).
-- Idempotent by natural keys. DML only.

INSERT INTO public.series (name, abbreviation, include_in_citation, created_by)
SELECT 'Post-Reformation Reformed Dogmatics (Muller)', 'PRRD', false, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (
	SELECT 1 FROM public.series s
	WHERE s.deleted_at IS NULL
		AND (s.abbreviation = 'PRRD' OR s.name = 'Post-Reformation Reformed Dogmatics (Muller)')
);

INSERT INTO public.books (
	title, subtitle, publisher, publisher_id, publisher_location, year, original_year, edition, isbn,
	series_id, volume_number, total_volumes, page_count,
	genre, work_type, language, reading_status, owned, needs_review, created_by
)
SELECT
	'Post-Reformation Reformed Dogmatics', v.subtitle, 'Baker Academic', '6cf4d7ef-9825-4f40-8821-ac0f6f56fcbc'::uuid,
	'Grand Rapids, MI', 2003, v.original_year, '2nd ed.', v.isbn,
	s.id, v.volume_number, 4, v.page_count,
	'Historical Theology', 'monograph', 'english', 'unread', true, false,
	'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('1', 'Prolegomena to Theology', 1987, '9780801026171', 464),
	('2', 'Holy Scripture: The Cognitive Foundation of Theology', 1993, '9780801026164', 544),
	('4', 'The Triunity of God', NULL::int, '9780801022951', 560)
) AS v(volume_number, subtitle, original_year, isbn, page_count)
JOIN public.series s ON s.abbreviation = 'PRRD' AND s.deleted_at IS NULL
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.deleted_at IS NULL
		AND (
			(b.title = 'Post-Reformation Reformed Dogmatics' AND b.series_id = s.id AND b.volume_number = v.volume_number)
			OR b.isbn = v.isbn
		)
);

INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, 'author', 0
FROM public.series s
JOIN public.books b ON b.series_id = s.id AND b.deleted_at IS NULL
	AND b.title = 'Post-Reformation Reformed Dogmatics'
	AND b.volume_number IN ('1', '2', '4')
JOIN public.people p ON p.id = '98e6f5ef-00e7-43a5-b0c9-71d8db43fd4e'::uuid
	AND p.deleted_at IS NULL AND p.merged_into_id IS NULL
WHERE s.abbreviation = 'PRRD' AND s.deleted_at IS NULL
	AND NOT EXISTS (
		SELECT 1 FROM public.book_authors ba
		WHERE ba.book_id = b.id AND ba.person_id = p.id
	);
