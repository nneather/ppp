-- Anchor Bible Dictionary (1992) article list, follow-up: signed articles whose index line carries a "See also" note (missed by the first pass).
-- Source: Kevin P. Edgecomb, "Anchor Bible Dictionary Index" (ABD Article Index), https://www.bombaxo.com/anchor-bible-dictionary-index/
-- Titles, volume:page ranges and contributors only (no article text). Translators omitted (essay_authors role is 'author' only).
-- Idempotent: skips titles already present in the same volume; additive inserts only.
insert into public.people (id, first_name, middle_name, last_name, suffix, created_by)
select v.id::uuid, v.f, v.m, v.l, v.s, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid from (values
('66703526-5f20-5109-bcd1-b0ec943b491b','David','L.','Balch',NULL),
('de2675c8-570b-5a22-b6c6-d27918e421d0','William','S.','Morrow',NULL)
) v(id,f,m,l,s) where not exists (select 1 from public.people p where p.id = v.id::uuid);
create temp table abd_src2 (vol int, ord int, title text, ps text, pe text, authors uuid[]);
insert into abd_src2 values
(1,100200,'Alalakh','142','145','{46ca2831-41e1-5bc4-9b75-d22660dcc46b}'),
(1,100347,'Apollyon','301','302','{f4762df1-48fa-5cde-8f71-26b3468046af}'),
(1,100464,'Ashdod (PLACE)','477','482','{f7fa0fba-adf9-5ad3-b7e5-d5fa95c82d18}'),
(1,100552,'Azotus (PLACE)','541','542','{7b0b1f1b-210e-5508-8c78-357522324f34}'),
(1,100609,'Bannas (PERSON)','581',NULL,'{655b9df5-8268-597b-9ed6-18202ecfdc73}'),
(1,100768,'Beth-Shan (PLACE)','693','696','{da475de2-8b38-5e33-84b7-20672c001741}'),
(1,100935,'Cheluhi (PERSON)','895',NULL,'{f2128a48-823f-51b4-b92a-f38bc8a5ce96}'),
(2,101120,'Dead Sea Scrolls','85','101','{303fabdb-5605-570f-ade1-16561fd8741b}'),
(2,101128,'Debir (PLACE) 2-3','112','113','{11eca0b4-8f96-5451-a490-f62db2081a3b}'),
(2,101132,'Decision, Valley of (PLACE)','121',NULL,'{86af00b3-4d04-5901-905a-f25e96c0b3b8}'),
(2,101183,'Discharge','204','207','{8670b966-5dc5-532d-8bc6-61cdb9d8522f,2e77c118-e7c6-576d-bd48-9cf02074e952}'),
(2,101417,'Ephraim (PLACE)','556',NULL,'{d9928237-19fc-56df-b8e4-665bc2f8aa9a}'),
(2,101454,'Eshtemoa (PERSON)','617',NULL,'{4b5c361e-589b-5094-a2f5-7d4f89ff5ed5}'),
(2,101459,'Essenes','619','626','{303fabdb-5605-570f-ade1-16561fd8741b}'),
(2,101549,'Forgiveness: Early Judaism','833','835','{a390094c-e4ae-4b02-b605-99993fb5806d}'),
(2,101614,'Gazzam (PERSON)','921',NULL,'{abcfb093-95d6-5ae1-ae73-41ad3bd53aae}'),
(3,101735,'Ha-Eleph (PLACE)','1',NULL,'{6f2fc452-f5d3-5088-99c3-3064bbc99fa6}'),
(3,101740,'Habiru, Hapiru','6','10','{5dbf08a4-857c-50f2-9cf3-b40ce1a4d4e9}'),
(3,101760,'Hagabah (PERSON)','18',NULL,'{abcfb093-95d6-5ae1-ae73-41ad3bd53aae}'),
(3,101761,'Hagar (PERSON)','18','19','{7ec39008-3076-570d-98ff-daa28f4f46a5}'),
(3,101832,'Harim (PERSON)','60',NULL,'{abcfb093-95d6-5ae1-ae73-41ad3bd53aae}'),
(3,101868,'Haustafeln','80','81','{b9618adc-ef5b-5f8b-bf3b-2f9091053f1d}'),
(3,102041,'Household Codes','318','320','{66703526-5f20-5109-bcd1-b0ec943b491b}'),
(3,102058,'Huram (PERSON)','335',NULL,'{460fbc75-0661-514c-88c5-5ff5c0557703}'),
(3,102112,'Incarnation','397','404','{334cc2ec-da4a-5a21-ba8a-96051a2b6d0f}'),
(3,102126,'Iotape (PLACE)','444','445','{78f3c99c-ed28-5042-a7ea-cab07780a627}'),
(4,102590,'Kethib and Qere','24','30','{de2675c8-570b-5a22-b6c6-d27918e421d0}'),
(4,102743,'Lord’s Supper','362','372','{37907524-65f7-529e-af86-989483bffc4e}'),
(4,103070,'Mishmannah (PERSON)','871',NULL,'{5f26bc9c-6c70-4459-a0e8-0d788d211405}'),
(4,103199,'Nebo, Mount (PLACE)','1056','1058','{3d5a1e2a-26bf-51a7-b6aa-3a5800b7a34e}'),
(5,103554,'Porch','424',NULL,'{4dadf15c-c3e0-4082-adcf-4b2ce522408f}'),
(5,103598,'Pul (PERSON)','546',NULL,'{e18e5676-af03-58bf-b269-5287ab999f1c}'),
(5,103876,'Seilun, Khirbet (M.R. 177162)','1069','1072','{48ed7f21-4293-5e64-9304-5a2fc5c6b864}'),
(5,104037,'Shiloh (PLACE)','1213','1215','{c6fde6c7-074f-5d26-9415-29769e0ba3a6}');
create temp table abd_books2 (vol int, book_id uuid);
insert into abd_books2 values (1,'96027142-d8fc-4d27-bf0e-8df7cc48cb8e'::uuid),(2,'35acfe37-9ca7-4dd6-a193-55632a0f2a2f'::uuid),(3,'1df466cb-6ce7-424c-8ff9-c8fe24259f71'::uuid),(4,'6347dff7-9efd-4985-9fbd-eb4a6c11b44a'::uuid),(5,'035fe18a-e02b-4702-87a6-fa8eeb5faf01'::uuid),(6,'7ead2a71-f664-4d9d-b59a-8a1946d91249'::uuid);
insert into public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
select s.title, b.book_id, s.ps, s.pe, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
       timestamptz '2026-12-11 04:00:00+00' + (s.ord * interval '1 millisecond'),
       timestamptz '2026-12-11 04:00:00+00' + (s.ord * interval '1 millisecond')
from abd_src2 s join abd_books2 b on b.vol = s.vol
where not exists (select 1 from public.essays e where e.parent_book_id = b.book_id and e.essay_title = s.title and e.deleted_at is null);
insert into public.essay_authors (essay_id, person_id, role, sort_order)
select e.id, a.pid, 'author', a.n::int - 1
from abd_src2 s join abd_books2 b on b.vol = s.vol
join public.essays e on e.parent_book_id = b.book_id and e.essay_title = s.title and e.created_at = timestamptz '2026-12-11 04:00:00+00' + (s.ord * interval '1 millisecond')
cross join lateral unnest(s.authors) with ordinality a(pid, n)
on conflict do nothing;
-- Clean two vol 3 titles from the first pass that kept the index's "See also" note.
update public.essays set essay_title = 'Herakles (DEITY)', updated_at = now()
 where parent_book_id = '1df466cb-6ce7-424c-8ff9-c8fe24259f71' and essay_title = 'Herakles (DEITY) See also Hercules (DEITY)';
update public.essays set essay_title = 'Hercules (DEITY)', updated_at = now()
 where parent_book_id = '1df466cb-6ce7-424c-8ff9-c8fe24259f71' and essay_title = 'Hercules (DEITY) See also Herakles (DEITY)';
