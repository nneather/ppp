-- library_dec31_audit_fixes: accuracy fixes after the Dec 31 dictionary loads (decision 405)
-- 1. Dictionary of the Old Testament: Pentateuch (9b02d3d2): 72 article titles set to the form printed
--    in the Articles Index (p. 954): 63 older ALL-CAPS titles, "ḤĒREM" -> "Herem", and 8 titles with "Of" -> "of".
-- 2. People: the duplicate "Jerome Murphy-O'Connor" (746cf31a, straight apostrophe, created 2026-12-31)
--    is merged into the existing "Jerome Murphy-O’Connor" (b5abc4a6, curly apostrophe, 2026-12-11).
--    Its one essay link (DNTB "Damascus Document (CD and QD)") is re-pointed first; the duplicate is
--    soft-deleted with merged_into_id set, following the earlier people-merge migrations.
-- 3. Dictionary of Paul and His Letters, 2nd ed. (c1d69b7a): the article title
--    "November 15, 2022 9:15 AM In Christ" (a spreadsheet turned "In Christ" into a date) -> "In Christ".
-- DML only. Idempotent: each statement only touches rows still in the old state. Nothing is hard-deleted.

-- 1. Pentateuch titles
UPDATE public.essays e
SET essay_title = v.new_title, updated_at = now()
FROM (VALUES
	('4fdd1a5c-c1a1-4e59-b979-fb1c5cb1b849'::uuid, 'Atonement, Day Of', 'Atonement, Day of'),
	('b2f29c12-5bf2-436b-8001-bcb4973307ab'::uuid, 'Deuteronomy, Book Of', 'Deuteronomy, Book of'),
	('7503b426-0449-4613-9a4e-2a5feb0ce094'::uuid, 'Eden, Garden Of', 'Eden, Garden of'),
	('ba7dca1c-5c1c-4481-a97c-989fe8ab7949'::uuid, 'Exodus, Book Of', 'Exodus, Book of'),
	('3082a2ca-f9b1-4122-9b7f-0e3f2d0de3ec'::uuid, 'Exodus, Date Of', 'Exodus, Date of'),
	('5c163d62-7c42-42b3-8c1e-d06cc4434292'::uuid, 'Genesis, Book Of', 'Genesis, Book of'),
	('63df42cb-f7d6-4565-8e84-4a2eeb5684cb'::uuid, 'God, Names Of', 'God, Names of'),
	('a79628d6-eed2-4a7f-9fcf-03fa8b5c4694'::uuid, 'ḤĒREM', 'Herem'),
	('2105d042-2bec-4ac8-85a2-9a39eea33385'::uuid, 'Leviticus, Book Of', 'Leviticus, Book of'),
	('0b249bcc-2218-42bc-af97-4e4849d93cc1'::uuid, 'MANNA', 'Manna'),
	('175b7334-d689-4e9a-a731-12e747bf7102'::uuid, 'MELCHIZEDEK', 'Melchizedek'),
	('f174a270-6635-440e-a1fc-092bd4d3b866'::uuid, 'MESSIAH', 'Messiah'),
	('b8429435-e971-400f-99e0-e7cb7c72d842'::uuid, 'MIRIAM', 'Miriam'),
	('0d2f7704-1a95-482d-aee4-98f77ed8f4e8'::uuid, 'MOSES', 'Moses'),
	('ba1becb1-4949-40db-9719-29ef9390fe1a'::uuid, 'MURMURING', 'Murmuring'),
	('d2253fc1-c0e1-42c4-bfc6-17fdee449ff2'::uuid, 'NADAB AND ABIHU', 'Nadab and Abihu'),
	('7be72d6e-6f41-47ee-80e2-f91b3d230a8d'::uuid, 'NAHOR', 'Nahor'),
	('8e85be23-fe0f-4504-aa8a-ce2ae4b5ced1'::uuid, 'NAPHTALI', 'Naphtali'),
	('151e8080-f7b6-43a4-81e3-3886cbca957e'::uuid, 'NATIONS, TABLE OF', 'Nations, Table of'),
	('28cf8bcb-61b8-47f6-a033-85159226d7f1'::uuid, 'NATIONS OF CANAAN', 'Nations of Canaan'),
	('cfa25f16-80c7-434f-a967-c01a73dfc1ff'::uuid, 'NOAH', 'Noah'),
	('540fb400-7426-4b6e-91de-9286c3f8d53f'::uuid, 'NUMBERS, BOOK OF', 'Numbers, Book of'),
	('36de6fa0-8842-4bbc-9af1-4631fec13cd1'::uuid, 'ORPHAN', 'Orphan'),
	('1b832df2-447d-48ba-ae9e-7d3c3c5ab79a'::uuid, 'PENTATEUCHAL CRITICISM, HISTORY OF', 'Pentateuchal Criticism, History of'),
	('45b89eed-2734-4d4f-87e2-ea825a6ffb0d'::uuid, 'PHARAOH', 'Pharaoh'),
	('840fceb6-c2a7-4377-a8fb-90b621e6560c'::uuid, 'PREACHING FROM THE PENTATEUCH', 'Preaching from the Pentateuch'),
	('1aad8f37-7b34-4af3-9b66-802d98fef793'::uuid, 'PRIESTLY CLOTHING', 'Priestly Clothing'),
	('0bd761e6-43d6-4832-9f0c-e1f6f9b9e566'::uuid, 'PRIESTS, PRIESTHOOD', 'Priests, Priesthood'),
	('1580678b-57b0-406b-aa30-1cba171fadc5'::uuid, 'PROMISES, DIVINE', 'Promises, Divine'),
	('f5c958b7-e0ca-4efe-9fa3-5039bb9e4493'::uuid, 'PROPHETS, PROPHECY', 'Prophets, Prophecy'),
	('01f6982f-323a-4cb1-bb32-8d80de8f9984'::uuid, 'RAINBOW', 'Rainbow'),
	('5facdaa8-0c30-40ca-b7ab-8af7ee585a38'::uuid, 'RED HEIFER', 'Red Heifer'),
	('b8be572a-cf28-47d7-82b7-9ba7c4e5cabf'::uuid, 'RELIGION', 'Religion'),
	('956e09ad-3b02-4255-b371-7a51ce464a7e'::uuid, 'REPENTANCE', 'Repentance'),
	('9a45cb80-5108-4be3-b863-64a69a4bee71'::uuid, 'REST, PEACE', 'Rest, Peace'),
	('4cd3cbb7-c507-4645-9ab9-77d0af467489'::uuid, 'REUBEN', 'Reuben'),
	('80b2bc7e-5e1f-401e-a476-4812f5c4fa10'::uuid, 'ROD, STAFF', 'Rod, Staff'),
	('e77a4f84-d2ee-4b75-8c74-c9347a1dbd9f'::uuid, 'SABBATH, SABBATICAL YEAR, JUBILEE', 'Sabbath, Sabbatical Year, Jubilee'),
	('ba1f1925-3542-4df1-9deb-9bc9c6221232'::uuid, 'SACRIFICES AND OFFERINGS', 'Sacrifices and Offerings'),
	('ba9dc4e3-67b4-4f17-9102-b99b4803819b'::uuid, 'SARAH', 'Sarah'),
	('addc4895-cfcc-483e-b5a8-3566c4b247da'::uuid, 'SERPENT', 'Serpent'),
	('41726477-5c1c-4d6d-83a8-3c1b381f222c'::uuid, 'SETH', 'Seth'),
	('5112ade2-d7b7-41c5-8f67-cd63aa0c5291'::uuid, 'SEXUALITY, SEXUAL ETHICS', 'Sexuality, Sexual Ethics'),
	('8ce9153d-1cc6-4c5b-9664-6a583b329d8a'::uuid, 'SHEM', 'Shem'),
	('7c9fb983-9a43-4432-aa00-e533d98a12ff'::uuid, 'SIGNS AND WONDERS', 'Signs and Wonders'),
	('9dac84b8-cfae-4a75-a8da-a1f009347876'::uuid, 'SIMEON', 'Simeon'),
	('9b8a689b-8c75-4ff7-bf68-37da4c55d815'::uuid, 'SIN, GUILT', 'Sin, Guilt'),
	('82641727-8d2a-4c3b-8a8e-80595d1a0dde'::uuid, 'SLAVE, SLAVERY', 'Slave, Slavery'),
	('ab1ae810-fe7f-4042-9ac7-b66c276badf2'::uuid, 'SOCIAL STRUCTURE', 'Social Structure'),
	('360591f1-ea86-4a61-aa0d-7b6dc2d8c11f'::uuid, 'SOCIAL-SCIENTIFIC APPROACHES', 'Social-Scientific Approaches'),
	('18d0aeec-06cd-4743-8f85-930e431da0f2'::uuid, 'SONS OF GOD, DAUGHTERS OF MAN', 'Sons of God, Daughters of Man'),
	('c803501c-3780-4fe6-8d56-04d0c2dd4d3e'::uuid, 'SOURCE CRITICISM', 'Source Criticism'),
	('0370318a-ab8a-498c-aa9a-91999946f8da'::uuid, 'TABERNACLE', 'Tabernacle'),
	('68ca8ad4-b8af-4b2c-ad4d-99d7f1ef19e9'::uuid, 'TAMAR', 'Tamar'),
	('3518b31f-3e34-4c3f-ad73-83bc313c1e7a'::uuid, 'TERAH', 'Terah'),
	('0e8dae63-370c-478a-9254-df3665fb3bf1'::uuid, 'TESTING', 'Testing'),
	('8d52a4ed-9140-4be7-a0df-d13bb2aaaa76'::uuid, 'TEXTUAL CRITICISM', 'Textual Criticism'),
	('27d7c57f-5aa2-4782-8aee-99d4548ec558'::uuid, 'THEOLOGY OF THE PENTATEUCH', 'Theology of the Pentateuch'),
	('7e094c85-3655-440e-ae48-9d8887d9b697'::uuid, 'THEOPHANY', 'Theophany'),
	('363e15ea-20ee-4250-adbf-884189790d64'::uuid, 'TRADITIO-HISTORICAL CRITICISM', 'Traditio-historical Criticism'),
	('0501b5de-14f9-46c9-873f-5afcf83adb6c'::uuid, 'TRAVEL AND TRANSPORTATION', 'Travel and Transportation'),
	('020e07be-cdca-47f2-9c09-d31a60e76632'::uuid, 'UR', 'Ur'),
	('94b6cbce-8448-4809-9b7d-8c68ba3122a5'::uuid, 'WARFARE', 'Warfare'),
	('aaaf6df6-bf39-4cd2-accb-ec95cbec2402'::uuid, 'WEALTH AND POVERTY', 'Wealth and Poverty'),
	('3691836a-3d32-4f03-ae71-0834821e3643'::uuid, 'WEIGHTS AND MEASURES', 'Weights and Measures'),
	('06f840e1-b4d5-4293-9514-7418db29089d'::uuid, 'WIDOW', 'Widow'),
	('0d9a0a55-9b4b-4a21-9ecf-1764eb0d91c1'::uuid, 'WILDERNESS, DESERT', 'Wilderness, Desert'),
	('46732ce5-6895-4d23-a9e7-14b75cc631d7'::uuid, 'WOMEN', 'Women'),
	('6e7bacff-eefd-4d31-af94-2d633b3a8258'::uuid, 'WRITING', 'Writing'),
	('a868ba15-6849-4f47-9f3c-b0dbfa212379'::uuid, 'ZEBULUN', 'Zebulun'),
	('b57f86b5-b05c-409c-8669-2ce40d5c7903'::uuid, 'ZELOPHEHAD, DAUGHTERS OF', 'Zelophehad, Daughters of'),
	('9579c2db-0e7b-4569-9ea5-597fada1c549'::uuid, 'ZOOLOGY', 'Zoology')
) AS v(id, old_title, new_title)
WHERE e.id = v.id
	AND e.parent_book_id = '9b02d3d2-fce5-4a73-a144-d6d2fe4ba782'::uuid
	AND e.deleted_at IS NULL
	AND e.essay_title = v.old_title;

