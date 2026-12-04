-- library_penguin_classics (2026-12-03)
-- Owner: these shelf copies are Penguin Classics (Salesman: Classics/Modern Classics).
-- Update existing unique rows only. No new book rows. Publisher free text
-- 'Penguin Classics' (no registry row; matches Either/Or and Essays and Aphorisms).
-- Location left null like those siblings, except Dead Sea Scrolls already London.
-- Year/ISBN only when the edition is unique and already on the row, or uniquely
-- identifiable. George Herbert: The Complete Poetry has no matching row.
-- Idempotent DML only.

INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT 'Alan H.', NULL, 'Sommerstein', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (SELECT 1 FROM public.people p WHERE p.deleted_at IS NULL AND p.first_name = 'Alan H.' AND p.middle_name IS NULL AND p.last_name = 'Sommerstein');
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT 'Alastair', NULL, 'Hannay', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (SELECT 1 FROM public.people p WHERE p.deleted_at IS NULL AND p.first_name = 'Alastair' AND p.middle_name IS NULL AND p.last_name = 'Hannay');
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT 'J. M.', NULL, 'Cohen', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (SELECT 1 FROM public.people p WHERE p.deleted_at IS NULL AND p.first_name = 'J. M.' AND p.middle_name IS NULL AND p.last_name = 'Cohen');
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT 'Gerald E.', NULL, 'Bevan', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (SELECT 1 FROM public.people p WHERE p.deleted_at IS NULL AND p.first_name = 'Gerald E.' AND p.middle_name IS NULL AND p.last_name = 'Bevan');

UPDATE public.books SET
	publisher = 'Penguin Classics',
	publisher_id = NULL,
	updated_at = now()
WHERE deleted_at IS NULL
	AND id IN (
		'72e8a88d-a2d4-489b-8275-684c7959806d'::uuid, -- Lysistrata and Other Plays
		'47b610ca-d9fc-4c8f-90d4-4a1d9f1a46f7'::uuid, -- Pride and Prejudice
		'52b6d73a-db0c-44e7-83dd-16c05a9a4da9'::uuid, -- A Tale of Two Cities
		'81421d0e-02d2-495c-a02b-c94fa1f8ff9d'::uuid, -- The Conquest of New Spain
		'32b44127-d8bc-4c46-90d5-badb4ff42ea0'::uuid, -- Either/Or (already this imprint)
		'a212c97f-54f8-44b5-b69b-791d8550966a'::uuid, -- The Crucible
		'1993daa1-7a20-4ad4-a167-cd1d6f7f5d25'::uuid, -- Death of a Salesman
		'90fd319e-6ff0-432b-b674-90817330f90b'::uuid, -- Essays and Aphorisms (already this imprint)
		'17ef6203-9cd9-4eea-a572-4709ef6d7808'::uuid, -- Democracy in America and Two Essays on America
		'bdab4316-a922-49d9-862d-0ec4ab42444d'::uuid  -- The Complete Dead Sea Scrolls in English
	)
	AND publisher IS DISTINCT FROM 'Penguin Classics';

-- Unique, already-identified or uniquely identifiable editions.
UPDATE public.books SET isbn = '9780140441239', updated_at = now()
WHERE id = '81421d0e-02d2-495c-a02b-c94fa1f8ff9d'::uuid AND deleted_at IS NULL AND title = 'The Conquest of New Spain' AND isbn IS DISTINCT FROM '9780140441239';
UPDATE public.books SET year = 2003, updated_at = now()
WHERE id = '17ef6203-9cd9-4eea-a572-4709ef6d7808'::uuid AND deleted_at IS NULL AND title = 'Democracy in America and Two Essays on America' AND isbn = '9780140447606' AND year IS DISTINCT FROM 2003;

INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT v.book_id, p.id, 'translator', 1
FROM (VALUES
	('72e8a88d-a2d4-489b-8275-684c7959806d'::uuid, 'Alan H.', 'Sommerstein'),
	('32b44127-d8bc-4c46-90d5-badb4ff42ea0'::uuid, 'Alastair', 'Hannay'),
	('81421d0e-02d2-495c-a02b-c94fa1f8ff9d'::uuid, 'J. M.', 'Cohen'),
	('17ef6203-9cd9-4eea-a572-4709ef6d7808'::uuid, 'Gerald E.', 'Bevan')
) AS v(book_id, first_name, last_name)
JOIN public.people p ON p.deleted_at IS NULL AND p.first_name = v.first_name AND p.middle_name IS NULL AND p.last_name = v.last_name
WHERE NOT EXISTS (SELECT 1 FROM public.book_authors ba WHERE ba.book_id = v.book_id AND ba.person_id = p.id AND ba.role = 'translator');
