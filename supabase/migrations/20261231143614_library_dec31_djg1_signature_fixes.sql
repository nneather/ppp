-- library_dec31_djg1_signature_fixes: DJG 1st ed. article authors corrected from end signatures (decision 408)
-- Follow-up to decision 404 (PR #130). Parker checked the physical book: "John the Baptist" is by B. Witherington III,
-- the signature at the end of the article, and "Anointing" ends with two signatures, H. E. Hearon and J. B. Green
-- (printed "Greene"; the contributor list has Joel B. Green and no Greene).
-- Finding: a name printed right after an article heading is the end signature of the PREVIOUS article. Google Books
-- snippets sometimes read it after the next heading, or inside the next article's outline. The 404 load treated those
-- names as bylines of the article they follow, which left 14 articles blank and put the previous article's author on 12.
-- 1. The 14 articles left blank in 404 get their end-signature author (Anointing: Hearon and Green).
-- 2. 12 of the 70 attributed articles carried the previous article's author and are corrected.
-- 3. 25 more articles whose end signature is now identified get that author.
-- Citation guidance recomputed for every changed article with the 404 rules.
-- New people: Holly E. Hearon, Maxwell J. Davidson, Robert H. Smith, Robert B. Sloan, Jon A. Weatherly,
-- G. Franklin Shirbroun, Edgar V. McKnight, William R. Herzog II (names from the 1st-edition contributor list).
-- Wrong author links are repointed with UPDATE, only while they still point at the old person. No rows deleted.
-- Idempotent. DML only.

-- New people (8).
INSERT INTO public.people (first_name, middle_name, last_name, suffix, created_by)
SELECT v.first_name, v.middle_name, v.last_name, v.suffix, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
FROM (VALUES
	('Holly', 'E.', 'Hearon', NULL),
	('Maxwell', 'J.', 'Davidson', NULL),
	('Robert', 'H.', 'Smith', NULL),
	('Robert', 'B.', 'Sloan', NULL),
	('Jon', 'A.', 'Weatherly', NULL),
	('G.', 'Franklin', 'Shirbroun', NULL),
	('Edgar', 'V.', 'McKnight', NULL),
	('William', 'R.', 'Herzog', 'II')
) AS v(first_name, middle_name, last_name, suffix)
WHERE NOT EXISTS (
	SELECT 1 FROM public.people p
	WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL
		AND lower(p.last_name) = lower(v.last_name)
		AND lower(COALESCE(p.first_name, '')) = lower(v.first_name)
		AND lower(COALESCE(p.middle_name, '')) = lower(COALESCE(v.middle_name, ''))
);

-- 2. Correct the 12 articles that carried the previous article's author.
-- Amen: Nancy Calvert-Koyzis -> Gerald F. Hawthorne
UPDATE public.essay_authors ea
SET person_id = '5eedcb68-428d-46de-93c2-536c1d5bbd28'::uuid
WHERE ea.essay_id = (SELECT e.id FROM public.essays e WHERE e.parent_book_id = '09696579-b466-4440-bcac-8fb0b757d85c'::uuid AND e.deleted_at IS NULL AND e.essay_title = 'Amen')
	AND ea.person_id = 'a6f0a5fe-c7a3-4ed9-8a00-69b3ecd8e60a'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.essay_authors x WHERE x.essay_id = ea.essay_id AND x.person_id = '5eedcb68-428d-46de-93c2-536c1d5bbd28'::uuid);

-- Angels: Gerald F. Hawthorne -> Maxwell J. Davidson
UPDATE public.essay_authors ea
SET person_id = (SELECT p.id FROM public.people p WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL AND lower(p.last_name) = lower('Davidson') AND lower(COALESCE(p.first_name, '')) = lower('Maxwell') AND lower(COALESCE(p.middle_name, '')) = lower('J.') LIMIT 1)
WHERE ea.essay_id = (SELECT e.id FROM public.essays e WHERE e.parent_book_id = '09696579-b466-4440-bcac-8fb0b757d85c'::uuid AND e.deleted_at IS NULL AND e.essay_title = 'Angels')
	AND ea.person_id = '5eedcb68-428d-46de-93c2-536c1d5bbd28'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.essay_authors x WHERE x.essay_id = ea.essay_id AND x.person_id = (SELECT p.id FROM public.people p WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL AND lower(p.last_name) = lower('Davidson') AND lower(COALESCE(p.first_name, '')) = lower('Maxwell') AND lower(COALESCE(p.middle_name, '')) = lower('J.') LIMIT 1));

