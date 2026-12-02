-- library_audit_batch2: owner yes on audit batch 2 (2026-12-02).
-- En dashes in number ranges, multi-volume set titles, IVP print ISBNs,
-- impossible import years, series volume numbers, Getting the Message as two
-- editions, Genealogy of Morals merge, To Seek and to Save genre.
-- Idempotent: every UPDATE is guarded on the old value. DML-only. No hard deletes.

-- 1. En dash in number ranges (house style).
UPDATE public.books SET title = '1–2 Thessalonians', updated_at = now() WHERE id = '81d0dda9-0312-4c24-a894-7389d2181037'::uuid AND deleted_at IS NULL AND title = '1-2 Thessalonians';
UPDATE public.books SET title = 'Genesis 1–4: A Linguistic, Literary, and Theological Commentary', updated_at = now() WHERE id = 'b00d9b63-ef8a-4cd8-b192-1cae4a021519'::uuid AND deleted_at IS NULL AND title = 'Genesis 1-4: A Linguistic, Literary, and Theological Commentary';
UPDATE public.books SET title = '1–3 John', updated_at = now() WHERE id = 'f607a8ab-1f21-469d-9510-d482e8643962'::uuid AND deleted_at IS NULL AND title = '1-3 John';
UPDATE public.books SET title = '1–2 Chronicles', updated_at = now() WHERE id = '62d8cfd1-2f04-42f3-9f04-2a3da11d65b3'::uuid AND deleted_at IS NULL AND title = '1-2 Chronicles';
UPDATE public.books SET title = 'Showing the Spirit: A Theological Exposition of 1 Corinthians 12–14', updated_at = now() WHERE id = '2e3caafb-f23b-46f2-850c-63cf3a5e98a1'::uuid AND deleted_at IS NULL AND title = 'Showing the Spirit: A Theological Exposition of 1 Corinthians 12-14';
UPDATE public.books SET title = 'Acts 14–28; Romans 1–16', updated_at = now() WHERE id = '48bacc35-af3d-4623-91af-f5585c867a4b'::uuid AND deleted_at IS NULL AND title = 'Acts 14-28; Romans 1-16';
UPDATE public.books SET title = 'Acts 1–9:42', updated_at = now() WHERE id = 'dd4036c2-7e7d-4418-b03e-ac6d26bcc4a4'::uuid AND deleted_at IS NULL AND title = 'Acts 1-9:42';
UPDATE public.books SET title = '1–2 Kings', updated_at = now() WHERE id = '3bf43427-28e0-4531-a37b-cd4118715230'::uuid AND deleted_at IS NULL AND title = '1-2 Kings';
UPDATE public.books SET title = 'The Pennsylvania Germans 1891–1965', updated_at = now() WHERE id = '7194f33d-909f-4509-ab9f-23ab645c252b'::uuid AND deleted_at IS NULL AND title = 'The Pennsylvania Germans 1891-1965';
UPDATE public.books SET title = 'Hebrews 1–8', updated_at = now() WHERE id = '8e1bc376-48b3-42d5-9613-ef350ea80a0b'::uuid AND deleted_at IS NULL AND title = 'Hebrews 1-8';
UPDATE public.books SET title = 'Hebrews 9–13', updated_at = now() WHERE id = '629f5036-be6a-40f1-8134-773ce275c070'::uuid AND deleted_at IS NULL AND title = 'Hebrews 9-13';
UPDATE public.books SET title = '1–2 Corinthians', updated_at = now() WHERE id = 'f0f413e1-be3b-42e7-8235-bbaee76d5df4'::uuid AND deleted_at IS NULL AND title = '1-2 Corinthians';
UPDATE public.books SET title = 'Psalms 93–150', updated_at = now() WHERE id = 'b82e4d27-8ee8-447a-85bd-7632b08d5476'::uuid AND deleted_at IS NULL AND title = 'Psalms 93-150';
UPDATE public.books SET title = 'Genesis 1–11:26', updated_at = now() WHERE id = '30823ebe-cac9-497f-84a1-d5a5802cf7fb'::uuid AND deleted_at IS NULL AND title = 'Genesis 1-11:26';
UPDATE public.books SET title = 'Psalms 36–92', updated_at = now() WHERE id = '21fbb41d-a83c-4ae8-8288-c90e258157e1'::uuid AND deleted_at IS NULL AND title = 'Psalms 36-92';
UPDATE public.books SET title = 'Jeremiah 48–52; Lamentations; Ezekiel 1–12', updated_at = now() WHERE id = '3ded3928-a7b0-4926-8c44-92a2e6e8e9ec'::uuid AND deleted_at IS NULL AND title = 'Jeremiah 48-52; Lamentations; Ezekiel 1-12';
UPDATE public.books SET title = 'Isaiah 1–32', updated_at = now() WHERE id = '4beef45a-d742-4d8f-9b23-020e8702a42a'::uuid AND deleted_at IS NULL AND title = 'Isaiah 1-32';
UPDATE public.books SET title = 'Jeremiah 1–19', updated_at = now() WHERE id = '530feacb-05be-4e70-b496-f4f4d4639f14'::uuid AND deleted_at IS NULL AND title = 'Jeremiah 1-19';
UPDATE public.books SET title = 'Daniel 7–12; Hosea', updated_at = now() WHERE id = '70ae1833-8d4b-4826-b828-35c2179d94e7'::uuid AND deleted_at IS NULL AND title = 'Daniel 7-12; Hosea';
UPDATE public.books SET title = 'Isaiah 33–66', updated_at = now() WHERE id = '7772aedc-0d45-42d1-9f08-24be6282d972'::uuid AND deleted_at IS NULL AND title = 'Isaiah 33-66';
UPDATE public.books SET title = 'Joshua/Psalms 1–35', updated_at = now() WHERE id = '8d3cd5ac-00ab-451e-8585-97a73d7bde78'::uuid AND deleted_at IS NULL AND title = 'Joshua/Psalms 1-35';
UPDATE public.books SET title = 'Commentary on a Harmony of Matthew, Mark, Luke; John 1–11', updated_at = now() WHERE id = 'a21f8f78-e6f7-4e88-980e-9fd44ce86a50'::uuid AND deleted_at IS NULL AND title = 'Commentary on a Harmony of Matthew, Mark, Luke; John 1-11';
UPDATE public.books SET title = 'John 12–21; Acts 1–13', updated_at = now() WHERE id = 'c4a509f4-8f2c-42de-9c82-d6645531299f'::uuid AND deleted_at IS NULL AND title = 'John 12-21; Acts 1-13';
UPDATE public.books SET title = 'Ezekiel 13–20 & Daniel 1–6', updated_at = now() WHERE id = 'f2ef6fa7-f9a4-4d9d-a19b-ff590529a906'::uuid AND deleted_at IS NULL AND title = 'Ezekiel 13-20 & Daniel 1-6';
UPDATE public.books SET title = 'Abraham Lincoln: Speeches and Writings 1859–1865', updated_at = now() WHERE id = '66cad930-dbde-4b20-b21f-7c9a6f92ef04'::uuid AND deleted_at IS NULL AND title = 'Abraham Lincoln: Speeches and Writings 1859-1865';
UPDATE public.books SET title = '1–3 John', updated_at = now() WHERE id = '5180e59b-10ca-409e-bdba-f87d3cef2ac6'::uuid AND deleted_at IS NULL AND title = '1-3 John';
UPDATE public.books SET title = 'Jeremiah 20–47', updated_at = now() WHERE id = '5c66ccb7-ac03-402c-affe-4a280280597b'::uuid AND deleted_at IS NULL AND title = 'Jeremiah 20-47';
UPDATE public.books SET title = 'Psalms 101–150', updated_at = now() WHERE id = 'c32038b2-3b05-4261-8f6a-6b585bb09ad8'::uuid AND deleted_at IS NULL AND title = 'Psalms 101-150';
UPDATE public.books SET title = 'Psalms 1–50', updated_at = now() WHERE id = '455173d4-2c42-4c76-ab7d-07e9eeb2caad'::uuid AND deleted_at IS NULL AND title = 'Psalms 1-50';
UPDATE public.books SET title = 'Die Stimme des Menschen: Briefe und Aufzeichnungen aus der ganzen Welt 1939–1945', updated_at = now() WHERE id = 'f586e1b0-cc6a-4374-bfd1-bbd7c743f2f9'::uuid AND deleted_at IS NULL AND title = 'Die Stimme des Menschen: Briefe und Aufzeichnungen aus der ganzen Welt 1939-1945';
UPDATE public.books SET title = 'Erlebte Weltgeschichte 1869–1953', updated_at = now() WHERE id = '0610730f-c764-43eb-8fcb-a493785de2c2'::uuid AND deleted_at IS NULL AND title = 'Erlebte Weltgeschichte 1869-1953';
UPDATE public.books SET title = 'Genesis 16–50', updated_at = now() WHERE id = '86ac95b4-912f-4ff9-bd99-c8b3c750aaf7'::uuid AND deleted_at IS NULL AND title = 'Genesis 16-50';
UPDATE public.books SET title = 'Genesis 1–15', updated_at = now() WHERE id = 'ef33ad69-2b4a-48e4-8ac5-ba4c1f75120f'::uuid AND deleted_at IS NULL AND title = 'Genesis 1-15';
UPDATE public.books SET title = 'Der erste Brief an die Korinther Teilband 3: 1 Kor 11,17–14,40', updated_at = now() WHERE id = 'bf83e2c1-52b4-4373-8858-8362390385fb'::uuid AND deleted_at IS NULL AND title = 'Der erste Brief an die Korinther Teilband 3: 1 Kor 11,17 - 14,40';
UPDATE public.books SET title = 'Puritan Political Ideas 1558–1794', updated_at = now() WHERE id = '86c5b054-7262-4a7e-a1c2-e90cf9b1fc9e'::uuid AND deleted_at IS NULL AND title = 'Puritan Political Ideas 1558-1794';
UPDATE public.books SET subtitle = 'An Interpretation and Application of 1 Timothy 2:9–15', updated_at = now() WHERE id = 'ec9dd6ce-6a6f-44d7-af59-d713a4ecf2af'::uuid AND deleted_at IS NULL AND subtitle = 'An Interpretation and Application of 1 Timothy 2:9-15';
UPDATE public.books SET title = 'Abraham Lincoln: Speeches and Writings 1832–1858', updated_at = now() WHERE id = '61975051-baf6-4a2d-9b79-1beeafabd26b'::uuid AND deleted_at IS NULL AND title = 'Abraham Lincoln: Speeches and Writings 1832-1858';
UPDATE public.books SET subtitle = 'Clerical Friendship in the Anglo-American Puritan Community, 1610–1692', updated_at = now() WHERE id = '7d237304-e1ab-4e87-b319-9f1978d77076'::uuid AND deleted_at IS NULL AND subtitle = 'Clerical Friendship in the Anglo-American Puritan Community, 1610-1692';
UPDATE public.books SET title = 'Fighting Fire with Fire: Community Formation in 1 Corinthians 12–14', updated_at = now() WHERE id = '830d1ab6-fd8d-4610-9eee-bf11a47d7e8e'::uuid AND deleted_at IS NULL AND title = 'Fighting Fire with Fire: Community Formation in 1 Corinthians 12-14';
UPDATE public.books SET title = 'Haggai, Zechariah 1–8', updated_at = now() WHERE id = 'b11e6c21-2593-4f00-b7c8-85dc431ee21f'::uuid AND deleted_at IS NULL AND title = 'Haggai, Zechariah 1-8';
UPDATE public.books SET title = '1 Corinthians 12–14: The Use of a Text for Christian Worship', updated_at = now() WHERE id = '42b77bf4-bf6e-4961-b943-918158a1be32'::uuid AND deleted_at IS NULL AND title = '1 Corinthians 12-14: The Use of a Text for Christian Worship';
UPDATE public.books SET title = 'Genesis 11:27–50:26', updated_at = now() WHERE id = '9d656960-fe0b-4c95-8483-93f7ec0d3950'::uuid AND deleted_at IS NULL AND title = 'Genesis 11:27-50:26';

