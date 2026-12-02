-- library_audit_batch1_high_confidence: first batch from the 2026-12-02 library
-- audit (/workspace/ppp-notes/library-audit-2026-12-02.md, high confidence only).
-- Owner confirm 2026-12-02. Idempotent: every UPDATE is guarded on the old value,
-- inserts are NOT EXISTS. DML-only. No hard deletes of people or books; merged or
-- unused people get merged_into_id / deleted_at like library_merge_people.
-- books.author_display refreshes through the people / book_authors triggers.

-- 1. Split rows that held several people. First person keeps the row id.
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT v.f, v.m, v.l, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Albert', NULL::text, 'Debrunner'),
	('Michael', NULL::text, 'Graham'),
	('Richard', NULL::text, 'Boyatzis'),
	('Cathy', NULL::text, 'Birkenstein'),
	('Russel', NULL::text, 'Durst'),
	('Laura', 'J.', 'Panning Davies'),
	('Gary', 'R.', 'Corwin')
) AS v(f, m, l)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL
		AND COALESCE(p.first_name, '') = COALESCE(v.f, '')
		AND COALESCE(p.middle_name, '') = COALESCE(v.m, '')
		AND p.last_name = v.l
);

-- Friedrich Blass
UPDATE public.book_authors SET sort_order = sort_order + 1
WHERE book_id = 'ace602ae-1314-4190-9f6b-b711573b7fca'::uuid AND sort_order >= 2
	AND EXISTS (SELECT 1 FROM public.people p WHERE p.id = 'cc730e1f-98e8-4293-954b-f99fad48c1ac'::uuid AND p.middle_name = 'Albert Debrunner');
UPDATE public.people SET first_name = 'Friedrich', middle_name = NULL, last_name = 'Blass', updated_at = now()
WHERE id = 'cc730e1f-98e8-4293-954b-f99fad48c1ac'::uuid AND deleted_at IS NULL AND middle_name = 'Albert Debrunner';
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT 'ace602ae-1314-4190-9f6b-b711573b7fca'::uuid, p.id, 'author', 2
FROM public.people p
WHERE p.deleted_at IS NULL AND p.first_name = 'Albert' AND COALESCE(p.middle_name, '') = '' AND p.last_name = 'Debrunner'
	AND NOT EXISTS (SELECT 1 FROM public.book_authors ba WHERE ba.book_id = 'ace602ae-1314-4190-9f6b-b711573b7fca'::uuid AND ba.person_id = p.id);

-- Jim Davis
UPDATE public.book_authors SET sort_order = sort_order + 1
WHERE book_id = '23319396-0685-4a57-bf79-86e3f06487e7'::uuid AND sort_order >= 2
	AND EXISTS (SELECT 1 FROM public.people p WHERE p.id = '29c2348b-8921-4234-8618-6e32795c76e7'::uuid AND p.middle_name = 'Michael Graham');
UPDATE public.people SET first_name = 'Jim', middle_name = NULL, last_name = 'Davis', updated_at = now()
WHERE id = '29c2348b-8921-4234-8618-6e32795c76e7'::uuid AND deleted_at IS NULL AND middle_name = 'Michael Graham';
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT '23319396-0685-4a57-bf79-86e3f06487e7'::uuid, p.id, 'author', 2
FROM public.people p
WHERE p.deleted_at IS NULL AND p.first_name = 'Michael' AND COALESCE(p.middle_name, '') = '' AND p.last_name = 'Graham'
	AND NOT EXISTS (SELECT 1 FROM public.book_authors ba WHERE ba.book_id = '23319396-0685-4a57-bf79-86e3f06487e7'::uuid AND ba.person_id = p.id);

-- Daniel Goleman
UPDATE public.book_authors SET sort_order = sort_order + 1
WHERE book_id = 'c8982ab4-26fc-4b77-8c7b-0664345e232f'::uuid AND sort_order >= 2
	AND EXISTS (SELECT 1 FROM public.people p WHERE p.id = 'b6bbd670-9593-4a46-9b82-8710a0b92648'::uuid AND p.middle_name = 'Richard Boyatzis');
UPDATE public.people SET first_name = 'Daniel', middle_name = NULL, last_name = 'Goleman', updated_at = now()
WHERE id = 'b6bbd670-9593-4a46-9b82-8710a0b92648'::uuid AND deleted_at IS NULL AND middle_name = 'Richard Boyatzis';
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT 'c8982ab4-26fc-4b77-8c7b-0664345e232f'::uuid, p.id, 'author', 2
FROM public.people p
WHERE p.deleted_at IS NULL AND p.first_name = 'Richard' AND COALESCE(p.middle_name, '') = '' AND p.last_name = 'Boyatzis'
	AND NOT EXISTS (SELECT 1 FROM public.book_authors ba WHERE ba.book_id = 'c8982ab4-26fc-4b77-8c7b-0664345e232f'::uuid AND ba.person_id = p.id);

-- Gerald Graff
UPDATE public.book_authors SET sort_order = sort_order + 3
WHERE book_id = '0f2c3efe-f13c-41ea-bf58-cacf41ffe667'::uuid AND sort_order >= 2
	AND EXISTS (SELECT 1 FROM public.people p WHERE p.id = 'bee2e043-490b-4452-9494-ce9e30d4273b'::uuid AND p.middle_name = 'Cathy Birkenstein Russel Durst Laura J. Panning Davies');
UPDATE public.people SET first_name = 'Gerald', middle_name = NULL, last_name = 'Graff', updated_at = now()
WHERE id = 'bee2e043-490b-4452-9494-ce9e30d4273b'::uuid AND deleted_at IS NULL AND middle_name = 'Cathy Birkenstein Russel Durst Laura J. Panning Davies';
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT '0f2c3efe-f13c-41ea-bf58-cacf41ffe667'::uuid, p.id, 'author', 2
FROM public.people p
WHERE p.deleted_at IS NULL AND p.first_name = 'Cathy' AND COALESCE(p.middle_name, '') = '' AND p.last_name = 'Birkenstein'
	AND NOT EXISTS (SELECT 1 FROM public.book_authors ba WHERE ba.book_id = '0f2c3efe-f13c-41ea-bf58-cacf41ffe667'::uuid AND ba.person_id = p.id);
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT '0f2c3efe-f13c-41ea-bf58-cacf41ffe667'::uuid, p.id, 'author', 3
FROM public.people p
WHERE p.deleted_at IS NULL AND p.first_name = 'Russel' AND COALESCE(p.middle_name, '') = '' AND p.last_name = 'Durst'
	AND NOT EXISTS (SELECT 1 FROM public.book_authors ba WHERE ba.book_id = '0f2c3efe-f13c-41ea-bf58-cacf41ffe667'::uuid AND ba.person_id = p.id);
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT '0f2c3efe-f13c-41ea-bf58-cacf41ffe667'::uuid, p.id, 'author', 4
FROM public.people p
WHERE p.deleted_at IS NULL AND p.first_name = 'Laura' AND COALESCE(p.middle_name, '') = 'J.' AND p.last_name = 'Panning Davies'
	AND NOT EXISTS (SELECT 1 FROM public.book_authors ba WHERE ba.book_id = '0f2c3efe-f13c-41ea-bf58-cacf41ffe667'::uuid AND ba.person_id = p.id);