-- Disciples: Robert A. Guelich -> Michael J. Wilkins
UPDATE public.essay_authors ea
SET person_id = 'c5042eff-d08a-5648-9b4f-d299d05ff452'::uuid
WHERE ea.essay_id = (SELECT e.id FROM public.essays e WHERE e.parent_book_id = '09696579-b466-4440-bcac-8fb0b757d85c'::uuid AND e.deleted_at IS NULL AND e.essay_title = 'Disciples')
	AND ea.person_id = '45da4bd6-01ae-4018-ab44-eda11c9c9203'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.essay_authors x WHERE x.essay_id = ea.essay_id AND x.person_id = 'c5042eff-d08a-5648-9b4f-d299d05ff452'::uuid);

-- Divine Man/Theios Anēr: Michael J. Wilkins -> Barry L. Blackburn
UPDATE public.essay_authors ea
SET person_id = '74ac9bd7-488b-4534-8b5e-c2c16a05cb80'::uuid
WHERE ea.essay_id = (SELECT e.id FROM public.essays e WHERE e.parent_book_id = '09696579-b466-4440-bcac-8fb0b757d85c'::uuid AND e.deleted_at IS NULL AND e.essay_title = 'Divine Man/Theios Anēr')
	AND ea.person_id = 'c5042eff-d08a-5648-9b4f-d299d05ff452'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.essay_authors x WHERE x.essay_id = ea.essay_id AND x.person_id = '74ac9bd7-488b-4534-8b5e-c2c16a05cb80'::uuid);

-- Faith: Robert J. Banks -> R. T. France
UPDATE public.essay_authors ea
SET person_id = 'b313c5c1-b4ac-4301-a310-ad84ef412a20'::uuid
WHERE ea.essay_id = (SELECT e.id FROM public.essays e WHERE e.parent_book_id = '09696579-b466-4440-bcac-8fb0b757d85c'::uuid AND e.deleted_at IS NULL AND e.essay_title = 'Faith')
	AND ea.person_id = '2591ec51-5c1f-4a32-b6ed-aafacbd2d17b'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.essay_authors x WHERE x.essay_id = ea.essay_id AND x.person_id = 'b313c5c1-b4ac-4301-a310-ad84ef412a20'::uuid);

-- Family: R. T. France -> Stephen C. Barton
UPDATE public.essay_authors ea
SET person_id = '4c8b30e4-cdcd-449b-9556-d58fbb4592fb'::uuid
WHERE ea.essay_id = (SELECT e.id FROM public.essays e WHERE e.parent_book_id = '09696579-b466-4440-bcac-8fb0b757d85c'::uuid AND e.deleted_at IS NULL AND e.essay_title = 'Family')
	AND ea.person_id = 'b313c5c1-b4ac-4301-a310-ad84ef412a20'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.essay_authors x WHERE x.essay_id = ea.essay_id AND x.person_id = '4c8b30e4-cdcd-449b-9556-d58fbb4592fb'::uuid);

-- Farewell Discourse: Stephen C. Barton -> R. Wade Paschal Jr.
UPDATE public.essay_authors ea
SET person_id = '8bda211d-9cfe-4ca1-8111-54da7d95160c'::uuid
WHERE ea.essay_id = (SELECT e.id FROM public.essays e WHERE e.parent_book_id = '09696579-b466-4440-bcac-8fb0b757d85c'::uuid AND e.deleted_at IS NULL AND e.essay_title = 'Farewell Discourse')
	AND ea.person_id = '4c8b30e4-cdcd-449b-9556-d58fbb4592fb'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.essay_authors x WHERE x.essay_id = ea.essay_id AND x.person_id = '8bda211d-9cfe-4ca1-8111-54da7d95160c'::uuid);