-- 2. Multi-volume sets: article first, volume in volume_number.
UPDATE public.books SET title = 'The Life of John Marshall', volume_number = COALESCE(volume_number, '1'), updated_at = now() WHERE id = '1b2a9ca7-6eb5-4e3f-a4a8-2b42a2daaa08'::uuid AND deleted_at IS NULL AND title = 'Life of John Marshall, The Vol I';
UPDATE public.books SET title = 'The Life of John Marshall', volume_number = COALESCE(volume_number, '2'), updated_at = now() WHERE id = 'bf2a9407-a3d3-4fef-a105-1355e9f86a19'::uuid AND deleted_at IS NULL AND title = 'Life of John Marshall, The Vol II';
UPDATE public.books SET title = 'The Life of John Marshall', volume_number = COALESCE(volume_number, '3'), updated_at = now() WHERE id = 'dd75baae-c512-473d-ac3e-b166d08f37c4'::uuid AND deleted_at IS NULL AND title = 'Life of John Marshall, The Vol III';
UPDATE public.books SET title = 'The Life of John Marshall', volume_number = COALESCE(volume_number, '4'), updated_at = now() WHERE id = 'd8824370-eed4-486e-9f84-6da639908167'::uuid AND deleted_at IS NULL AND title = 'Life of John Marshall, The Vol IV';
UPDATE public.books SET title = 'The Annotated Shakespeare', volume_number = COALESCE(volume_number, '1'), updated_at = now() WHERE id = 'a315be6d-2a00-4b3d-9b3e-d8ea1adf6c0f'::uuid AND deleted_at IS NULL AND title = 'Annotated Shakespeare, The vol I';
UPDATE public.books SET title = 'The Annotated Shakespeare', volume_number = COALESCE(volume_number, '2'), updated_at = now() WHERE id = 'dcfa8cf7-131b-4661-98e3-e4551f37e7c1'::uuid AND deleted_at IS NULL AND title = 'Annotated Shakespeare, The vol II';
UPDATE public.books SET title = 'The Annotated Shakespeare', volume_number = COALESCE(volume_number, '3'), updated_at = now() WHERE id = 'd89bf8e4-d5f4-44fa-8eb1-3b54333594ae'::uuid AND deleted_at IS NULL AND title = 'Annotated Shakespeare, The vol III';
UPDATE public.books SET title = 'The Works of John Bunyan', volume_number = COALESCE(volume_number, '1'), updated_at = now() WHERE id = '3c0919ea-1f4c-43e8-afa4-e5b2b3fe8709'::uuid AND deleted_at IS NULL AND title = 'Works of John Bunyan, The Vol. I';
UPDATE public.books SET title = 'The Works of John Bunyan', volume_number = COALESCE(volume_number, '2'), updated_at = now() WHERE id = '246e0fd3-51ac-4b62-93ca-59c12082800a'::uuid AND deleted_at IS NULL AND title = 'Works of John Bunyan, The Vol. II';
UPDATE public.books SET title = 'The Works of John Bunyan', volume_number = COALESCE(volume_number, '3'), updated_at = now() WHERE id = '76c4e12d-c95d-4968-bae2-d94d139a989b'::uuid AND deleted_at IS NULL AND title = 'Works of John Bunyan, The Vol. III';

