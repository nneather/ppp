-- library_zanchi_bower_larger_catechism: shelf add (research + owner confirm, decision 378)
-- Zanchi, Confession of the Christian Religion, trans. O'Banion (RHB 2025; orig. 1585)
-- Bower, The Larger Catechism (RHB 2010; standalone like his Confession of Faith row)
-- Idempotent by natural keys. DML only.

INSERT INTO public.people (first_name, middle_name, last_name, aliases, created_by)
SELECT v.first_name, v.middle_name, v.last_name, v.aliases, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Girolamo', NULL, 'Zanchi', ARRAY['Jerome Zanchi', 'Hieronymus Zanchius']::text[]),
	('Patrick', 'J.', 'O''Banion', '{}'::text[])
) AS v(first_name, middle_name, last_name, aliases)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL
		AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
		AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
		AND p.last_name = v.last_name
);

INSERT INTO public.books (
	title, publisher, publisher_id, publisher_location, year, original_year, isbn,
	genre, work_type, language, reading_status, needs_review, created_by
)
SELECT
	v.title, 'Reformation Heritage Books', '97a8412b-85e5-4be8-ab62-8fcfb59be7fe'::uuid, 'Grand Rapids, MI',
	v.year, v.original_year, v.isbn,
	'Historical Theology', 'monograph', 'english', 'unread', false,
	'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Confession of the Christian Religion', 2025, 1585, '9798886861402'),
	('The Larger Catechism', 2010, NULL::int, '9781601780850')
) AS v(title, year, original_year, isbn)
WHERE NOT EXISTS (
	SELECT 1 FROM public.books b
	WHERE b.deleted_at IS NULL AND b.title = v.title AND b.series_id IS NULL
);

INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, v.role, v.sort_order
FROM (VALUES
	('Confession of the Christian Religion', 'Girolamo', NULL, 'Zanchi', 'author', 0),
	('Confession of the Christian Religion', 'Patrick', 'J.', 'O''Banion', 'translator', 1),
	('The Larger Catechism', 'John', 'R.', 'Bower', 'author', 0)
) AS v(title, first_name, middle_name, last_name, role, sort_order)
JOIN public.books b ON b.title = v.title AND b.series_id IS NULL AND b.deleted_at IS NULL
JOIN public.people p ON p.deleted_at IS NULL AND p.merged_into_id IS NULL
	AND COALESCE(p.first_name, '') = COALESCE(v.first_name, '')
	AND COALESCE(p.middle_name, '') = COALESCE(v.middle_name, '')
	AND p.last_name = v.last_name
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_authors ba
	WHERE ba.book_id = b.id AND ba.person_id = p.id AND ba.role = v.role
);