-- Gentile: Douglas S. Huffman -> Scot McKnight
UPDATE public.essay_authors ea
SET person_id = '7fe72405-4cbd-4f66-a287-1d19d47ed29a'::uuid
WHERE ea.essay_id = (SELECT e.id FROM public.essays e WHERE e.parent_book_id = '09696579-b466-4440-bcac-8fb0b757d85c'::uuid AND e.deleted_at IS NULL AND e.essay_title = 'Gentile')
	AND ea.person_id = '5c8bb2cb-4ed9-46ba-b29e-54167ff64f4c'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.essay_authors x WHERE x.essay_id = ea.essay_id AND x.person_id = '7fe72405-4cbd-4f66-a287-1d19d47ed29a'::uuid);

-- Hypocrite: Max Turner -> Robert H. Smith
UPDATE public.essay_authors ea
SET person_id = (SELECT p.id FROM public.people p WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL AND lower(p.last_name) = lower('Smith') AND lower(COALESCE(p.first_name, '')) = lower('Robert') AND lower(COALESCE(p.middle_name, '')) = lower('H.') LIMIT 1)
WHERE ea.essay_id = (SELECT e.id FROM public.essays e WHERE e.parent_book_id = '09696579-b466-4440-bcac-8fb0b757d85c'::uuid AND e.deleted_at IS NULL AND e.essay_title = 'Hypocrite')
	AND ea.person_id = '50943a99-5769-43a9-9e17-fb5231dee2c7'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.essay_authors x WHERE x.essay_id = ea.essay_id AND x.person_id = (SELECT p.id FROM public.people p WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL AND lower(p.last_name) = lower('Smith') AND lower(COALESCE(p.first_name, '')) = lower('Robert') AND lower(COALESCE(p.middle_name, '')) = lower('H.') LIMIT 1));

-- Joy: J. Julius Scott Jr. -> John Painter
UPDATE public.essay_authors ea
SET person_id = '8f0043c7-7762-4c36-9620-a658c4f6f52d'::uuid
WHERE ea.essay_id = (SELECT e.id FROM public.essays e WHERE e.parent_book_id = '09696579-b466-4440-bcac-8fb0b757d85c'::uuid AND e.deleted_at IS NULL AND e.essay_title = 'Joy')
	AND ea.person_id = '1db24ed8-9a91-46e4-9bce-355bafc5d66d'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.essay_authors x WHERE x.essay_id = ea.essay_id AND x.person_id = '8f0043c7-7762-4c36-9620-a658c4f6f52d'::uuid);

-- Jubilee: John Painter -> Robert B. Sloan
UPDATE public.essay_authors ea
SET person_id = (SELECT p.id FROM public.people p WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL AND lower(p.last_name) = lower('Sloan') AND lower(COALESCE(p.first_name, '')) = lower('Robert') AND lower(COALESCE(p.middle_name, '')) = lower('B.') LIMIT 1)
WHERE ea.essay_id = (SELECT e.id FROM public.essays e WHERE e.parent_book_id = '09696579-b466-4440-bcac-8fb0b757d85c'::uuid AND e.deleted_at IS NULL AND e.essay_title = 'Jubilee')
	AND ea.person_id = '8f0043c7-7762-4c36-9620-a658c4f6f52d'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.essay_authors x WHERE x.essay_id = ea.essay_id AND x.person_id = (SELECT p.id FROM public.people p WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL AND lower(p.last_name) = lower('Sloan') AND lower(COALESCE(p.first_name, '')) = lower('Robert') AND lower(COALESCE(p.middle_name, '')) = lower('B.') LIMIT 1));