-- A. Scott Moreau
UPDATE public.book_authors SET sort_order = sort_order + 1
WHERE book_id = '55546c9b-b5ee-4a40-a712-aaa9b65728d9'::uuid AND sort_order >= 2
	AND EXISTS (SELECT 1 FROM public.people p WHERE p.id = 'f8f92355-3aa1-41af-a715-50f8ff38fbcf'::uuid AND p.middle_name = 'Scott Gary R. Corwin');
UPDATE public.people SET first_name = 'A. Scott', middle_name = NULL, last_name = 'Moreau', updated_at = now()
WHERE id = 'f8f92355-3aa1-41af-a715-50f8ff38fbcf'::uuid AND deleted_at IS NULL AND middle_name = 'Scott Gary R. Corwin';
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT '55546c9b-b5ee-4a40-a712-aaa9b65728d9'::uuid, p.id, 'author', 2
FROM public.people p
WHERE p.deleted_at IS NULL AND p.first_name = 'Gary' AND COALESCE(p.middle_name, '') = 'R.' AND p.last_name = 'Corwin'
	AND NOT EXISTS (SELECT 1 FROM public.book_authors ba WHERE ba.book_id = '55546c9b-b5ee-4a40-a712-aaa9b65728d9'::uuid AND ba.person_id = p.id);

-- Iain Provan
UPDATE public.book_authors SET sort_order = sort_order + 1
WHERE book_id = '4f3bb8ef-32ea-459c-8858-32718a21ea09'::uuid AND sort_order >= 2
	AND EXISTS (SELECT 1 FROM public.people p WHERE p.id = 'f77f6415-abaf-484e-b276-57bf69b840a3'::uuid AND p.middle_name = 'V. Philips Long');
UPDATE public.people SET first_name = 'Iain', middle_name = NULL, last_name = 'Provan', updated_at = now()
WHERE id = 'f77f6415-abaf-484e-b276-57bf69b840a3'::uuid AND deleted_at IS NULL AND middle_name = 'V. Philips Long';
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT '4f3bb8ef-32ea-459c-8858-32718a21ea09'::uuid, p.id, 'author', 2
FROM public.people p
WHERE p.deleted_at IS NULL AND p.first_name = 'V.' AND COALESCE(p.middle_name, '') = 'Philips' AND p.last_name = 'Long'
	AND NOT EXISTS (SELECT 1 FROM public.book_authors ba WHERE ba.book_id = '4f3bb8ef-32ea-459c-8858-32718a21ea09'::uuid AND ba.person_id = p.id);

-- 2. Name typos. Two have a clean twin already and are merged into it.
UPDATE public.people SET first_name = 'Patrick', middle_name = NULL, last_name = 'Süskind', updated_at = now()
WHERE id = '92540260-4869-4104-8eea-193434783fd3'::uuid AND deleted_at IS NULL AND first_name = 'Patrick' AND middle_name IS NULL AND last_name = 'Südskind';
UPDATE public.people SET first_name = 'Friedrich', middle_name = NULL, last_name = 'Schiller', updated_at = now()
WHERE id = 'feb91c5f-cf9f-4d4c-9ba6-b08cae0398f8'::uuid AND deleted_at IS NULL AND first_name = 'Friederich' AND middle_name IS NULL AND last_name = 'Schiller';
UPDATE public.people SET first_name = 'Friedrich', middle_name = NULL, last_name = 'Ranke', updated_at = now()
WHERE id = '1367e91b-5f70-41cd-a48c-414cea9c243f'::uuid AND deleted_at IS NULL AND first_name = 'Friederich' AND middle_name IS NULL AND last_name = 'Ranke';
UPDATE public.people SET first_name = 'Stephen', middle_name = NULL, last_name = 'Greenblatt', updated_at = now()
WHERE id = '26f39d63-c363-48dd-a56a-f03f4191aa45'::uuid AND deleted_at IS NULL AND first_name = 'Stephen' AND middle_name IS NULL AND last_name = 'Greenblat';
UPDATE public.people SET first_name = 'Alexandre', middle_name = NULL, last_name = 'Dumas', updated_at = now()
WHERE id = 'cf0d613a-f0f9-4a5b-adb4-8a57a4a36a09'::uuid AND deleted_at IS NULL AND first_name = 'Alexander' AND middle_name IS NULL AND last_name = 'Dumas';
UPDATE public.people SET first_name = 'Bessel', middle_name = NULL, last_name = 'van der Kolk', updated_at = now()
WHERE id = '5a85f7f1-453a-4e4b-916d-3f662452ab32'::uuid AND deleted_at IS NULL AND first_name = 'Bessel' AND middle_name = 'M.D.' AND last_name = 'Van der Kolk';

