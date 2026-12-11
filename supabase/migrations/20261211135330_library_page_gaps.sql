-- Fill missing start/end pages on existing contents rows (no rows added except one ISBE article). Additive: only rows whose page_start is still null are touched.
-- 1) ESV Expository Commentary vols. 1, 4, 5, 6, 7, 10, 11, 12 (Crossway): per-book start and end pages from the printed Contents page of each volume's publisher excerpt PDF
--    (static.crossway.org/excerpts/...). End page = the page before the next entry (last book ends before the Scripture Index). In vol. 11 the Pastoral Epistles
--    introduction (p. 359) is shared by 1-2 Timothy and Titus; 2 Thessalonians therefore ends on p. 358 and 1 Timothy starts at its own heading, p. 371.
-- 2) Two Views on Women in Ministry (Zondervan 2005, rev. ed.): the four main essays; end page = last page of the main essay (the responses follow it).
--    Source: the book's printed Contents page (Koorong product listing).
-- 3) ISBE: the real article "Stones, Precious" (vol. 5, pp. 2856-2862) was missing; "Pearl", "Sapphire", "Beryl", "Emerald", "Diamond", "Jasper", "Amethyst", "Agate",
--    "Chrysoprase" etc. are cross-reference stubs that point to it and stay unloaded. Pages from the same Internet Archive scan used for the original ISBE load.
update public.essays e
set page_start = v.ps, page_end = v.pe, updated_at = now()
from (values
('Genesis–Numbers','1','Genesis','21','434'),
('Genesis–Numbers','1','Exodus','435','816'),
('Genesis–Numbers','1','Leviticus','817','1054'),
('Genesis–Numbers','1','Numbers','1055','1335'),
('Ezra–Job','4','Ezra','17','114'),
('Ezra–Job','4','Nehemiah','115','238'),
('Ezra–Job','4','Esther','239','288'),
('Ezra–Job','4','Job','289','534'),
('Psalms–Song of Solomon','5','Psalms','21','696'),
('Psalms–Song of Solomon','5','Proverbs','697','1004'),
('Psalms–Song of Solomon','5','Ecclesiastes','1005','1116'),
('Psalms–Song of Solomon','5','Song of Songs','1117','1166'),
('Isaiah–Ezekiel','6','Isaiah','19','418'),
('Isaiah–Ezekiel','6','Jeremiah','419','784'),
('Isaiah–Ezekiel','6','Lamentations','785','906'),
('Isaiah–Ezekiel','6','Ezekiel','907','1208'),
('Daniel–Malachi','7','Daniel','17','170'),
('Daniel–Malachi','7','Hosea','171','260'),
('Daniel–Malachi','7','Joel','261','300'),
('Daniel–Malachi','7','Amos','301','370'),
('Daniel–Malachi','7','Obadiah','371','386'),
('Daniel–Malachi','7','Jonah','387','422'),
('Daniel–Malachi','7','Micah','423','502'),
('Daniel–Malachi','7','Nahum','503','532'),
('Daniel–Malachi','7','Habakkuk','533','560'),
('Daniel–Malachi','7','Zephaniah','561','604'),
('Daniel–Malachi','7','Haggai','605','628'),
('Daniel–Malachi','7','Zechariah','629','728'),
('Daniel–Malachi','7','Malachi','729','766'),
('Romans–Galatians','10','Romans','21','208'),
('Romans–Galatians','10','1 Corinthians','209','394'),
('Romans–Galatians','10','2 Corinthians','395','566'),
('Romans–Galatians','10','Galatians','567','652'),
('Ephesians–Philemon','11','Ephesians','17','120'),
('Ephesians–Philemon','11','Philippians','121','194'),
('Ephesians–Philemon','11','Colossians','195','256'),
('Ephesians–Philemon','11','1 Thessalonians','257','316'),
('Ephesians–Philemon','11','2 Thessalonians','317','358'),
('Ephesians–Philemon','11','1 Timothy','371','452'),
('Ephesians–Philemon','11','2 Timothy','453','496'),
('Ephesians–Philemon','11','Titus','497','526'),
('Ephesians–Philemon','11','Philemon','527','550'),
('Hebrews–Revelation','12','Hebrews','17','218'),
('Hebrews–Revelation','12','James','219','286'),
('Hebrews–Revelation','12','1 Peter','287','362'),
('Hebrews–Revelation','12','2 Peter','363','410'),
('Hebrews–Revelation','12','1 John','411','474'),
('Hebrews–Revelation','12','2 John','475','486'),
('Hebrews–Revelation','12','3 John','487','500'),
('Hebrews–Revelation','12','Jude','501','524'),
('Hebrews–Revelation','12','Revelation','525','754')
) as v(btitle, vol, etitle, ps, pe)
join public.books b on b.title = v.btitle and b.volume_number = v.vol and b.publisher = 'Crossway' and b.deleted_at is null
where e.parent_book_id = b.id and e.essay_title = v.etitle and e.deleted_at is null and e.page_start is null;

update public.essays e
set page_start = v.ps, page_end = v.pe, updated_at = now()
from (values
('Women in Ministry: An Egalitarian Perspective','19','104'),
('Women in Ministry: A Complementarian Perspective','121','184'),
('Women in Ministry: Another Egalitarian Perspective','203','248'),
('Women in Ministry: Another Complementarian Perspective','263','322')
) as v(etitle, ps, pe)
where e.parent_book_id = '20da3307-1e04-45d5-a6c7-f53a88365cca'::uuid and e.essay_title = v.etitle and e.deleted_at is null and e.page_start is null;

insert into public.essays (id, parent_book_id, essay_title, page_start, page_end, created_by)
select md5('isbe-5-stones-precious')::uuid, 'de1b01f4-fe3e-5e9e-b73e-8f3bb9f8a60b'::uuid, 'Stones, Precious', '2856', '2862', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where exists (select 1 from public.books b where b.id = 'de1b01f4-fe3e-5e9e-b73e-8f3bb9f8a60b'::uuid)
  and not exists (select 1 from public.essays e where e.parent_book_id = 'de1b01f4-fe3e-5e9e-b73e-8f3bb9f8a60b'::uuid and e.essay_title = 'Stones, Precious' and e.deleted_at is null);