-- 3. IVP ebook ISBNs -> print ISBNs (Open Library / IVP).
UPDATE public.books SET isbn = '9780830841509', updated_at = now() WHERE id = '29c7eca7-b388-4ac6-8a04-5839300b4c99'::uuid AND deleted_at IS NULL AND isbn = '9780830873807';
UPDATE public.books SET isbn = '9780830842971', updated_at = now() WHERE id = '9b7b56c1-20ff-4cd5-ba82-47d892d5fe0b'::uuid AND deleted_at IS NULL AND isbn = '9780830873708';
UPDATE public.books SET isbn = '9780830842841', updated_at = now() WHERE id = '5efabe52-5fb9-40fb-8d65-3e5dc75ae5e2'::uuid AND deleted_at IS NULL AND isbn = '9780830895861';
UPDATE public.books SET isbn = '9780830851522', year = 2017, updated_at = now() WHERE id = '53838d40-5fce-40ee-a3b1-772fd3df4d9b'::uuid AND deleted_at IS NULL AND isbn = '9780830873135';
UPDATE public.books SET isbn = '9780830851423', updated_at = now() WHERE id = '574d07e5-db4c-48e7-a379-18fdebc73665'::uuid AND deleted_at IS NULL AND isbn = '9780830893430';
UPDATE public.books SET isbn = '9780830836833', updated_at = now() WHERE id = 'd0921726-66d2-4327-95b1-11d4085d6ed4'::uuid AND deleted_at IS NULL AND isbn = '9780830896943';