-- 3. Initials: multi-initial middles into first name (Weima precedent); space run-together initials.
UPDATE public.people SET first_name = 'J. R. R.', middle_name = NULL, last_name = 'Tolkien', updated_at = now()
WHERE id = '4c39b35e-ea56-47fc-ba62-617ac524cc64'::uuid AND deleted_at IS NULL AND first_name = 'J.' AND middle_name = 'R. R.' AND last_name = 'Tolkien';
UPDATE public.people SET first_name = 'Christopher J. H.', middle_name = NULL, last_name = 'Wright', updated_at = now()
WHERE id = 'f0b36250-fda1-4faa-a896-8ad9c64a7a08'::uuid AND deleted_at IS NULL AND first_name = 'Christopher' AND middle_name = 'J. H.' AND last_name = 'Wright';
UPDATE public.people SET first_name = 'Henri J. M.', middle_name = NULL, last_name = 'Nouwen', updated_at = now()
WHERE id = 'f785fe00-07b2-49a7-b0aa-ce1bdd98115e'::uuid AND deleted_at IS NULL AND first_name = 'Henri' AND middle_name = 'J. M.' AND last_name = 'Nouwen';
UPDATE public.people SET first_name = 'H. G. M.', middle_name = NULL, last_name = 'Williamson', updated_at = now()
WHERE id = '7cce4ab4-a866-47ac-9472-700214433a13'::uuid AND deleted_at IS NULL AND first_name = 'H.' AND middle_name = 'G. M.' AND last_name = 'Williamson';
UPDATE public.people SET first_name = 'M. L. W.', middle_name = NULL, last_name = 'Laistner', updated_at = now()
WHERE id = '6a7263d9-d07e-4f64-a9d6-145577013644'::uuid AND deleted_at IS NULL AND first_name = 'M.' AND middle_name = 'L. W.' AND last_name = 'Laistner';
UPDATE public.people SET first_name = 'D. C. M.', middle_name = NULL, last_name = 'Zorn', updated_at = now()
WHERE id = '362b4b52-e740-47a0-a1ca-5e20f4554289'::uuid AND deleted_at IS NULL AND first_name = 'D.' AND middle_name = 'C. M.' AND last_name = 'Zorn';
UPDATE public.people SET first_name = 'R. C.', middle_name = NULL, last_name = 'Sproul', updated_at = now()
WHERE id = 'b85e862e-108f-4ed8-b848-81f4e606c20d'::uuid AND deleted_at IS NULL AND first_name = 'R.C.' AND middle_name IS NULL AND last_name = 'Sproul';
UPDATE public.people SET first_name = 'B. B.', middle_name = NULL, last_name = 'Warfield', updated_at = now()
WHERE id = 'b8f6f4ce-482f-4eb1-9d17-769cb871229f'::uuid AND deleted_at IS NULL AND first_name = 'B.B.' AND middle_name IS NULL AND last_name = 'Warfield';
UPDATE public.people SET first_name = 'E. W.', middle_name = NULL, last_name = 'Hengstenberg', updated_at = now()
WHERE id = '4c057d59-8224-4bd6-9744-f117ce33b382'::uuid AND deleted_at IS NULL AND first_name = 'E.W.' AND middle_name IS NULL AND last_name = 'Hengstenberg';

-- 4. Organisation authors stored as one name (UTSA precedent).
UPDATE public.people SET first_name = NULL, middle_name = NULL, last_name = 'Presbyterian Church in America', updated_at = now()
WHERE id = '0e92fd11-bfcf-4607-b049-427e63c7af99'::uuid AND deleted_at IS NULL AND first_name = 'Presbyterian' AND middle_name = 'Church in' AND last_name = 'America';
UPDATE public.people SET first_name = NULL, middle_name = NULL, last_name = 'New American Standard Bible', updated_at = now()
WHERE id = '43230ab2-ed93-4b60-acd6-6fdd3e2b4586'::uuid AND deleted_at IS NULL AND first_name = 'New' AND middle_name = 'American Standard' AND last_name = 'Bible';
UPDATE public.people SET first_name = NULL, middle_name = NULL, last_name = 'Fellowship of Christian Athletes', updated_at = now()
WHERE id = 'eff4ab40-d0d5-421b-baec-130c40981c54'::uuid AND deleted_at IS NULL AND first_name = 'Fellowship' AND middle_name = 'of Christian' AND last_name = 'Athletes';
UPDATE public.people SET first_name = NULL, middle_name = NULL, last_name = 'Reformed Presbyterian Church Evangelical Synod', updated_at = now()
WHERE id = 'dbbbfbfd-15eb-4019-b04b-832604dffa43'::uuid AND deleted_at IS NULL AND first_name = 'Reformed' AND middle_name = 'Presbyterian Church Evangelical' AND last_name = 'Synod';
UPDATE public.people SET first_name = NULL, middle_name = NULL, last_name = 'Evang. Synode von Nord-Amerika', updated_at = now()
WHERE id = 'ce554c34-046f-45fa-ba59-c180e6bad190'::uuid AND deleted_at IS NULL AND first_name = 'Evang.' AND middle_name = 'Synode von' AND last_name = 'Nord-Amerika';
UPDATE public.people SET first_name = NULL, middle_name = NULL, last_name = 'Deutsche Evangelischen Synode von Nord-Amerika', updated_at = now()
WHERE id = '11ff5e43-6d4d-4c3b-80fa-9f4238fc35c5'::uuid AND deleted_at IS NULL AND first_name = 'Deutsche' AND middle_name = 'Evangelischen Synode von' AND last_name = 'Nord-Amerika';
UPDATE public.people SET first_name = NULL, middle_name = NULL, last_name = 'Bundeskonferenz der deutschen Baptisten-Gemeinden von Nord-Amerika', updated_at = now()
WHERE id = '87994022-26ab-4c2d-b32d-81a9d3457bb2'::uuid AND deleted_at IS NULL AND first_name = 'Bundeskonferenz' AND middle_name = 'der deutschen Baptisten-Gemeinden von' AND last_name = 'Nord-Amerika';
UPDATE public.people SET first_name = NULL, middle_name = NULL, last_name = 'Schlachter 2000', updated_at = now()
WHERE id = '643e3092-d947-4cec-b27d-20c9b8c522bf'::uuid AND deleted_at IS NULL AND first_name = 'Schlachter' AND middle_name IS NULL AND last_name = '2000';

-- merge Raz Bradburz -> Ray Bradbury
DELETE FROM public.book_authors ba USING public.book_authors bc
WHERE ba.person_id = '6d573ac3-55db-46a6-a4a1-58985a5a3b24'::uuid AND bc.book_id = ba.book_id AND bc.role = ba.role AND bc.person_id = 'fb62a1fd-6326-4773-8ea8-81d0cabf0686'::uuid;
UPDATE public.book_authors SET person_id = 'fb62a1fd-6326-4773-8ea8-81d0cabf0686'::uuid WHERE person_id = '6d573ac3-55db-46a6-a4a1-58985a5a3b24'::uuid;
DELETE FROM public.essay_authors ea USING public.essay_authors ec
WHERE ea.person_id = '6d573ac3-55db-46a6-a4a1-58985a5a3b24'::uuid AND ec.essay_id = ea.essay_id AND ec.person_id = 'fb62a1fd-6326-4773-8ea8-81d0cabf0686'::uuid;
UPDATE public.essay_authors SET person_id = 'fb62a1fd-6326-4773-8ea8-81d0cabf0686'::uuid WHERE person_id = '6d573ac3-55db-46a6-a4a1-58985a5a3b24'::uuid;
UPDATE public.journal_article_authors SET person_id = 'fb62a1fd-6326-4773-8ea8-81d0cabf0686'::uuid WHERE person_id = '6d573ac3-55db-46a6-a4a1-58985a5a3b24'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.journal_article_authors j2 WHERE j2.person_id = 'fb62a1fd-6326-4773-8ea8-81d0cabf0686'::uuid AND j2.article_id = journal_article_authors.article_id);
UPDATE public.people SET merged_into_id = 'fb62a1fd-6326-4773-8ea8-81d0cabf0686'::uuid, deleted_at = now()
WHERE id = '6d573ac3-55db-46a6-a4a1-58985a5a3b24'::uuid AND deleted_at IS NULL;

