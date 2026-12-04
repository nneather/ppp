-- library_barnes_noble_classics (2026-12-03)
-- Owner: these shelf copies are Barnes & Noble Classics editions.
-- Convert the existing unique row for each title (no new book rows).
-- Publisher free text 'Barnes & Noble Classics' (no registry row; matches the
-- existing Heart of Darkness and Selected Short Fiction sibling), location
-- New York. Year and ISBN only when the Classics series has one ISBN.
-- Translators added when the series uses one named translator.
-- The Idiot has two existing rows — not updated. Idempotent DML only.

-- New translators (reuse on several volumes).
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT 'Constance', NULL, 'Garnett', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (SELECT 1 FROM public.people p WHERE p.deleted_at IS NULL AND p.first_name = 'Constance' AND p.middle_name IS NULL AND p.last_name = 'Garnett');
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT 'Lionel', NULL, 'Giles', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (SELECT 1 FROM public.people p WHERE p.deleted_at IS NULL AND p.first_name = 'Lionel' AND p.middle_name IS NULL AND p.last_name = 'Giles');
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT 'Wayne A.', NULL, 'Rebhorn', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (SELECT 1 FROM public.people p WHERE p.deleted_at IS NULL AND p.first_name = 'Wayne A.' AND p.middle_name IS NULL AND p.last_name = 'Rebhorn');
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT 'Ralph', NULL, 'Robinson', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (SELECT 1 FROM public.people p WHERE p.deleted_at IS NULL AND p.first_name = 'Ralph' AND p.middle_name IS NULL AND p.last_name = 'Robinson');
INSERT INTO public.people (first_name, middle_name, last_name, created_by)
SELECT 'Peter', NULL, 'Constantine', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (SELECT 1 FROM public.people p WHERE p.deleted_at IS NULL AND p.first_name = 'Peter' AND p.middle_name IS NULL AND p.last_name = 'Constantine');

-- Shared imprint on every unique match (The Idiot skipped).
UPDATE public.books SET
	publisher = 'Barnes & Noble Classics',
	publisher_id = NULL,
	publisher_location = 'New York',
	updated_at = now()
WHERE deleted_at IS NULL
	AND id IN (
		'f7260424-904a-467b-bcc7-7595c946ad42'::uuid, -- The Inferno
		'70ca6f66-b571-41ea-b80a-75721c71dde2'::uuid, -- The Purgatorio
		'3943c19d-0df2-4cb4-ab30-2d6932e13bd9'::uuid, -- The Paradiso
		'45f25461-d223-4f7c-83dd-a99a613080cc'::uuid, -- Ward No. 6 and Other Stories
		'ad68a337-6359-41be-a98d-407d24d70816'::uuid, -- Heart of Darkness and Selected Short Fiction (already this imprint)
		'f1319f5b-bc63-4e6d-b735-acc316e2a2f9'::uuid, -- The Brothers Karamazov
		'12c3d4bc-3361-4a4b-81ab-cc25bdedb372'::uuid, -- Crime and Punishment
		'1b34dd0e-8b81-47e3-abe1-b3a2e2360b82'::uuid, -- Narrative of the Life of Frederick Douglass, an American Slave
		'b921e2b8-5d1e-4a39-aa08-4554f66d631a'::uuid, -- Grimm's Fairy Tales
		'51cc3a04-a11c-4028-b971-f48d172af159'::uuid, -- The Histories
		'9bd85321-c646-4b4b-a25c-2b44d747aa9d'::uuid, -- The Prince and Other Writings
		'7115e028-8936-4840-8162-de7731836cd7'::uuid, -- Paradise Lost
		'bd09ff6d-b1db-4479-8cd5-779a885fbbc7'::uuid, -- Utopia
		'4425fe52-487d-47bd-b7a0-dacc0e69d5a5'::uuid, -- The Scarlet Pimpernel
		'9a2828fe-8f3e-4ff2-9963-073b2eedec55'::uuid, -- Republic
		'cf53a0f5-a363-4da5-9758-c693eb9ef3bf'::uuid, -- Three Theban Plays
		'67b1486c-386b-48c6-9344-3dc9d3722b33'::uuid, -- Uncle Tom's Cabin
		'9f9e1bc5-c479-4928-9702-dbe27fef767a'::uuid, -- The Art of War
		'9facc701-f8d7-4892-bdc4-2e84d31f0010'::uuid, -- War and Peace
		'9308d4cf-fb32-4755-a8a1-1b2c28412b8f'::uuid  -- The Picture of Dorian Gray
	)
	AND (publisher IS DISTINCT FROM 'Barnes & Noble Classics' OR publisher_location IS DISTINCT FROM 'New York' OR publisher_id IS NOT NULL);