-- Last Supper: Michael O. Wise -> Robert H. Stein
UPDATE public.essay_authors ea
SET person_id = 'f8ef420a-d299-5dbe-97f4-b9dd17dbb1f5'::uuid
WHERE ea.essay_id = (SELECT e.id FROM public.essays e WHERE e.parent_book_id = '09696579-b466-4440-bcac-8fb0b757d85c'::uuid AND e.deleted_at IS NULL AND e.essay_title = 'Last Supper')
	AND ea.person_id = 'd7b93f7a-a7e1-5ce0-99dc-f22304e0b7c1'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.essay_authors x WHERE x.essay_id = ea.essay_id AND x.person_id = 'f8ef420a-d299-5dbe-97f4-b9dd17dbb1f5'::uuid);

-- 1 and 3. Link end-signature authors to articles that had none.
INSERT INTO public.essay_authors (essay_id, person_id, role, sort_order)
SELECT e.id, p.pid, 'author', v.so
FROM (VALUES
	('Anointing', (SELECT p.id FROM public.people p WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL AND lower(p.last_name) = lower('Hearon') AND lower(COALESCE(p.first_name, '')) = lower('Holly') AND lower(COALESCE(p.middle_name, '')) = lower('E.') LIMIT 1), 0),
	('Anointing', '95061b05-3ea5-41c9-849c-54b7f2255f61'::uuid, 1),
	('Apocalyptic', '43823a05-3992-4958-9b19-23bd7152b621'::uuid, 0),
	('Bride, Bridegroom', 'ffbfdd25-379b-4a4e-bc17-5595bab95949'::uuid, 0),
	('Child, Children', '4c8b30e4-cdcd-449b-9556-d58fbb4592fb'::uuid, 0),
	('Fasting', '2591ec51-5c1f-4a32-b6ed-aafacbd2d17b'::uuid, 0),
	('Glory', '6aeabdd2-3228-432a-bd34-f4bd592a317b'::uuid, 0),
	('Herodian Dynasty', 'fb50e206-7b94-401f-a769-03c90b914d2a'::uuid, 0),
	('John the Baptist', '190682ee-cc1c-494b-94be-200dc90152d3'::uuid, 0),
	('Justice, Righteousness', '7fe72405-4cbd-4f66-a287-1d19d47ed29a'::uuid, 0),
	('Logos', 'efedf139-cba0-4f2b-90de-2212ea8bf437'::uuid, 0),
	('Mercy', 'ffbfdd25-379b-4a4e-bc17-5595bab95949'::uuid, 0),
	('Peace', '45ab572e-bb43-4a14-849a-381d346bb422'::uuid, 0),
	('Rhetorical Criticism', '3e1e2202-32ce-5ff8-b6e7-5f9e9e9c5573'::uuid, 0),
	('Witness', 'f18342f3-8762-43c7-b93e-6bacdc875ed3'::uuid, 0),
	('Abraham', 'a6f0a5fe-c7a3-4ed9-8a00-69b3ecd8e60a'::uuid, 0),
	('Anti-Semitism', (SELECT p.id FROM public.people p WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL AND lower(p.last_name) = lower('Weatherly') AND lower(COALESCE(p.first_name, '')) = lower('Jon') AND lower(COALESCE(p.middle_name, '')) = lower('A.') LIMIT 1), 0),
	('Apostle', '7e878780-8e35-40b0-bc4d-e78e4edbfdda'::uuid, 0),
	('Bread', '8f0043c7-7762-4c36-9620-a658c4f6f52d'::uuid, 0),
	('Burial of Jesus', '95061b05-3ea5-41c9-849c-54b7f2255f61'::uuid, 0),
	('Canon', '71b18237-0181-41d7-bc7d-6ca75771087b'::uuid, 0),
	('Destruction of Jerusalem', '45da4bd6-01ae-4018-ab44-eda11c9c9203'::uuid, 0),
	('Freedom', (SELECT p.id FROM public.people p WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL AND lower(p.last_name) = lower('Shirbroun') AND lower(COALESCE(p.first_name, '')) = lower('G.') AND lower(COALESCE(p.middle_name, '')) = lower('Franklin') LIMIT 1), 0),
	('Genealogy', '5c8bb2cb-4ed9-46ba-b29e-54167ff64f4c'::uuid, 0),
	('Gethsemane', '95061b05-3ea5-41c9-849c-54b7f2255f61'::uuid, 0),
	('Hellenism', '39120553-ddac-473d-b1d5-93fd024adb23'::uuid, 0),
	('John, Gospel of', '3bded900-c568-4461-817d-6fbc76425aa2'::uuid, 0),
	('Josephus', '1db24ed8-9a91-46e4-9bce-355bafc5d66d'::uuid, 0),
	('Judgment', 'e27b1d2a-8fe7-553e-90d6-53d391d99271'::uuid, 0),
	('Languages of Palestine', 'd7b93f7a-a7e1-5ce0-99dc-f22304e0b7c1'::uuid, 0),
	('Light', (SELECT p.id FROM public.people p WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL AND lower(p.last_name) = lower('Shirbroun') AND lower(COALESCE(p.first_name, '')) = lower('G.') AND lower(COALESCE(p.middle_name, '')) = lower('Franklin') LIMIT 1), 0),
	('Literary Criticism', (SELECT p.id FROM public.people p WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL AND lower(p.last_name) = lower('McKnight') AND lower(COALESCE(p.first_name, '')) = lower('Edgar') AND lower(COALESCE(p.middle_name, '')) = lower('V.') LIMIT 1), 0),
	('Matthew, Gospel of', '7fe72405-4cbd-4f66-a287-1d19d47ed29a'::uuid, 0),
	('Passion Narrative', '95061b05-3ea5-41c9-849c-54b7f2255f61'::uuid, 0),
	('Revolutionary Movements', '10e87b1c-ece5-5ad7-9a06-379286b985b2'::uuid, 0),
	('Samaritans', '7cce4ab4-a866-47ac-9472-700214433a13'::uuid, 0),
	('Sociological Approaches to the Gospels', (SELECT p.id FROM public.people p WHERE p.deleted_at IS NULL AND p.merged_into_id IS NULL AND lower(p.last_name) = lower('Herzog') AND lower(COALESCE(p.first_name, '')) = lower('William') AND lower(COALESCE(p.middle_name, '')) = lower('R.') LIMIT 1), 0),
	('Son of David', '120b80a0-8f85-47d1-9c87-5b2c917423e4'::uuid, 0),
	('Triumphal Entry', '82137ab4-e7c7-4f4b-b363-f488de476950'::uuid, 0),
	('Wisdom', 'b18f54a0-9703-413c-a8db-890754d14292'::uuid, 0)
) AS v(t, pid, so)
JOIN public.essays e ON e.parent_book_id = '09696579-b466-4440-bcac-8fb0b757d85c'::uuid AND e.deleted_at IS NULL AND e.essay_title = v.t
JOIN LATERAL (SELECT v.pid AS pid) p ON p.pid IS NOT NULL
WHERE NOT EXISTS (SELECT 1 FROM public.essay_authors ea WHERE ea.essay_id = e.id AND ea.person_id = p.pid);