-- merge Friederich Nietsche -> Friedrich Nietzsche
DELETE FROM public.book_authors ba USING public.book_authors bc
WHERE ba.person_id = 'a0f1893b-3e79-450d-8109-236e36ddcae0'::uuid AND bc.book_id = ba.book_id AND bc.role = ba.role AND bc.person_id = '99504272-e63d-4828-8fb6-5983e7d9a767'::uuid;
UPDATE public.book_authors SET person_id = '99504272-e63d-4828-8fb6-5983e7d9a767'::uuid WHERE person_id = 'a0f1893b-3e79-450d-8109-236e36ddcae0'::uuid;
DELETE FROM public.essay_authors ea USING public.essay_authors ec
WHERE ea.person_id = 'a0f1893b-3e79-450d-8109-236e36ddcae0'::uuid AND ec.essay_id = ea.essay_id AND ec.person_id = '99504272-e63d-4828-8fb6-5983e7d9a767'::uuid;
UPDATE public.essay_authors SET person_id = '99504272-e63d-4828-8fb6-5983e7d9a767'::uuid WHERE person_id = 'a0f1893b-3e79-450d-8109-236e36ddcae0'::uuid;
UPDATE public.journal_article_authors SET person_id = '99504272-e63d-4828-8fb6-5983e7d9a767'::uuid WHERE person_id = 'a0f1893b-3e79-450d-8109-236e36ddcae0'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.journal_article_authors j2 WHERE j2.person_id = '99504272-e63d-4828-8fb6-5983e7d9a767'::uuid AND j2.article_id = journal_article_authors.article_id);
UPDATE public.people SET merged_into_id = '99504272-e63d-4828-8fb6-5983e7d9a767'::uuid, deleted_at = now()
WHERE id = 'a0f1893b-3e79-450d-8109-236e36ddcae0'::uuid AND deleted_at IS NULL;

-- 5. Soft-delete unused people (no book, essay or article links, nothing merged into them).
UPDATE public.people p SET deleted_at = now()
WHERE p.deleted_at IS NULL AND p.id IN (
	'6405268c-4756-4a95-b850-2647294634b3'::uuid,
	'a2bb9007-4668-4d3f-aa83-d1b6d49dc3ca'::uuid,
	'e8b3f781-3307-4f84-8918-c33a9f1e715d'::uuid,
	'55581868-eadc-4848-a42b-c94b666dc58f'::uuid,
	'563869b1-f5bc-4ea5-93fd-d9f02435a474'::uuid,
	'6a8b8beb-0d61-46ef-8b8a-59832dd0fe60'::uuid,
	'912c53f9-dfa9-4e68-8f8e-301a216255e2'::uuid,
	'be7072dc-e866-4317-b53f-8d9bab028b5c'::uuid,
	'ae9df024-d00e-4844-98ef-cc776cea171f'::uuid,
	'23e332fd-6fb7-4bf1-b06f-66e1b7764be8'::uuid,
	'fee050b8-1f2e-42fd-becb-6bf41d6d2a52'::uuid,
	'19609532-5c7b-4b95-8c6d-81a4ef1e0c79'::uuid
)
	AND NOT EXISTS (SELECT 1 FROM public.book_authors ba WHERE ba.person_id = p.id)
	AND NOT EXISTS (SELECT 1 FROM public.essay_authors ea WHERE ea.person_id = p.id)
	AND NOT EXISTS (SELECT 1 FROM public.journal_article_authors j WHERE j.person_id = p.id)
	AND NOT EXISTS (SELECT 1 FROM public.people m WHERE m.merged_into_id = p.id);

