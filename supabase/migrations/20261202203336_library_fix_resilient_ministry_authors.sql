-- library_fix_resilient_ministry_authors: split the garbled person
-- 'Bob | Tasha Chapmam | Burns' into Bob Burns and Tasha D. Chapman, and give
-- Resilient Ministry (IVP) and The Politics of Ministry (IVP 2019) their full
-- title-page byline: Bob Burns, Tasha D. Chapman, Donald C. Guthrie.
-- Owner confirm 2026-12-02. Idempotent. DML-only. No hard deletes.
--
-- The garbled row keeps its id and becomes Bob Burns. Robert W. Burns (created
-- in 336 for his All for Jesus essay) is the same man, so he is merged into
-- Bob Burns the way library_merge_people does it: repoint links, then
-- merged_into_id + deleted_at. Donald Guthrie gains his middle initial.
-- books.author_display refreshes through the people and book_authors
-- list-denorm triggers.

-- 1. Garbled row -> Bob Burns.
UPDATE public.people
SET first_name = 'Bob', middle_name = NULL, last_name = 'Burns',
	aliases = ARRAY['Robert W. Burns'], updated_at = now()
WHERE id = 'b8724204-c492-4d46-9514-10deafa77194'::uuid
	AND deleted_at IS NULL
	AND middle_name = 'Tasha Chapmam';

-- 2. Tasha D. Chapman.
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT 'Tasha', 'D.', 'Chapman', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL
		AND p.first_name = 'Tasha' AND p.middle_name = 'D.' AND p.last_name = 'Chapman'
);

-- 3. Donald Guthrie -> Donald C. Guthrie (same Covenant Seminary author).
UPDATE public.people
SET middle_name = 'C.', updated_at = now()
WHERE id = 'ea942d4e-3a36-49cf-9acb-b0219050ae48'::uuid
	AND deleted_at IS NULL
	AND middle_name IS NULL;

-- 4. Merge Robert W. Burns into Bob Burns.
DELETE FROM public.essay_authors ea
USING public.essay_authors ec
WHERE ea.person_id = '2a0d9e84-3a1f-4e97-a7bd-69a5a5ec483b'::uuid
	AND ec.essay_id = ea.essay_id
	AND ec.person_id = 'b8724204-c492-4d46-9514-10deafa77194'::uuid;

UPDATE public.essay_authors
SET person_id = 'b8724204-c492-4d46-9514-10deafa77194'::uuid
WHERE person_id = '2a0d9e84-3a1f-4e97-a7bd-69a5a5ec483b'::uuid;

DELETE FROM public.book_authors ba
USING public.book_authors bc
WHERE ba.person_id = '2a0d9e84-3a1f-4e97-a7bd-69a5a5ec483b'::uuid
	AND bc.book_id = ba.book_id
	AND bc.role = ba.role
	AND bc.person_id = 'b8724204-c492-4d46-9514-10deafa77194'::uuid;

UPDATE public.book_authors
SET person_id = 'b8724204-c492-4d46-9514-10deafa77194'::uuid
WHERE person_id = '2a0d9e84-3a1f-4e97-a7bd-69a5a5ec483b'::uuid;

UPDATE public.people
SET merged_into_id = 'b8724204-c492-4d46-9514-10deafa77194'::uuid,
	deleted_at = now()
WHERE id = '2a0d9e84-3a1f-4e97-a7bd-69a5a5ec483b'::uuid
	AND deleted_at IS NULL;

-- 5. Byline on both books: Burns 0, Chapman 1, Guthrie 2, all author.
UPDATE public.book_authors ba
SET sort_order = v.sort_order
FROM (VALUES
	('b8724204-c492-4d46-9514-10deafa77194'::uuid, 0),
	('ea942d4e-3a36-49cf-9acb-b0219050ae48'::uuid, 2)
) AS v(person_id, sort_order)
WHERE ba.person_id = v.person_id
	AND ba.role = 'author'
	AND ba.book_id IN (
		'726cbd5b-1096-4b61-849d-8d4cfdd605ea'::uuid,
		'29c7eca7-b388-4ac6-8a04-5839300b4c99'::uuid
	)
	AND ba.sort_order IS DISTINCT FROM v.sort_order;

INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, p.id, 'author', 1
FROM public.books b
JOIN public.people p
	ON p.deleted_at IS NULL
	AND p.first_name = 'Tasha' AND p.middle_name = 'D.' AND p.last_name = 'Chapman'
WHERE b.id IN (
		'726cbd5b-1096-4b61-849d-8d4cfdd605ea'::uuid,
		'29c7eca7-b388-4ac6-8a04-5839300b4c99'::uuid
	)
	AND b.deleted_at IS NULL
	AND NOT EXISTS (
		SELECT 1 FROM public.book_authors ba
		WHERE ba.book_id = b.id AND ba.person_id = p.id
	);
