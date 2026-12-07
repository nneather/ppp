-- library_treasury_david_and_fahrenheit (2026-12-03)
-- 1. The Treasury of David: convert the three existing rows into the Hendrickson
--    3-volume 2016 set (owner title-page photo of vol 1; printed 2016; no ISBN
--    visible). Vol 2–3 Psalm ranges from the Hendrickson 3-vol edition.
--    ISBN left null (2016 printing not verified to a set ISBN). Idempotent.
-- 2. Fahrenheit 451 (kept Simon & Schuster row, two copies): printing year 2013,
--    original year 1953. ISBN left as null (2013 hardcover and paperback both exist).
-- DML only. No hard deletes.

-- 1. Treasury of David. Vol 1 is the row already linked to Hendrickson.
UPDATE public.books SET
	subtitle = 'Psalms 1–57',
	publisher = 'Hendrickson',
	publisher_id = '7a6522d0-e634-42c6-83a7-7cd674832a21'::uuid,
	publisher_location = 'Peabody, MA',
	year = 2016,
	original_year = 1869,
	isbn = NULL,
	volume_number = '1',
	total_volumes = 3,
	genre = 'Commentary',
	reading_status = 'reference',
	needs_review = false,
	needs_review_note = NULL,
	updated_at = now()
WHERE id = 'de2a577b-a69a-4fa8-be09-4735dbd24562'::uuid
	AND deleted_at IS NULL
	AND title = 'The Treasury of David'
	AND year = 1881;

UPDATE public.books SET
	subtitle = 'Psalms 58–110',
	publisher = 'Hendrickson',
	publisher_id = '7a6522d0-e634-42c6-83a7-7cd674832a21'::uuid,
	publisher_location = 'Peabody, MA',
	year = 2016,
	original_year = 1869,
	isbn = NULL,
	volume_number = '2',
	total_volumes = 3,
	genre = 'Commentary',
	reading_status = 'reference',
	needs_review = false,
	needs_review_note = NULL,
	updated_at = now()
WHERE id = 'bbed8783-0c7f-4ce3-9676-3aa0e46a44a4'::uuid
	AND deleted_at IS NULL
	AND title = 'The Treasury of David'
	AND year = 1881
	AND isbn IS NULL
	AND publisher = 'MacDonald Pub. Co.';

UPDATE public.books SET
	subtitle = 'Psalms 111–150',
	publisher = 'Hendrickson',
	publisher_id = '7a6522d0-e634-42c6-83a7-7cd674832a21'::uuid,
	publisher_location = 'Peabody, MA',
	year = 2016,
	original_year = 1869,
	isbn = NULL,
	volume_number = '3',
	total_volumes = 3,
	genre = 'Commentary',
	reading_status = 'reference',
	needs_review = false,
	needs_review_note = NULL,
	updated_at = now()
WHERE id = '17eee4de-43d9-43a1-815d-0eef165d7473'::uuid
	AND deleted_at IS NULL
	AND title = 'The Treasury of David'
	AND year = 1881
	AND isbn = '9780785211587'
	AND publisher = 'MacDonald Pub. Co.';

INSERT INTO public.book_bible_coverage (book_id, bible_book, created_by)
SELECT v.book_id, 'Psalms', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('de2a577b-a69a-4fa8-be09-4735dbd24562'::uuid),
	('bbed8783-0c7f-4ce3-9676-3aa0e46a44a4'::uuid),
	('17eee4de-43d9-43a1-815d-0eef165d7473'::uuid)
) AS v(book_id)
WHERE NOT EXISTS (
	SELECT 1 FROM public.book_bible_coverage c
	WHERE c.book_id = v.book_id AND c.bible_book = 'Psalms'
);

-- 2. Fahrenheit 451: 2013 Simon & Schuster printing of the 1953 novel.
UPDATE public.books SET
	year = 2013,
	original_year = 1953,
	updated_at = now()
WHERE id = '4509b9f3-5f3c-4adc-a1b3-66457cd74506'::uuid
	AND deleted_at IS NULL
	AND title = 'Fahrenheit 451'
	AND year = 1953
	AND original_year IS NULL
	AND copy_count = 2;