-- 6. Titles: typos, inverted articles, and catalog sentence case.
UPDATE public.books SET title = 'Spurgeon''s Sermons, Volumes 7–8', updated_at = now()
WHERE id = '0a8a6efe-f951-411a-ab64-72fc3fd93b69'::uuid AND deleted_at IS NULL AND title = 'Spurgeon''s Sermon''s Volumes 7-8' AND subtitle IS NULL;
UPDATE public.books SET title = 'Spurgeon''s Sermons, Volumes 1–2', updated_at = now()
WHERE id = '13a35f39-65a9-4c17-937b-5b1fd1a9d09d'::uuid AND deleted_at IS NULL AND title = 'Spurgeon''s Sermon''s Volumes 1-2' AND subtitle IS NULL;
UPDATE public.books SET title = 'Spurgeon''s Sermons, Volumes 3–4', updated_at = now()
WHERE id = '424beef2-180a-476c-8b94-e4809452204e'::uuid AND deleted_at IS NULL AND title = 'Spurgeon''s Sermon''s Volumes 3-4' AND subtitle IS NULL;
UPDATE public.books SET title = 'Spurgeon''s Sermons, Volumes 9–10', updated_at = now()
WHERE id = '8ec16faf-40d5-4129-9a68-fb0949d7a06d'::uuid AND deleted_at IS NULL AND title = 'Spurgeon''s Sermon''s Volumes 9-10' AND subtitle IS NULL;
UPDATE public.books SET title = 'Spurgeon''s Sermons, Volumes 5–6', updated_at = now()
WHERE id = 'cced626f-e6a1-4fe2-a270-e9f824742b9d'::uuid AND deleted_at IS NULL AND title = 'Spurgeon''s Sermon''s Volumes 5-6' AND subtitle IS NULL;
UPDATE public.books SET title = 'The Lays of Beleriand', updated_at = now()
WHERE id = '7cbc0faf-fff7-428f-9099-adf544a946eb'::uuid AND deleted_at IS NULL AND title = 'The Lays of Belerland' AND subtitle IS NULL;
UPDATE public.books SET title = 'The New Bible Dictionary', updated_at = now()
WHERE id = 'c789c3cb-b0c2-4200-b099-a1e6d55a01c3'::uuid AND deleted_at IS NULL AND title = 'The New Bible Dictionary,' AND subtitle IS NULL;
UPDATE public.books SET title = 'Ezra–Nehemiah', updated_at = now()
WHERE id = '1c21dbae-aaca-41fd-a4ff-5dd719867b85'::uuid AND deleted_at IS NULL AND title = 'Ezra-nehemiah' AND subtitle IS NULL;
UPDATE public.books SET title = 'Lehr- und Übungsbuch der deutschen Grammatik', updated_at = now()
WHERE id = '516c7de7-71e3-46f6-840f-4bbcd84faddc'::uuid AND deleted_at IS NULL AND title = 'Lehr- und Übungsbuch der deutschen Grammatic' AND subtitle IS NULL;
UPDATE public.books SET title = 'Fahrenheit 451', updated_at = now()
WHERE id = '5b363e79-d207-4bed-8856-636fa4eae395'::uuid AND deleted_at IS NULL AND title = 'Farenheit 451' AND subtitle IS NULL;
UPDATE public.books SET title = 'The Inner Voice of Love', subtitle = 'A Journey Through Anguish to Freedom', updated_at = now()
WHERE id = '5abab8a5-6795-443b-86ce-807f29d3ea61'::uuid AND deleted_at IS NULL AND title = 'Inner Voice of Love, The: A Journey Through Anguish to Freedom' AND subtitle IS NULL;
UPDATE public.books SET title = 'A New Concordance of the Old Testament', subtitle = 'Using the Hebrew and Aramaic Text', updated_at = now()
WHERE id = 'f5271179-6fde-45bf-b1fc-21ee75092cf2'::uuid AND deleted_at IS NULL AND title = 'New Concordance of the Old Testament, A: Using the Hebrew and Aramaic Text' AND subtitle IS NULL;
UPDATE public.books SET title = 'Silence', subtitle = 'A Novel', updated_at = now()
WHERE id = '43a11e57-4844-4688-a552-93735ab9270f'::uuid AND deleted_at IS NULL AND title = 'Silence, A Novel' AND subtitle IS NULL;
UPDATE public.books SET subtitle = 'With Seventeen Related Sermons', updated_at = now()
WHERE id = '7bd67291-fded-48a2-be1b-3e58a4a65d51'::uuid AND deleted_at IS NULL AND title = 'The Lord''s Sermon on the Mount' AND subtitle = 'with seventeen related sermons';
UPDATE public.books SET subtitle = 'Achieving Effective Shepherding in Your Church', updated_at = now()
WHERE id = '0061c987-6095-43c2-a4bc-2db03cb57c7d'::uuid AND deleted_at IS NULL AND title = 'The Shepherd Leader' AND subtitle = 'achieving effective shepherding in your church';
UPDATE public.books SET subtitle = 'With Annotations and Guided Reading by Trevin Wax', updated_at = now()
WHERE id = 'c43d4b2e-605a-42e6-8910-e9caddaa30ff'::uuid AND deleted_at IS NULL AND title = 'Orthodoxy' AND subtitle = 'with annotations and guided reading by Trevin Wax';
UPDATE public.books SET subtitle = 'Or, A Treatise of the Blessed State of the Saints in Their Enjoyment of God in Heaven', updated_at = now()
WHERE id = '7dcd9cfd-43b7-4c56-b15f-654ef53e76a4'::uuid AND deleted_at IS NULL AND title = 'The Saints Everlasting Rest' AND subtitle = 'or, a treatise of the blessed state of the saints in their enjoyment of God in heaven';
UPDATE public.books SET subtitle = 'A Play in Three Acts', updated_at = now()
WHERE id = '6ead1474-87ee-4ad1-b8f5-2075015e59e4'::uuid AND deleted_at IS NULL AND title = 'Our Town' AND subtitle = 'a play in three acts';
UPDATE public.books SET subtitle = 'An Interpretation and Application of 1 Timothy 2:9-15', updated_at = now()
WHERE id = 'ec9dd6ce-6a6f-44d7-af59-d713a4ecf2af'::uuid AND deleted_at IS NULL AND title = 'Women in the Church' AND subtitle = 'an interpretation and application of 1 Timothy 2:9-15';
UPDATE public.books SET subtitle = 'The Quenta, the Ambarkanta, and the Annals, Together with the Earliest ''Silmarillion'' and the First Map', updated_at = now()
WHERE id = '88b4df57-6954-4e34-8bb6-06ee3a1eef12'::uuid AND deleted_at IS NULL AND title = 'The Shaping of Middle-earth' AND subtitle = 'the Quenta, the Ambarkanta, and the annals, together with the earliest ''Silmarillion'' and the first map';
UPDATE public.books SET subtitle = 'The Work of the Holy Spirit Today', updated_at = now()
WHERE id = '5ffa4de7-95de-4619-a894-5ee64af6ca8f'::uuid AND deleted_at IS NULL AND title = 'Baptism & Fullness' AND subtitle = 'the work of the Holy Spirit today';
UPDATE public.books SET subtitle = 'The Call of the Jericho Road', updated_at = now()
WHERE id = '63764a7b-b723-41fa-8d74-fe615223c2d4'::uuid AND deleted_at IS NULL AND title = 'Ministries of Mercy' AND subtitle = 'the call of the Jericho road';
UPDATE public.books SET subtitle = 'Introduction, Exposition and Notes', updated_at = now()
WHERE id = '9cc8bb9a-dd72-4ecd-890b-c256e43465e2'::uuid AND deleted_at IS NULL AND title = 'The Gospel of John' AND subtitle = 'introduction, exposition and notes';
UPDATE public.books SET subtitle = 'Speeches, Letters, and Miscellaneous Writings, the Lincoln-Douglas Debates', updated_at = now()
WHERE id = '61975051-baf6-4a2d-9b79-1beeafabd26b'::uuid AND deleted_at IS NULL AND title = 'Abraham Lincoln: Speeches and Writings 1832-1858' AND subtitle = 'speeches, letters, and miscellaneous writings, the Lincoln-Douglas debates';
UPDATE public.books SET subtitle = 'An Allegorical Apology for Christianity, Reason and Romanticism', updated_at = now()
WHERE id = '13cbd958-93c2-4e69-8bba-bcc6650e7763'::uuid AND deleted_at IS NULL AND title = 'Pilgrim''s Regress' AND subtitle = 'an allegorical apology for Christianity, reason and romanticism';
UPDATE public.books SET subtitle = 'Overwhelmed by a Relentless God', updated_at = now()
WHERE id = '1b6063d9-4408-417c-8f30-3c388afa8e27'::uuid AND deleted_at IS NULL AND title = 'Crazy Love' AND subtitle = 'overwhelmed by a relentless God';
UPDATE public.books SET subtitle = 'Clerical Friendship in the Anglo-American Puritan Community, 1610-1692', updated_at = now()
WHERE id = '7d237304-e1ab-4e87-b319-9f1978d77076'::uuid AND deleted_at IS NULL AND title = 'Congregational Communion' AND subtitle = 'clerical friendship in the Anglo-American Puritan community, 1610-1692';
UPDATE public.books SET subtitle = 'A Field Guide to Reading and Writing Poems', updated_at = now()
WHERE id = '813cf140-d077-4a58-91b7-c57b27f2bb2e'::uuid AND deleted_at IS NULL AND title = 'The Discovery of Poetry' AND subtitle = 'a field guide to reading and writing poems';
UPDATE public.books SET subtitle = 'A History of the Lives, Sufferings, and Triumphant Deaths of the Early Christian and the Protestant Martyrs', updated_at = now()
WHERE id = 'd51d684a-a106-460d-9bd7-62e05b930635'::uuid AND deleted_at IS NULL AND title = 'Foxe''s Book of Martyrs' AND subtitle = 'a history of the lives, sufferings, and triumphant deaths of the early Christian and the Protestant martyrs.';
UPDATE public.books SET subtitle = 'A Preliminary Study', updated_at = now()
WHERE id = 'dd481d5d-6929-4e6a-ba39-349a60e8e4fc'::uuid AND deleted_at IS NULL AND title = 'Miracles' AND subtitle = 'a preliminary study';
UPDATE public.books SET subtitle = 'Slowing Down to Be with God', updated_at = now()
WHERE id = 'f9d63a12-3da4-45b1-91a3-52e112c36a12'::uuid AND deleted_at IS NULL AND title = 'Too Busy Not to Pray' AND subtitle = 'slowing down to be with God';
UPDATE public.books SET title = 'For a Continuing Church: The Roots of the PCA', updated_at = now()
WHERE id = 'c96f75b2-f43c-45fe-9eeb-03d86a71bed5'::uuid AND deleted_at IS NULL AND title = 'For a Continuing Church: the Roots of the PCA' AND subtitle IS NULL;
UPDATE public.books SET title = 'Land of My Sojourn: The Landscape of a Faith Lost and Found', updated_at = now()
WHERE id = 'e3372c61-5fcb-4d3e-85d3-107852ef9f4d'::uuid AND deleted_at IS NULL AND title = 'Land of my Sojourn: the Landscape of a Faith Lost and Found' AND subtitle IS NULL;
UPDATE public.books SET title = 'Fighting Fire with Fire: Community Formation in 1 Corinthians 12-14', updated_at = now()
WHERE id = '830d1ab6-fd8d-4610-9eee-bf11a47d7e8e'::uuid AND deleted_at IS NULL AND title = 'Fighting fire with fire: community formation in 1 Corinthians 12-14' AND subtitle IS NULL;
UPDATE public.books SET title = '1 Corinthians 12-14: The Use of a Text for Christian Worship', updated_at = now()
WHERE id = '42b77bf4-bf6e-4961-b943-918158a1be32'::uuid AND deleted_at IS NULL AND title = '1 Corinthians 12-14: the use of a text for Christian worship' AND subtitle IS NULL;
UPDATE public.books SET title = 'Liturgical Order and Glossolalia in 1 Corinthians 14:26c-33a', updated_at = now()
WHERE id = 'f7acdd01-c74d-40af-a220-6f694d9e2043'::uuid AND deleted_at IS NULL AND title = 'Liturgical order and glossolalia in 1 Corinthians 14:26c-33a' AND subtitle IS NULL;
UPDATE public.books SET title = 'Enjoy Your Prayer Life', updated_at = now()
WHERE id = '91014a5e-5a29-486b-b0a9-13f0bbd8f4a3'::uuid AND deleted_at IS NULL AND title = 'Enjoy your prayer life' AND subtitle IS NULL;
UPDATE public.books SET title = 'The Complete Dead Sea Scrolls in English', updated_at = now()
WHERE id = 'bdab4316-a922-49d9-862d-0ec4ab42444d'::uuid AND deleted_at IS NULL AND title = 'The complete Dead Sea scrolls in English' AND subtitle IS NULL;