-- 4. Impossible import years: first publication into original_year, printing year cleared and flagged for the shelf pass.
UPDATE public.books SET year = NULL, original_year = COALESCE(original_year, 1719), needs_review = true, updated_at = now() WHERE id = '51d862d8-1321-411f-bb18-9f39b769b84d'::uuid AND deleted_at IS NULL AND year = 1686;
UPDATE public.books SET year = NULL, original_year = COALESCE(original_year, 1880), needs_review = true, updated_at = now() WHERE id = '900c3f83-3d33-4739-bfe8-496dce3f4237'::uuid AND deleted_at IS NULL AND year = 1800;
UPDATE public.books SET year = NULL, original_year = COALESCE(original_year, 1859), needs_review = true, updated_at = now() WHERE id = '52b6d73a-db0c-44e7-83dd-16c05a9a4da9'::uuid AND deleted_at IS NULL AND year = 1800;
UPDATE public.books SET year = NULL, original_year = COALESCE(original_year, 1838), needs_review = true, updated_at = now() WHERE id = '8402b538-3427-405d-92cc-aa6ce9e3f3f4'::uuid AND deleted_at IS NULL AND year = 1822;
UPDATE public.books SET year = NULL, original_year = COALESCE(original_year, 1925), needs_review = true, updated_at = now() WHERE id = '595d0743-f117-4337-8c6d-1339479c985d'::uuid AND deleted_at IS NULL AND year = 1920;
UPDATE public.books SET year = NULL, original_year = COALESCE(original_year, 1949), needs_review = true, updated_at = now() WHERE id = '1993daa1-7a20-4ad4-a167-cd1d6f7f5d25'::uuid AND deleted_at IS NULL AND year = 1940;
UPDATE public.books SET year = NULL, original_year = COALESCE(original_year, 1623), needs_review = true, updated_at = now() WHERE id = '3d6fb85d-396d-4410-bf64-d02d1d025819'::uuid AND deleted_at IS NULL AND year = 1508;
UPDATE public.books SET year = NULL, original_year = COALESCE(original_year, 1908), needs_review = true, updated_at = now() WHERE id = '03a5edaf-ef60-4817-a0ac-03fd1d135da7'::uuid AND deleted_at IS NULL AND year = 1874;
UPDATE public.books SET year = NULL, original_year = COALESCE(original_year, 1869), needs_review = true, updated_at = now() WHERE id = '9facc701-f8d7-4892-bdc4-2e84d31f0010'::uuid AND deleted_at IS NULL AND year = 1864;
UPDATE public.books SET year = NULL, original_year = COALESCE(original_year, 1852), needs_review = true, updated_at = now() WHERE id = '67b1486c-386b-48c6-9344-3dc9d3722b33'::uuid AND deleted_at IS NULL AND year = 1850;
UPDATE public.books SET year = NULL, original_year = COALESCE(original_year, NULL), needs_review = true, updated_at = now() WHERE id = '057d5c01-b8b5-4556-821f-a7b8fa33a2d3'::uuid AND deleted_at IS NULL AND year = 1476;
UPDATE public.books SET year = NULL, original_year = COALESCE(original_year, NULL), needs_review = true, updated_at = now() WHERE id = 'aa79179b-589d-4795-8405-cb8b76252cb2'::uuid AND deleted_at IS NULL AND year = 1823;