-- 2. Merge duplicate Jerome Murphy-O'Connor
UPDATE public.essay_authors ea
SET person_id = 'b5abc4a6-d6ac-5f2d-b8f1-18776c9fc2af'::uuid
WHERE ea.person_id = '746cf31a-d047-4975-b369-54d84ed952fd'::uuid
	AND NOT EXISTS (
		SELECT 1 FROM public.essay_authors x
		WHERE x.essay_id = ea.essay_id AND x.person_id = 'b5abc4a6-d6ac-5f2d-b8f1-18776c9fc2af'::uuid
	);

UPDATE public.book_authors ba
SET person_id = 'b5abc4a6-d6ac-5f2d-b8f1-18776c9fc2af'::uuid
WHERE ba.person_id = '746cf31a-d047-4975-b369-54d84ed952fd'::uuid
	AND NOT EXISTS (
		SELECT 1 FROM public.book_authors x
		WHERE x.book_id = ba.book_id AND x.role = ba.role AND x.person_id = 'b5abc4a6-d6ac-5f2d-b8f1-18776c9fc2af'::uuid
	);

UPDATE public.journal_article_authors ja
SET person_id = 'b5abc4a6-d6ac-5f2d-b8f1-18776c9fc2af'::uuid
WHERE ja.person_id = '746cf31a-d047-4975-b369-54d84ed952fd'::uuid
	AND NOT EXISTS (
		SELECT 1 FROM public.journal_article_authors x
		WHERE x.article_id = ja.article_id AND x.person_id = 'b5abc4a6-d6ac-5f2d-b8f1-18776c9fc2af'::uuid
	);