-- 7. ISBN-10 to ISBN-13 (same book).
UPDATE public.books SET isbn = '9780802823168', updated_at = now() WHERE id = '08d7fcb9-9e98-4073-847c-319b52b0323b'::uuid AND deleted_at IS NULL AND isbn = '0802823165';
UPDATE public.books SET isbn = '9780570063148', updated_at = now() WHERE id = 'e64a2246-fdec-4518-98d0-0fc2d744aa0e'::uuid AND deleted_at IS NULL AND isbn = '0570063140';
UPDATE public.books SET isbn = '9780830816927', updated_at = now() WHERE id = 'bfc06479-29e9-48cc-a88e-9aafcb8cf4d8'::uuid AND deleted_at IS NULL AND isbn = '0830816925';
UPDATE public.books SET isbn = '9780385144827', updated_at = now() WHERE id = 'b11e6c21-2593-4f00-b7c8-85dc431ee21f'::uuid AND deleted_at IS NULL AND isbn = '0385144822';
UPDATE public.books SET isbn = '9780310206729', updated_at = now() WHERE id = '13e147b6-9835-418e-aeb1-7c1606edb420'::uuid AND deleted_at IS NULL AND isbn = '0310206723';
UPDATE public.books SET isbn = '9780385004268', updated_at = now() WHERE id = '060dd560-9643-4a37-8791-9087149ce40d'::uuid AND deleted_at IS NULL AND isbn = '0385004265';
UPDATE public.books SET isbn = '9780830814879', updated_at = now() WHERE id = 'b14f0a98-afc7-4f56-9513-636905e11558'::uuid AND deleted_at IS NULL AND isbn = '0830814876';
UPDATE public.books SET isbn = '9780385135177', updated_at = now() WHERE id = '343345d2-392c-48db-a6fd-aee9d2fa3c1c'::uuid AND deleted_at IS NULL AND isbn = '0385135173';
UPDATE public.books SET isbn = '9780385005159', updated_at = now() WHERE id = '690fa4a8-e632-4440-93fc-e412b3af153c'::uuid AND deleted_at IS NULL AND isbn = '0385005156';
UPDATE public.books SET isbn = '9780802821744', updated_at = now() WHERE id = 'ac4df541-c34a-486a-bee0-11a5b4a9bda1'::uuid AND deleted_at IS NULL AND isbn = '080282174X';
UPDATE public.books SET isbn = '9780805401226', updated_at = now() WHERE id = '8a791905-87f6-4fa8-b182-729c2048d293'::uuid AND deleted_at IS NULL AND isbn = '0805401229';
UPDATE public.books SET isbn = '9780385071987', updated_at = now() WHERE id = '88b84212-be40-436b-b955-fad8fff2493a'::uuid AND deleted_at IS NULL AND isbn = '0385071981';
UPDATE public.books SET isbn = '9780385144247', updated_at = now() WHERE id = '2aa8d4ed-5fdc-449d-b908-07c0392a35d9'::uuid AND deleted_at IS NULL AND isbn = '0385144245';
UPDATE public.books SET isbn = '9780849902062', updated_at = now() WHERE id = 'ceca80db-ac95-423e-b6d2-0cd6c05ac397'::uuid AND deleted_at IS NULL AND isbn = '0849902061';