-- Unique-ISBN volumes: year, ISBN, original_year where the old year was the work date or a bad import.
UPDATE public.books SET isbn = '9781593080037', year = 2003, original_year = COALESCE(original_year, 1892), updated_at = now()
WHERE id = '45f25461-d223-4f7c-83dd-a99a613080cc'::uuid AND deleted_at IS NULL AND title = 'Ward No. 6 and Other Stories' AND isbn IS DISTINCT FROM '9781593080037';
UPDATE public.books SET isbn = '9781593080815', year = 2007, original_year = COALESCE(original_year, 1866), needs_review = false, updated_at = now()
WHERE id = '12c3d4bc-3361-4a4b-81ab-cc25bdedb372'::uuid AND deleted_at IS NULL AND title = 'Crime and Punishment' AND isbn IS DISTINCT FROM '9781593080815';
UPDATE public.books SET isbn = '9781593082345', year = 2005, original_year = COALESCE(original_year, 1905), updated_at = now()
WHERE id = '4425fe52-487d-47bd-b7a0-dacc0e69d5a5'::uuid AND deleted_at IS NULL AND title = 'The Scarlet Pimpernel' AND isbn IS DISTINCT FROM '9781593082345';
UPDATE public.books SET isbn = '9781593082352', year = 2008, updated_at = now()
WHERE id = 'cf53a0f5-a363-4da5-9758-c693eb9ef3bf'::uuid AND deleted_at IS NULL AND title = 'Three Theban Plays' AND isbn IS DISTINCT FROM '9781593082352';
UPDATE public.books SET isbn = '9781593080563', year = 2005, original_year = COALESCE(original_year, 1812), updated_at = now()
WHERE id = 'b921e2b8-5d1e-4a39-aa08-4554f66d631a'::uuid AND deleted_at IS NULL AND title = 'Grimm''s Fairy Tales' AND isbn IS DISTINCT FROM '9781593080563';
UPDATE public.books SET isbn = '9781593080730', year = 2006, needs_review = false, updated_at = now()
WHERE id = '9facc701-f8d7-4892-bdc4-2e84d31f0010'::uuid AND deleted_at IS NULL AND title = 'War and Peace' AND isbn IS DISTINCT FROM '9781593080730';
UPDATE public.books SET isbn = '9781593083175', year = 2006, updated_at = now()
WHERE id = '3943c19d-0df2-4cb4-ab30-2d6932e13bd9'::uuid AND deleted_at IS NULL AND title = 'The Paradiso' AND isbn IS DISTINCT FROM '9781593083175';

-- Translators (unique for the Classics series). Existing Longfellow row reused.
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT v.book_id, p.id, 'translator', 1
FROM (VALUES
	('f7260424-904a-467b-bcc7-7595c946ad42'::uuid, 'Henry', 'Wadsworth', 'Longfellow'),
	('70ca6f66-b571-41ea-b80a-75721c71dde2'::uuid, 'Henry', 'Wadsworth', 'Longfellow'),
	('3943c19d-0df2-4cb4-ab30-2d6932e13bd9'::uuid, 'Henry', 'Wadsworth', 'Longfellow'),
	('45f25461-d223-4f7c-83dd-a99a613080cc'::uuid, 'Constance', NULL, 'Garnett'),
	('f1319f5b-bc63-4e6d-b735-acc316e2a2f9'::uuid, 'Constance', NULL, 'Garnett'),
	('12c3d4bc-3361-4a4b-81ab-cc25bdedb372'::uuid, 'Constance', NULL, 'Garnett'),
	('9facc701-f8d7-4892-bdc4-2e84d31f0010'::uuid, 'Constance', NULL, 'Garnett'),
	('9f9e1bc5-c479-4928-9702-dbe27fef767a'::uuid, 'Lionel', NULL, 'Giles'),
	('9bd85321-c646-4b4b-a25c-2b44d747aa9d'::uuid, 'Wayne A.', NULL, 'Rebhorn'),
	('bd09ff6d-b1db-4479-8cd5-779a885fbbc7'::uuid, 'Ralph', NULL, 'Robinson'),
	('cf53a0f5-a363-4da5-9758-c693eb9ef3bf'::uuid, 'Peter', NULL, 'Constantine')
) AS v(book_id, first_name, middle_name, last_name)
JOIN public.people p ON p.deleted_at IS NULL AND p.first_name = v.first_name AND p.last_name = v.last_name
	AND p.middle_name IS NOT DISTINCT FROM v.middle_name
WHERE NOT EXISTS (SELECT 1 FROM public.book_authors ba WHERE ba.book_id = v.book_id AND ba.person_id = p.id AND ba.role = 'translator');