-- Only retire the duplicate once nothing still points at it.
UPDATE public.people p
SET merged_into_id = 'b5abc4a6-d6ac-5f2d-b8f1-18776c9fc2af'::uuid, deleted_at = now(), updated_at = now()
WHERE p.id = '746cf31a-d047-4975-b369-54d84ed952fd'::uuid
	AND p.deleted_at IS NULL
	AND EXISTS (SELECT 1 FROM public.people c WHERE c.id = 'b5abc4a6-d6ac-5f2d-b8f1-18776c9fc2af'::uuid AND c.deleted_at IS NULL)
	AND NOT EXISTS (SELECT 1 FROM public.essay_authors ea WHERE ea.person_id = p.id)
	AND NOT EXISTS (SELECT 1 FROM public.book_authors ba WHERE ba.person_id = p.id)
	AND NOT EXISTS (SELECT 1 FROM public.journal_article_authors ja WHERE ja.person_id = p.id);

-- 3. DPL 2nd ed. garbled title
UPDATE public.essays
SET essay_title = 'In Christ', updated_at = now()
WHERE id = 'aa88acde-6b90-4b4a-a91f-7e4ad1b41d96'::uuid
	AND parent_book_id = 'c1d69b7a-4b80-41ae-afc4-cb500c567096'::uuid
	AND essay_title = 'November 15, 2022 9:15 AM In Christ';