-- 8. Link publisher text that matches the registry name or an alias; fill blank location from the registry default.
UPDATE public.books SET publisher_id = '866d2db7-d815-446c-a032-7681506ef696'::uuid, updated_at = now() WHERE id = 'cc884ae5-f451-4f59-914f-2987bd2fe85d'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'IVP Academic';
UPDATE public.books SET publisher_id = '0fdf43fb-a205-4474-b66c-bcdb957c5845'::uuid, updated_at = now() WHERE id = 'a8a3af81-a3af-4042-9a26-9eb01cbcd42a'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Zondervan';
UPDATE public.books SET publisher_id = '866d2db7-d815-446c-a032-7681506ef696'::uuid, updated_at = now() WHERE id = '8cbbafa2-4adf-4a0a-9a86-173c7998aa0f'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'IVP Academic';
UPDATE public.books SET publisher_id = '866d2db7-d815-446c-a032-7681506ef696'::uuid, updated_at = now() WHERE id = '8be64e84-ec5b-450f-8d1a-82ae1c908e74'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'IVP Academic';
UPDATE public.books SET publisher_id = 'c3878c57-cf3c-4298-abf7-8c5f000f7105'::uuid, updated_at = now() WHERE id = '94da1626-8977-4355-8cd9-3faf361f9efd'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Zondervan Academic';
UPDATE public.books SET publisher_id = '6cf4d7ef-9825-4f40-8821-ac0f6f56fcbc'::uuid, updated_at = now() WHERE id = '5b8d1030-3dd1-4d68-a1e5-d7896946ef68'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Baker Academic';
UPDATE public.books SET publisher_id = '3dcc4901-0a14-4dca-ac12-9588508a4529'::uuid, updated_at = now() WHERE id = '0825eff0-5ec2-4c12-9e23-cd7478ead433'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Eerdmans';
UPDATE public.books SET publisher_id = 'bf68550c-374e-4d74-a3ab-25989755a357'::uuid, updated_at = now() WHERE id = '9f174d3d-b911-46cc-8a9c-ae772f015110'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'InterVarsity Press';
UPDATE public.books SET publisher_id = 'c3878c57-cf3c-4298-abf7-8c5f000f7105'::uuid, updated_at = now() WHERE id = 'fc4077f9-326d-4423-a53a-671cce4c6d44'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Zondervan Academic';
UPDATE public.books SET publisher_id = 'bf68550c-374e-4d74-a3ab-25989755a357'::uuid, updated_at = now() WHERE id = '5c34f34b-7027-47d5-a896-940105d975d8'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'IVP';
UPDATE public.books SET publisher_id = '3dcc4901-0a14-4dca-ac12-9588508a4529'::uuid, updated_at = now() WHERE id = '8286bd53-841a-4914-8d58-38cfce3eb51a'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Eerdmans';
UPDATE public.books SET publisher_id = '866d2db7-d815-446c-a032-7681506ef696'::uuid, updated_at = now() WHERE id = 'd29c5e1e-6974-44b7-8a5f-f7ce88697095'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'IVP Academic';
UPDATE public.books SET publisher_id = '0fdf43fb-a205-4474-b66c-bcdb957c5845'::uuid, updated_at = now() WHERE id = '245a9f47-caa8-4931-abd7-f0581d61852e'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Zondervan';
UPDATE public.books SET publisher_id = '2d99214c-4b11-4ec1-ac8f-b2fd1e4b73f2'::uuid, updated_at = now() WHERE id = '0d1ae5c8-2c99-43ad-ab90-faf49e997d39'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Oxford University Press';
UPDATE public.books SET publisher_id = '2d99214c-4b11-4ec1-ac8f-b2fd1e4b73f2'::uuid, updated_at = now() WHERE id = '01ed9885-518c-4774-bd01-daeacb72e181'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Oxford University Press';
UPDATE public.books SET publisher_id = 'c759af89-5430-47a2-bc82-146003a81c5d'::uuid, updated_at = now() WHERE id = '3cd84e0a-def1-4ec8-8cdd-73e77ade4945'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Baker Book House';
UPDATE public.books SET publisher_id = '3d022cb9-609d-49e3-8201-e846fcbfc6aa'::uuid, updated_at = now() WHERE id = '814c7373-f39c-4ae4-bab1-cd8402982b94'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Westminster John Knox';
UPDATE public.books SET publisher_id = '866d2db7-d815-446c-a032-7681506ef696'::uuid, updated_at = now() WHERE id = '04054247-e9f5-4046-9cfd-7e1d9bb557af'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'IVP Academic';
UPDATE public.books SET publisher_id = '11d5ae91-3c56-41e2-a01a-4ab4bf343ce6'::uuid, updated_at = now() WHERE id = '8a22cd5e-2c75-4693-a8f5-a8d6b6b76fac'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'T&T Clark';
UPDATE public.books SET publisher_id = '6cf4d7ef-9825-4f40-8821-ac0f6f56fcbc'::uuid, updated_at = now() WHERE id = 'bcd552ee-9cd5-41af-ac57-d8cd10091ee5'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Baker Academic';
UPDATE public.books SET publisher_id = '6cf4d7ef-9825-4f40-8821-ac0f6f56fcbc'::uuid, updated_at = now() WHERE id = '6d3abfe4-0b73-4f71-ae4c-03721e1c92f9'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Baker Academic';
UPDATE public.books SET publisher_id = '6cf4d7ef-9825-4f40-8821-ac0f6f56fcbc'::uuid, updated_at = now() WHERE id = '000f8e04-c43c-4c18-91c6-7989a4a1fd6d'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Baker Academic';
UPDATE public.books SET publisher_id = '866d2db7-d815-446c-a032-7681506ef696'::uuid, updated_at = now() WHERE id = 'ffa62af1-5792-4949-9c86-890ec325ea7d'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'IVP Academic';
UPDATE public.books SET publisher_id = '3dcc4901-0a14-4dca-ac12-9588508a4529'::uuid, updated_at = now() WHERE id = '4da8ed50-dff7-49b6-8b99-d1da834511cb'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Eerdmans';
UPDATE public.books SET publisher_id = '3dcc4901-0a14-4dca-ac12-9588508a4529'::uuid, updated_at = now() WHERE id = '9a673ced-9513-4eab-8ae0-3e870b8d926e'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Eerdmans';
UPDATE public.books SET publisher_id = '2d99214c-4b11-4ec1-ac8f-b2fd1e4b73f2'::uuid, updated_at = now() WHERE id = 'bdb074af-db81-4770-ba29-c524f8d78417'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Oxford University Press';
UPDATE public.books SET publisher_id = '3f755afa-ccba-44e7-a33a-f271d40f4e1b'::uuid, updated_at = now() WHERE id = '8ed93710-e557-4d0d-a652-2e5d43bc8d86'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'P&R Publishing';
UPDATE public.books SET publisher_id = '11d5ae91-3c56-41e2-a01a-4ab4bf343ce6'::uuid, updated_at = now() WHERE id = 'f8c97239-6d91-42a7-9bbc-c386cedf446d'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'T&T Clark';
UPDATE public.books SET publisher_id = '11d5ae91-3c56-41e2-a01a-4ab4bf343ce6'::uuid, updated_at = now() WHERE id = '4eb544d4-52af-4b93-bfa1-4e1618a49d61'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'T&T Clark';
UPDATE public.books SET publisher_id = '3dcc4901-0a14-4dca-ac12-9588508a4529'::uuid, updated_at = now() WHERE id = 'dce51593-fcb7-4ba0-8ad9-d1ab5ede099c'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Eerdmans';
UPDATE public.books SET publisher_id = '0fdf43fb-a205-4474-b66c-bcdb957c5845'::uuid, updated_at = now() WHERE id = 'd1c3a8f3-e075-4c16-a90e-4a910041db6a'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Zondervan';
UPDATE public.books SET publisher_id = '3dcc4901-0a14-4dca-ac12-9588508a4529'::uuid, updated_at = now() WHERE id = 'b5c1a019-c5d1-4b75-b414-cf48ad9a3fb1'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Eerdmans';
UPDATE public.books SET publisher_id = '3dcc4901-0a14-4dca-ac12-9588508a4529'::uuid, updated_at = now() WHERE id = 'f3c9575c-bf53-44fe-bdc2-c2a8b69f8634'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Eerdmans';
UPDATE public.books SET publisher_id = '0fdf43fb-a205-4474-b66c-bcdb957c5845'::uuid, updated_at = now() WHERE id = 'd7724330-19a1-45f2-8158-870172a73c93'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Zondervan';
UPDATE public.books SET publisher_id = 'cf3d8b6d-3bab-4fd3-926f-848e0bd5ae99'::uuid, updated_at = now() WHERE id = 'e65052d7-0d5a-4ba6-9d3f-68d9d3991d5e'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Broadman Press';
UPDATE public.books SET publisher_id = 'c759af89-5430-47a2-bc82-146003a81c5d'::uuid, updated_at = now() WHERE id = '8487290b-1288-4f7d-9402-13560f7d4274'::uuid AND deleted_at IS NULL AND publisher_id IS NULL AND publisher = 'Baker Book House';
UPDATE public.books SET publisher_location = 'Cambridge', updated_at = now() WHERE id = 'e5ee9ab2-ebb4-4fe8-af04-687a69790639'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'London', updated_at = now() WHERE id = '5e75b819-29f5-4514-a6db-416c7476027a'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Oxford', updated_at = now() WHERE id = 'e58642e2-3d40-4f08-9ade-444601665180'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Oxford', updated_at = now() WHERE id = '388b89e6-18bb-4eff-b053-f081c04b013d'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Oxford', updated_at = now() WHERE id = '3b5d3bf2-8819-4f49-800b-8e892b54e93d'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Cambridge', updated_at = now() WHERE id = '49abb351-b4e5-4dc2-9da0-e9dab5696848'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Oxford', updated_at = now() WHERE id = '5c3ef86c-d2e2-47c3-882c-b6b195725415'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Oxford', updated_at = now() WHERE id = 'cf53a0f5-a363-4da5-9758-c693eb9ef3bf'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Cambridge', updated_at = now() WHERE id = 'c420ff11-85e9-4e42-814b-1c889815f237'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'London', updated_at = now() WHERE id = 'e0ad78a0-840f-476e-ba79-48a043269c58'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'London', updated_at = now() WHERE id = 'fd1a1cbb-9ac0-4046-a754-228e99508782'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Bellingham, WA', updated_at = now() WHERE id = '29c55270-be82-4f30-84d3-6023aca9c032'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Oxford', updated_at = now() WHERE id = '33cdfcd4-ce35-43f7-b84d-4a844ba3e35e'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Oxford', updated_at = now() WHERE id = 'a8de43a2-ec80-437b-b2c5-52d64176ad80'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'London', updated_at = now() WHERE id = 'bb0b01d8-ed29-4cdf-9e54-b9757db4a785'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Oxford', updated_at = now() WHERE id = 'c000d8a6-218f-4142-811f-84a489d5b29f'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Oxford', updated_at = now() WHERE id = '10b8984c-10ce-4b89-a0a2-f04d3a5e9341'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Oxford', updated_at = now() WHERE id = 'a38ad046-3e89-4aa4-b1f3-a4b9ad413cbc'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Oxford', updated_at = now() WHERE id = 'a8f78305-bfd0-428d-98b9-29a88f72f981'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Oxford', updated_at = now() WHERE id = 'c07a6f06-4e98-4c6f-9d5c-ced433967564'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Cambridge', updated_at = now() WHERE id = 'd5bab5da-94b1-4161-bb5d-0f8719bff887'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
UPDATE public.books SET publisher_location = 'Bellingham, WA', updated_at = now() WHERE id = 'd518d527-416d-4913-ad69-12d4c6af9567'::uuid AND deleted_at IS NULL AND publisher_location IS NULL;