-- 5. Series volume numbers (IVP / Zondervan / SBL Central).
UPDATE public.books SET volume_number = '48', updated_at = now() WHERE id = '2e1cb560-b192-4ddd-9a36-3412b06f6d28'::uuid AND deleted_at IS NULL AND volume_number IS NULL;
UPDATE public.books SET volume_number = '44A', updated_at = now() WHERE id = 'ac63b0a9-9683-44a2-a843-243731ef0101'::uuid AND deleted_at IS NULL AND volume_number IS NULL;
UPDATE public.books SET volume_number = '12', updated_at = now() WHERE id = 'b5c1a019-c5d1-4b75-b414-cf48ad9a3fb1'::uuid AND deleted_at IS NULL AND volume_number IS NULL;

-- 6a. Getting the Message: owner has both editions. 1996 row = first edition;
-- the blank row becomes the revised edition (P&R 2022, 9781629950143).
UPDATE public.books SET subtitle = 'A Plan for Interpreting and Applying the Bible', edition = 'First', updated_at = now()
WHERE id = '65bcb84d-26ba-404f-8516-e1d5b45fda2e'::uuid AND deleted_at IS NULL AND subtitle IS NULL AND edition IS NULL;
UPDATE public.books SET subtitle = 'A Plan for Interpreting and Applying the Bible', edition = 'Revised',
	publisher = 'P&R Publishing', publisher_id = '3f755afa-ccba-44e7-a33a-f271d40f4e1b'::uuid, publisher_location = 'Phillipsburg, NJ',
	year = 2022, original_year = 1996, isbn = '9781629950143', owned = true, updated_at = now()