-- Citation guidance for every changed article.
UPDATE public.essays e
SET citation_guidance = v.g, citation_guidance_note = v.note, updated_at = now()
FROM (VALUES
	('Anointing', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Anointing” by a different author, Susan E. Miller.'),
	('Apocalyptic', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Apocalypticism and Apocalyptic Teaching” by a different author, Brant J. Pitre.'),
	('Bride, Bridegroom', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Bride, Bridegroom” by a different author, Jocelyn McWhirter.'),
	('Child, Children', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Child, Children” by a different author, Caryn A. Reeder.'),
	('Fasting', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Fasting” by a different author, Nijay K. Gupta.'),
	('Glory', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Glory” by a different author, John A. Dennis.'),
	('Herodian Dynasty', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Herodian Dynasty” by a different author, Helen K. Bond.'),
	('John the Baptist', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “John the Baptist” by a different author, S. A. Cummins.'),
	('Justice, Righteousness', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Justice, Righteousness” by a different author, Jeannine K. Brown.'),
	('Logos', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Logos” by a different author, Benjamin E. Reynolds.'),
	('Mercy', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Mercy” by a different author, Suzanne Nicholson.'),
	('Peace', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Peace” by a different author, Ryan S. Schellenberg.'),
	('Rhetorical Criticism', NULL, NULL),
	('Witness', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Witness” by a different author, Andreas J. Köstenberger.'),
	('Amen', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Amen” by a different author, Holly J. Carey.'),
	('Angels', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Angels” by a different author, Crispin Fletcher-Louis.'),
	('Disciples', 'historic_only', 'Same heading and author in the 2nd edition (2013): “Disciples and Discipleship” (Michael J. Wilkins). Historic use only.'),
	('Divine Man/Theios Anēr', NULL, NULL),
	('Faith', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Faith” by a different author, Maureen Yeung Marshall.'),
	('Family', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Family” by a different author, Caryn A. Reeder.'),
	('Farewell Discourse', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Farewell Discourse” by a different author, L. Scott Kellum.'),
	('Gentile', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Gentiles” by a different author, Kelly R. Iverson.'),
	('Hypocrite', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Hypocrite” by a different author, Richard B. Vinson.'),
	('Joy', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Joy” by a different author, Joel B. Green.'),
	('Jubilee', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Jubilee” by a different author, Joel B. Green; Nicholas Perrin.'),
	('Last Supper', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Last Supper” by a different author, Nicholas Perrin.'),
	('Abraham', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Abraham, Isaac and Jacob” by a different author, Leroy A. Huizenga.'),
	('Anti-Semitism', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Anti-Semitism” by a different author, Donald A. Hagner.'),
	('Apostle', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Apostle” by a different author, Eckhard J. Schnabel.'),
	('Bread', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Bread” by a different author, John A. Dennis.'),
	('Burial of Jesus', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Burial of Jesus” by a different author, David W. Chapman.'),
	('Canon', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Canon” by a different author, C. E. Hill.'),
	('Destruction of Jerusalem', NULL, NULL),
	('Freedom', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Freedom” by a different author, Edward W. Klink III.'),
	('Genealogy', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Genealogy” by a different author, David R. Bauer.'),
	('Gethsemane', 'historic_only', 'Same heading and author in the 2nd edition (2013): “Gethsemane” (Joel B. Green). Historic use only.'),
	('Hellenism', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Hellenism” by a different author, David J. Downs.'),
	('John, Gospel of', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “John, Gospel of” by a different author, Craig Keener.'),
	('Josephus', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Josephus” by a different author, Paul Spilsbury.'),
	('Judgment', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Judgment” by a different author, Wesley G. Olmstead.'),
	('Languages of Palestine', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Languages of Palestine” by a different author, Michael Graves.'),
	('Light', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Light and Darkness” by a different author, J. Chad Hartsock.'),
	('Literary Criticism', NULL, NULL),
	('Matthew, Gospel of', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Matthew, Gospel of” by a different author, Jeannine K. Brown.'),
	('Passion Narrative', 'historic_only', 'Same heading and author in the 2nd edition (2013): “Passion Narrative” (Joel B. Green). Historic use only.'),
	('Revolutionary Movements', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Revolutionary Movements” by a different author, Kazuhiko Yamazaki-Ransom.'),
	('Samaritans', 'historic_only', 'Same heading and author in the 2nd edition (2013): “Samaritans” (Magnar Kartveit; H. G. M. Williamson). Historic use only.'),
	('Sociological Approaches to the Gospels', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Social-Scientific Criticisms” by a different author, Louise Lawrence.'),
	('Son of David', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Son of David” by a different author, Yuzuru Miura.'),
	('Triumphal Entry', NULL, 'Use with caution: the 2nd edition (2013) replaces this article with “Triumphal Entry” by a different author, Rikk E. Watts.'),
	('Wisdom', 'historic_only', 'Same heading and author in the 2nd edition (2013): “Wisdom” (Cornelis Bennema; Fred W. Burnett; John Painter). Historic use only.')
) AS v(t, g, note)
WHERE e.parent_book_id = '09696579-b466-4440-bcac-8fb0b757d85c'::uuid AND e.deleted_at IS NULL AND e.essay_title = v.t
	AND (e.citation_guidance IS DISTINCT FROM v.g OR e.citation_guidance_note IS DISTINCT FROM v.note);
