-- library_dec3_shelf_batch: five paperbacks. Jones Knowing Sin, Wellum
-- The Person of Christ (new SSST series), Trueman Grace Alone (new Five
-- Solas Series), DeGroat Healing What's Within, Miller Beyond Authority
-- and Submission. Shepherd How Did They Read the Prophets? already in
-- library; skipped, subtitle left unchanged.
-- Owner confirm 2026-12-03 (1a / 2b / 3a / 4a / 5a).
-- Idempotent by natural keys. Hosted push only. DML-only.
--
-- SSST is set up like SSBT: include_in_citation false, no volume numbers.
-- FSS follows the same citation flag. No coverage or set-member rows.
-- The Person of Christ is not added to the Systematic Theology set (2b).

-- ---------------------------------------------------------------------------
-- Series. SSST mirrors SSBT. FSS is The Five Solas Series.
-- ---------------------------------------------------------------------------
INSERT INTO public.series (name, abbreviation, include_in_citation, created_by)
SELECT v.name, v.abbreviation, false, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Short Studies in Systematic Theology', 'SSST'),
	('The Five Solas Series', 'FSS')
) AS v(name, abbreviation)
WHERE NOT EXISTS (
	SELECT 1 FROM public.series s
	WHERE s.deleted_at IS NULL AND s.abbreviation = v.abbreviation
);

-- ---------------------------------------------------------------------------
-- New people. Reused as-is: Carl Trueman (no middle name), Chuck DeGroat.
-- ---------------------------------------------------------------------------
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT v.first_name, v.middle_name, v.last_name, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Mark', NULL::text, 'Jones'),
	('Stephen', 'J.', 'Wellum'),
	('Rachel', 'Green', 'Miller')
) AS v(first_name, middle_name, last_name)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL
		AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
		AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
		AND p.last_name = v.last_name
);

-- ---------------------------------------------------------------------------
-- Books. Wellum and Trueman are series volumes; the rest are standalone.
-- Subtitles are stored separately (library practice after the audit split).
-- ---------------------------------------------------------------------------
INSERT INTO public.books (
	title, subtitle, publisher, publisher_id, publisher_location,
	year, original_year, isbn, series_id,
	genre, work_type, language, reading_status, needs_review, created_by
)
SELECT
	v.title, v.subtitle, v.publisher, pub.id, v.publisher_location,
	v.year, v.original_year, v.isbn, s.id,
	v.genre, 'monograph', 'english', 'unread', false,
	'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Knowing Sin', 'Seeing a Neglected Doctrine Through the Eyes of the Puritans',
		'Moody Publishers', 'Chicago, IL', 2022, NULL::int, '9780802425195', NULL::text,
		'Christian Living'),
	('The Person of Christ', 'An Introduction',
		'Crossway', 'Wheaton, IL', 2021, NULL::int, '9781433569432', 'SSST',
		'Systematic Theology'),
	('Grace Alone', 'Salvation as a Gift of God',
		'Zondervan Academic', 'Grand Rapids, MI', 2017, NULL::int, '9780310515760', 'FSS',
		'Historical Theology'),
	('Healing What''s Within', 'Coming Home to Yourself—and to God—When You''re Wounded, Weary, and Wandering',
		'Tyndale House Publishers', 'Carol Stream, IL', 2024, NULL::int, '9781496483140', NULL::text,
		'Christian Living'),
	('Beyond Authority and Submission', 'Women and Men in Marriage, Church, and Society',
		'P&R Publishing', 'Phillipsburg, NJ', 2019, NULL::int, '9781629956114', NULL::text,
		'Applied Theology')
) AS v(
	title, subtitle, publisher, publisher_location,
	year, original_year, isbn, series_abbr, genre
)
LEFT JOIN public.series s ON s.abbreviation = v.series_abbr AND s.deleted_at IS NULL
LEFT JOIN public.publishers pub
	ON pub.canonical_name = v.publisher AND pub.deleted_at IS NULL
WHERE (v.series_abbr IS NULL OR s.id IS NOT NULL)
	AND NOT EXISTS (
		SELECT 1 FROM public.books b
		WHERE b.deleted_at IS NULL
			AND b.title = v.title
			AND b.series_id IS NOT DISTINCT FROM s.id
	);

-- ---------------------------------------------------------------------------
-- Book authors.
-- ---------------------------------------------------------------------------
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, 'author', 0
FROM (VALUES
	('Knowing Sin', NULL::text, 'Mark', NULL::text, 'Jones'),
	('The Person of Christ', 'SSST', 'Stephen', 'J.', 'Wellum'),
	('Grace Alone', 'FSS', 'Carl', NULL::text, 'Trueman'),
	('Healing What''s Within', NULL::text, 'Chuck', NULL::text, 'DeGroat'),
	('Beyond Authority and Submission', NULL::text, 'Rachel', 'Green', 'Miller')
) AS v(title, series_abbr, first_name, middle_name, last_name)
LEFT JOIN public.series s ON s.abbreviation = v.series_abbr AND s.deleted_at IS NULL
JOIN public.books b
	ON b.title = v.title AND b.series_id IS NOT DISTINCT FROM s.id AND b.deleted_at IS NULL
JOIN public.people p
	ON p.deleted_at IS NULL
	AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
	AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
	AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_authors ba
	WHERE ba.book_id = b.id AND ba.person_id = p.id
);