WHERE id = '64bb92f1-63de-4bc2-ab52-060164fc62f9'::uuid AND deleted_at IS NULL AND isbn IS NULL AND publisher IS NULL;

-- 6b. Genealogy of Morals: keep the correctly spelled row, take the misspelled
-- row's 1989 Vintage printing year (1887 is first publication), move its one
-- metadata proposal, then soft-delete it. Both rows credit the same Nietzsche.
UPDATE public.books SET year = 1989, original_year = 1887, updated_at = now()
WHERE id = 'abacdf9e-7f9a-4515-bb98-75e135837d79'::uuid AND deleted_at IS NULL AND year = 1887 AND original_year IS NULL;
UPDATE public.book_metadata_proposals SET book_id = 'abacdf9e-7f9a-4515-bb98-75e135837d79'::uuid
WHERE book_id = '1fc2b849-15a0-4e9f-8c02-0f4b59047aaa'::uuid;
INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT 'abacdf9e-7f9a-4515-bb98-75e135837d79'::uuid, ba.person_id, ba.role, ba.sort_order
FROM public.book_authors ba
WHERE ba.book_id = '1fc2b849-15a0-4e9f-8c02-0f4b59047aaa'::uuid
	AND NOT EXISTS (SELECT 1 FROM public.book_authors k WHERE k.book_id = 'abacdf9e-7f9a-4515-bb98-75e135837d79'::uuid AND k.person_id = ba.person_id AND k.role = ba.role);
UPDATE public.books SET deleted_at = now(), updated_at = now()
WHERE id = '1fc2b849-15a0-4e9f-8c02-0f4b59047aaa'::uuid AND deleted_at IS NULL AND title = 'The Geneology of Morals';

-- 7. To Seek and to Save (Ferguson): Devotional.
UPDATE public.books SET genre = 'Devotional', updated_at = now()
WHERE id = '378f722a-4a83-4125-ba9f-080d7b13e1f2'::uuid AND deleted_at IS NULL AND genre IS NULL;
