-- Josephus, The Complete Works (Kregel, 1999; Whiston translation): the works and their books.
-- Source: table of contents of Whiston's translation, Christian Classics Ethereal Library, https://www.ccel.org/ccel/josephus/complete.toc.html
-- Titles only (no Kregel page numbers in the source). Josephus is credited as author and William Whiston as translator.
-- Idempotent additive insert.

insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Flavius', NULL, 'Josephus', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Flavius' and p.middle_name is not distinct from NULL and p.last_name = 'Josephus' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'William', NULL, 'Whiston', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'William' and p.middle_name is not distinct from NULL and p.last_name = 'Whiston' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
select v.t, 'c1dff6bc-546d-48e2-bdad-99e2ff93dde2'::uuid, v.ps, v.pe, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
       timestamptz '2026-12-11 07:10:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 07:10:00+00' + (v.o * interval '1 millisecond')
from (values
(0,'Life of Flavius Josephus',NULL,NULL),
(1,'Antiquities of the Jews: Preface',NULL,NULL),
(2,'Antiquities of the Jews, Book I',NULL,NULL),
(3,'Antiquities of the Jews, Book II',NULL,NULL),
(4,'Antiquities of the Jews, Book III',NULL,NULL),
(5,'Antiquities of the Jews, Book IV',NULL,NULL),
(6,'Antiquities of the Jews, Book V',NULL,NULL),
(7,'Antiquities of the Jews, Book VI',NULL,NULL),
(8,'Antiquities of the Jews, Book VII',NULL,NULL),
(9,'Antiquities of the Jews, Book VIII',NULL,NULL),
(10,'Antiquities of the Jews, Book IX',NULL,NULL),
(11,'Antiquities of the Jews, Book X',NULL,NULL),
(12,'Antiquities of the Jews, Book XI',NULL,NULL),
(13,'Antiquities of the Jews, Book XII',NULL,NULL),
(14,'Antiquities of the Jews, Book XIII',NULL,NULL),
(15,'Antiquities of the Jews, Book XIV',NULL,NULL),
(16,'Antiquities of the Jews, Book XV',NULL,NULL),
(17,'Antiquities of the Jews, Book XVI',NULL,NULL),
(18,'Antiquities of the Jews, Book XVII',NULL,NULL),
(19,'Antiquities of the Jews, Book XVIII',NULL,NULL),
(20,'Antiquities of the Jews, Book XIX',NULL,NULL),
(21,'Antiquities of the Jews, Book XX',NULL,NULL),
(22,'The Wars of the Jews: Preface',NULL,NULL),
(23,'The Wars of the Jews, Book I',NULL,NULL),
(24,'The Wars of the Jews, Book II',NULL,NULL),
(25,'The Wars of the Jews, Book III',NULL,NULL),
(26,'The Wars of the Jews, Book IV',NULL,NULL),
(27,'The Wars of the Jews, Book V',NULL,NULL),
(28,'The Wars of the Jews, Book VI',NULL,NULL),
(29,'The Wars of the Jews, Book VII',NULL,NULL),
(30,'Against Apion, Book I',NULL,NULL),
(31,'Against Apion, Book II',NULL,NULL),
(32,'Extract from Josephus''s Discourse to the Greeks Concerning Hades',NULL,NULL)
) v(o, t, ps, pe)
where not exists (select 1 from public.essays e where e.parent_book_id = 'c1dff6bc-546d-48e2-bdad-99e2ff93dde2'::uuid and lower(e.essay_title) = lower(v.t) and e.deleted_at is null);
insert into public.essay_authors (essay_id, person_id, role, sort_order)
select e.id, (select p.id from public.people p where p.first_name is not distinct from a.f and p.middle_name is not distinct from a.m and p.last_name = a.l and p.suffix is not distinct from a.x and p.deleted_at is null order by p.created_at limit 1), a.role, a.so
from (values
('Life of Flavius Josephus','Flavius',NULL,'Josephus',NULL,'author',0),
('Life of Flavius Josephus','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews: Preface','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews: Preface','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book I','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book I','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book II','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book II','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book III','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book III','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book IV','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book IV','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book V','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book V','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book VI','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book VI','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book VII','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book VII','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book VIII','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book VIII','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book IX','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book IX','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book X','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book X','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book XI','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book XI','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book XII','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book XII','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book XIII','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book XIII','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book XIV','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book XIV','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book XV','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book XV','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book XVI','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book XVI','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book XVII','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book XVII','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book XVIII','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book XVIII','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book XIX','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book XIX','William',NULL,'Whiston',NULL,'translator',1),
('Antiquities of the Jews, Book XX','Flavius',NULL,'Josephus',NULL,'author',0),
('Antiquities of the Jews, Book XX','William',NULL,'Whiston',NULL,'translator',1),
('The Wars of the Jews: Preface','Flavius',NULL,'Josephus',NULL,'author',0),
('The Wars of the Jews: Preface','William',NULL,'Whiston',NULL,'translator',1),
('The Wars of the Jews, Book I','Flavius',NULL,'Josephus',NULL,'author',0),
('The Wars of the Jews, Book I','William',NULL,'Whiston',NULL,'translator',1),
('The Wars of the Jews, Book II','Flavius',NULL,'Josephus',NULL,'author',0),
('The Wars of the Jews, Book II','William',NULL,'Whiston',NULL,'translator',1),
('The Wars of the Jews, Book III','Flavius',NULL,'Josephus',NULL,'author',0),
('The Wars of the Jews, Book III','William',NULL,'Whiston',NULL,'translator',1),
('The Wars of the Jews, Book IV','Flavius',NULL,'Josephus',NULL,'author',0),
('The Wars of the Jews, Book IV','William',NULL,'Whiston',NULL,'translator',1),
('The Wars of the Jews, Book V','Flavius',NULL,'Josephus',NULL,'author',0),
('The Wars of the Jews, Book V','William',NULL,'Whiston',NULL,'translator',1),
('The Wars of the Jews, Book VI','Flavius',NULL,'Josephus',NULL,'author',0),
('The Wars of the Jews, Book VI','William',NULL,'Whiston',NULL,'translator',1),
('The Wars of the Jews, Book VII','Flavius',NULL,'Josephus',NULL,'author',0),
('The Wars of the Jews, Book VII','William',NULL,'Whiston',NULL,'translator',1),
('Against Apion, Book I','Flavius',NULL,'Josephus',NULL,'author',0),
('Against Apion, Book I','William',NULL,'Whiston',NULL,'translator',1),
('Against Apion, Book II','Flavius',NULL,'Josephus',NULL,'author',0),
('Against Apion, Book II','William',NULL,'Whiston',NULL,'translator',1),
('Extract from Josephus''s Discourse to the Greeks Concerning Hades','Flavius',NULL,'Josephus',NULL,'author',0),
('Extract from Josephus''s Discourse to the Greeks Concerning Hades','William',NULL,'Whiston',NULL,'translator',1)
) a(t, f, m, l, x, role, so)
join public.essays e on e.parent_book_id = 'c1dff6bc-546d-48e2-bdad-99e2ff93dde2'::uuid and e.essay_title = a.t and e.deleted_at is null
where not exists (select 1 from public.essay_authors ea where ea.essay_id = e.id and ea.role = a.role)
on conflict do nothing;

-- Philo, The Works of Philo: Complete and Unabridged (Hendrickson, 1993; C. D. Yonge translation): the 41 treatises.
-- Source: section list of Yonge's translation (Works of Philo Judaeus), Christian Classics Ethereal Library, https://www.ccel.org/ccel/philo/works.toc.html
-- Titles only (no Hendrickson page numbers in the source). The CCEL appendix of fragments (Questions and Answers on Genesis) is not loaded because it is not confirmed to be in the Hendrickson printing.
-- Philo is credited as author and C. D. Yonge as translator. Idempotent additive insert.

insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select NULL, NULL, 'Philo', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from NULL and p.middle_name is not distinct from NULL and p.last_name = 'Philo' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'C.', 'D.', 'Yonge', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'C.' and p.middle_name is not distinct from 'D.' and p.last_name = 'Yonge' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
select v.t, 'd004691f-43eb-4625-a670-b3f295b96c24'::uuid, v.ps, v.pe, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
       timestamptz '2026-12-11 07:20:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 07:20:00+00' + (v.o * interval '1 millisecond')
from (values
(0,'On the Creation',NULL,NULL),
(1,'Allegorical Interpretation, I',NULL,NULL),
(2,'Allegorical Interpretation, II',NULL,NULL),
(3,'Allegorical Interpretation, III',NULL,NULL),
(4,'The Cherubim',NULL,NULL),
(5,'On the Birth of Abel and the Sacrifices Offered by Him and by His Brother Cain',NULL,NULL),
(6,'That the Worse Is Wont to Attack the Better',NULL,NULL),
(7,'On the Posterity of Cain and His Exile',NULL,NULL),
(8,'On the Giants',NULL,NULL),
(9,'On the Unchangeableness of God',NULL,NULL),
(10,'On Husbandry',NULL,NULL),
(11,'Concerning Noah''s Work as a Planter',NULL,NULL),
(12,'On Drunkenness',NULL,NULL),
(13,'On the Prayers and Curses Uttered by Noah When He Became Sober',NULL,NULL),
(14,'On the Confusion of Tongues',NULL,NULL),
(15,'On the Migration of Abraham',NULL,NULL),
(16,'Who Is the Heir of Divine Things',NULL,NULL),
(17,'On Mating with the Preliminary Studies',NULL,NULL),
(18,'On Flight and Finding',NULL,NULL),
(19,'On the Change of Names',NULL,NULL),
(20,'On Dreams, That They Are God-Sent, I',NULL,NULL),
(21,'On Dreams, That They Are God-Sent, II',NULL,NULL),
(22,'On Abraham',NULL,NULL),
(23,'On Joseph',NULL,NULL),
(24,'On the Life of Moses, I',NULL,NULL),
(25,'On the Life of Moses, II',NULL,NULL),
(26,'The Decalogue',NULL,NULL),
(27,'The Special Laws, I',NULL,NULL),
(28,'The Special Laws, II',NULL,NULL),
(29,'The Special Laws, III',NULL,NULL),
(30,'The Special Laws, IV',NULL,NULL),
(31,'On the Virtues',NULL,NULL),
(32,'On Rewards and Punishments',NULL,NULL),
(33,'Every Good Man Is Free',NULL,NULL),
(34,'On the Contemplative Life; or, Suppliants',NULL,NULL),
(35,'On the Eternity of the World',NULL,NULL),
(36,'Flaccus',NULL,NULL),
(37,'Hypothetica (Apology for the Jews)',NULL,NULL),
(38,'On Providence, I',NULL,NULL),
(39,'On Providence, II',NULL,NULL),
(40,'On the Embassy to Gaius',NULL,NULL)
) v(o, t, ps, pe)
where not exists (select 1 from public.essays e where e.parent_book_id = 'd004691f-43eb-4625-a670-b3f295b96c24'::uuid and lower(e.essay_title) = lower(v.t) and e.deleted_at is null);
insert into public.essay_authors (essay_id, person_id, role, sort_order)
select e.id, (select p.id from public.people p where p.first_name is not distinct from a.f and p.middle_name is not distinct from a.m and p.last_name = a.l and p.suffix is not distinct from a.x and p.deleted_at is null order by p.created_at limit 1), a.role, a.so
from (values
('On the Creation',NULL,NULL,'Philo',NULL,'author',0),
('On the Creation','C.','D.','Yonge',NULL,'translator',1),
('Allegorical Interpretation, I',NULL,NULL,'Philo',NULL,'author',0),
('Allegorical Interpretation, I','C.','D.','Yonge',NULL,'translator',1),
('Allegorical Interpretation, II',NULL,NULL,'Philo',NULL,'author',0),
('Allegorical Interpretation, II','C.','D.','Yonge',NULL,'translator',1),
('Allegorical Interpretation, III',NULL,NULL,'Philo',NULL,'author',0),
('Allegorical Interpretation, III','C.','D.','Yonge',NULL,'translator',1),
('The Cherubim',NULL,NULL,'Philo',NULL,'author',0),
('The Cherubim','C.','D.','Yonge',NULL,'translator',1),
('On the Birth of Abel and the Sacrifices Offered by Him and by His Brother Cain',NULL,NULL,'Philo',NULL,'author',0),
('On the Birth of Abel and the Sacrifices Offered by Him and by His Brother Cain','C.','D.','Yonge',NULL,'translator',1),
('That the Worse Is Wont to Attack the Better',NULL,NULL,'Philo',NULL,'author',0),
('That the Worse Is Wont to Attack the Better','C.','D.','Yonge',NULL,'translator',1),
('On the Posterity of Cain and His Exile',NULL,NULL,'Philo',NULL,'author',0),
('On the Posterity of Cain and His Exile','C.','D.','Yonge',NULL,'translator',1),
('On the Giants',NULL,NULL,'Philo',NULL,'author',0),
('On the Giants','C.','D.','Yonge',NULL,'translator',1),
('On the Unchangeableness of God',NULL,NULL,'Philo',NULL,'author',0),
('On the Unchangeableness of God','C.','D.','Yonge',NULL,'translator',1),
('On Husbandry',NULL,NULL,'Philo',NULL,'author',0),
('On Husbandry','C.','D.','Yonge',NULL,'translator',1),
('Concerning Noah''s Work as a Planter',NULL,NULL,'Philo',NULL,'author',0),
('Concerning Noah''s Work as a Planter','C.','D.','Yonge',NULL,'translator',1),
('On Drunkenness',NULL,NULL,'Philo',NULL,'author',0),
('On Drunkenness','C.','D.','Yonge',NULL,'translator',1),
('On the Prayers and Curses Uttered by Noah When He Became Sober',NULL,NULL,'Philo',NULL,'author',0),
('On the Prayers and Curses Uttered by Noah When He Became Sober','C.','D.','Yonge',NULL,'translator',1),
('On the Confusion of Tongues',NULL,NULL,'Philo',NULL,'author',0),
('On the Confusion of Tongues','C.','D.','Yonge',NULL,'translator',1),
('On the Migration of Abraham',NULL,NULL,'Philo',NULL,'author',0),
('On the Migration of Abraham','C.','D.','Yonge',NULL,'translator',1),
('Who Is the Heir of Divine Things',NULL,NULL,'Philo',NULL,'author',0),
('Who Is the Heir of Divine Things','C.','D.','Yonge',NULL,'translator',1),
('On Mating with the Preliminary Studies',NULL,NULL,'Philo',NULL,'author',0),
('On Mating with the Preliminary Studies','C.','D.','Yonge',NULL,'translator',1),
('On Flight and Finding',NULL,NULL,'Philo',NULL,'author',0),
('On Flight and Finding','C.','D.','Yonge',NULL,'translator',1),
('On the Change of Names',NULL,NULL,'Philo',NULL,'author',0),
('On the Change of Names','C.','D.','Yonge',NULL,'translator',1),
('On Dreams, That They Are God-Sent, I',NULL,NULL,'Philo',NULL,'author',0),
('On Dreams, That They Are God-Sent, I','C.','D.','Yonge',NULL,'translator',1),
('On Dreams, That They Are God-Sent, II',NULL,NULL,'Philo',NULL,'author',0),
('On Dreams, That They Are God-Sent, II','C.','D.','Yonge',NULL,'translator',1),
('On Abraham',NULL,NULL,'Philo',NULL,'author',0),
('On Abraham','C.','D.','Yonge',NULL,'translator',1),
('On Joseph',NULL,NULL,'Philo',NULL,'author',0),
('On Joseph','C.','D.','Yonge',NULL,'translator',1),
('On the Life of Moses, I',NULL,NULL,'Philo',NULL,'author',0),
('On the Life of Moses, I','C.','D.','Yonge',NULL,'translator',1),
('On the Life of Moses, II',NULL,NULL,'Philo',NULL,'author',0),
('On the Life of Moses, II','C.','D.','Yonge',NULL,'translator',1),
('The Decalogue',NULL,NULL,'Philo',NULL,'author',0),
('The Decalogue','C.','D.','Yonge',NULL,'translator',1),
('The Special Laws, I',NULL,NULL,'Philo',NULL,'author',0),
('The Special Laws, I','C.','D.','Yonge',NULL,'translator',1),
('The Special Laws, II',NULL,NULL,'Philo',NULL,'author',0),
('The Special Laws, II','C.','D.','Yonge',NULL,'translator',1),
('The Special Laws, III',NULL,NULL,'Philo',NULL,'author',0),
('The Special Laws, III','C.','D.','Yonge',NULL,'translator',1),
('The Special Laws, IV',NULL,NULL,'Philo',NULL,'author',0),
('The Special Laws, IV','C.','D.','Yonge',NULL,'translator',1),
('On the Virtues',NULL,NULL,'Philo',NULL,'author',0),
('On the Virtues','C.','D.','Yonge',NULL,'translator',1),
('On Rewards and Punishments',NULL,NULL,'Philo',NULL,'author',0),
('On Rewards and Punishments','C.','D.','Yonge',NULL,'translator',1),
('Every Good Man Is Free',NULL,NULL,'Philo',NULL,'author',0),
('Every Good Man Is Free','C.','D.','Yonge',NULL,'translator',1),
('On the Contemplative Life; or, Suppliants',NULL,NULL,'Philo',NULL,'author',0),
('On the Contemplative Life; or, Suppliants','C.','D.','Yonge',NULL,'translator',1),
('On the Eternity of the World',NULL,NULL,'Philo',NULL,'author',0),
('On the Eternity of the World','C.','D.','Yonge',NULL,'translator',1),
('Flaccus',NULL,NULL,'Philo',NULL,'author',0),
('Flaccus','C.','D.','Yonge',NULL,'translator',1),
('Hypothetica (Apology for the Jews)',NULL,NULL,'Philo',NULL,'author',0),
('Hypothetica (Apology for the Jews)','C.','D.','Yonge',NULL,'translator',1),
('On Providence, I',NULL,NULL,'Philo',NULL,'author',0),
('On Providence, I','C.','D.','Yonge',NULL,'translator',1),
('On Providence, II',NULL,NULL,'Philo',NULL,'author',0),
('On Providence, II','C.','D.','Yonge',NULL,'translator',1),
('On the Embassy to Gaius',NULL,NULL,'Philo',NULL,'author',0),
('On the Embassy to Gaius','C.','D.','Yonge',NULL,'translator',1)
) a(t, f, m, l, x, role, so)
join public.essays e on e.parent_book_id = 'd004691f-43eb-4625-a670-b3f295b96c24'::uuid and e.essay_title = a.t and e.deleted_at is null
where not exists (select 1 from public.essay_authors ea where ea.essay_id = e.id and ea.role = a.role)
on conflict do nothing;
-- Christology of the Later Fathers (Library of Christian Classics, vol. 3; ed. Edward R. Hardy with Cyril C. Richardson): the works and documents.
-- Source: the volume's contents note in the Internet Archive catalog record (https://archive.org/details/christologyoflat0000hard_j7p7), cross-checked with the publisher-edition contents on Perlego; translators from the same contents note.
-- Titles and translators only: page numbers are not loaded because no publisher or catalog source gives them. Idempotent additive insert.

insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select NULL, NULL, 'Athanasius', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from NULL and p.middle_name is not distinct from NULL and p.last_name = 'Athanasius' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Archibald', NULL, 'Robertson', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Archibald' and p.middle_name is not distinct from NULL and p.last_name = 'Robertson' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select NULL, NULL, 'Gregory of Nazianzus', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from NULL and p.middle_name is not distinct from NULL and p.last_name = 'Gregory of Nazianzus' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Charles', 'Gordon', 'Browne', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Charles' and p.middle_name is not distinct from 'Gordon' and p.last_name = 'Browne' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'James', 'Edward', 'Swallow', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'James' and p.middle_name is not distinct from 'Edward' and p.last_name = 'Swallow' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select NULL, NULL, 'Gregory of Nyssa', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from NULL and p.middle_name is not distinct from NULL and p.last_name = 'Gregory of Nyssa' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Cyril', 'C.', 'Richardson', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Cyril' and p.middle_name is not distinct from 'C.' and p.last_name = 'Richardson' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Leo', NULL, 'the Great', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Leo' and p.middle_name is not distinct from NULL and p.last_name = 'the Great' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'William', NULL, 'Bright', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'William' and p.middle_name is not distinct from NULL and p.last_name = 'Bright' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
select v.t, '2a24eb12-c917-4ed4-aedc-e4d5cdb4a64c'::uuid, v.ps, v.pe, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
       timestamptz '2026-12-11 07:30:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 07:30:00+00' + (v.o * interval '1 millisecond')
from (values
(0,'On the Incarnation of the Word',NULL,NULL),
(1,'The Theological Orations',NULL,NULL),
(2,'Letters on the Apollinarian Controversy',NULL,NULL),
(3,'An Answer to Ablabius: That We Should Not Think of Saying There Are Three Gods',NULL,NULL),
(4,'An Address on Religious Instruction',NULL,NULL),
(5,'Documents Illustrating the Christology of the Ecumenical Councils: The Letter of Arius to Eusebius of Nicomedia',NULL,NULL),
(6,'Documents Illustrating the Christology of the Ecumenical Councils: The Confession of the Arians, Addressed to Alexander of Alexandria',NULL,NULL),
(7,'Documents Illustrating the Christology of the Ecumenical Councils: The Letter of Eusebius of Caesarea Describing the Council of Nicaea',NULL,NULL),
(8,'Documents Illustrating the Christology of the Ecumenical Councils: The Creed of Ariminum',NULL,NULL),
(9,'Documents Illustrating the Christology of the Ecumenical Councils: Summary of the Tome of Constantinople, 381',NULL,NULL),
(10,'Documents Illustrating the Christology of the Ecumenical Councils: Dogmatic Letters of Nestorius and Cyril of Alexandria',NULL,NULL),
(11,'Documents Illustrating the Christology of the Ecumenical Councils: The Formula of Union of 433',NULL,NULL),
(12,'Documents Illustrating the Christology of the Ecumenical Councils: The Tome of Leo',NULL,NULL),
(13,'Documents Illustrating the Christology of the Ecumenical Councils: The Chalcedonian Decree',NULL,NULL),
(14,'Documents Illustrating the Christology of the Ecumenical Councils: Extracts from Leontius of Byzantium',NULL,NULL),
(15,'Documents Illustrating the Christology of the Ecumenical Councils: The Anathemas of the Second Council of Constantinople (Fifth Ecumenical)',NULL,NULL),
(16,'Documents Illustrating the Christology of the Ecumenical Councils: The Statement of Faith of the Third Council of Constantinople (Sixth Ecumenical)',NULL,NULL)
) v(o, t, ps, pe)
where not exists (select 1 from public.essays e where e.parent_book_id = '2a24eb12-c917-4ed4-aedc-e4d5cdb4a64c'::uuid and lower(e.essay_title) = lower(v.t) and e.deleted_at is null);
insert into public.essay_authors (essay_id, person_id, role, sort_order)
select e.id, (select p.id from public.people p where p.first_name is not distinct from a.f and p.middle_name is not distinct from a.m and p.last_name = a.l and p.suffix is not distinct from a.x and p.deleted_at is null order by p.created_at limit 1), a.role, a.so
from (values
('On the Incarnation of the Word',NULL,NULL,'Athanasius',NULL,'author',0),
('On the Incarnation of the Word','Archibald',NULL,'Robertson',NULL,'translator',1),
('The Theological Orations',NULL,NULL,'Gregory of Nazianzus',NULL,'author',0),
('The Theological Orations','Charles','Gordon','Browne',NULL,'translator',1),
('The Theological Orations','James','Edward','Swallow',NULL,'translator',2),
('Letters on the Apollinarian Controversy',NULL,NULL,'Gregory of Nazianzus',NULL,'author',0),
('Letters on the Apollinarian Controversy','Charles','Gordon','Browne',NULL,'translator',1),
('Letters on the Apollinarian Controversy','James','Edward','Swallow',NULL,'translator',2),
('An Answer to Ablabius: That We Should Not Think of Saying There Are Three Gods',NULL,NULL,'Gregory of Nyssa',NULL,'author',0),
('An Answer to Ablabius: That We Should Not Think of Saying There Are Three Gods','Cyril','C.','Richardson',NULL,'translator',1),
('An Address on Religious Instruction',NULL,NULL,'Gregory of Nyssa',NULL,'author',0),
('An Address on Religious Instruction','Cyril','C.','Richardson',NULL,'translator',1),
('Documents Illustrating the Christology of the Ecumenical Councils: The Tome of Leo','Leo',NULL,'the Great',NULL,'author',0),
('Documents Illustrating the Christology of the Ecumenical Councils: The Tome of Leo','William',NULL,'Bright',NULL,'translator',1)
) a(t, f, m, l, x, role, so)
join public.essays e on e.parent_book_id = '2a24eb12-c917-4ed4-aedc-e4d5cdb4a64c'::uuid and e.essay_title = a.t and e.deleted_at is null
where not exists (select 1 from public.essay_authors ea where ea.essay_id = e.id and ea.role = a.role)
on conflict do nothing;

-- Spiritual and Anabaptist Writers (Library of Christian Classics, vol. 25; ed. George H. Williams and Angel M. Mergal): the 13 radical-reformation documents and the 3 Valdes works, with starting pages.
-- Source: table of contents (Syndetics) on the publisher's ISBN record, https://www.ecampus.com/spiritual-anabaptist-writers-williams/bk/9780664241506; each page is where that section's own introduction starts.
-- Authors are the writers of each document; the Sattler trial record has no single author. Idempotent additive insert.

insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'George', 'H.', 'Williams', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'George' and p.middle_name is not distinct from 'H.' and p.last_name = 'Williams' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'George', NULL, 'Blaurock', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'George' and p.middle_name is not distinct from NULL and p.last_name = 'Blaurock' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Thomas', NULL, 'Müntzer', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Thomas' and p.middle_name is not distinct from NULL and p.last_name = 'Müntzer' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Conrad', NULL, 'Grebel', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Conrad' and p.middle_name is not distinct from NULL and p.last_name = 'Grebel' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'John', NULL, 'Denck', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'John' and p.middle_name is not distinct from NULL and p.last_name = 'Denck' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Balthasar', NULL, 'Hubmaier', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Balthasar' and p.middle_name is not distinct from NULL and p.last_name = 'Hubmaier' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Sebastian', NULL, 'Franck', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Sebastian' and p.middle_name is not distinct from NULL and p.last_name = 'Franck' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Caspar', NULL, 'Schwenckfeld', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Caspar' and p.middle_name is not distinct from NULL and p.last_name = 'Schwenckfeld' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Melchior', NULL, 'Hofmann', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Melchior' and p.middle_name is not distinct from NULL and p.last_name = 'Hofmann' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Obbe', NULL, 'Philips', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Obbe' and p.middle_name is not distinct from NULL and p.last_name = 'Philips' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Dietrich', NULL, 'Philips', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Dietrich' and p.middle_name is not distinct from NULL and p.last_name = 'Philips' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Menno', NULL, 'Simons', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Menno' and p.middle_name is not distinct from NULL and p.last_name = 'Simons' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Ulrich', NULL, 'Stadler', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Ulrich' and p.middle_name is not distinct from NULL and p.last_name = 'Stadler' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Angel', 'M.', 'Mergal', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Angel' and p.middle_name is not distinct from 'M.' and p.last_name = 'Mergal' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Juan', NULL, 'de Valdés', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Juan' and p.middle_name is not distinct from NULL and p.last_name = 'de Valdés' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
select v.t, '566ec3f4-7f36-4b45-8fc0-4f3a511d5ae3'::uuid, v.ps, v.pe, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
       timestamptz '2026-12-11 07:40:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 07:40:00+00' + (v.o * interval '1 millisecond')
from (values
(0,'Documents Illustrative of the Radical Reformation: Introduction','19',NULL),
(1,'Reminiscences of George Blaurock (1525)','39',NULL),
(2,'Sermon Before the Princes (1524)','47',NULL),
(3,'Letters to Thomas Müntzer by Conrad Grebel and Friends (1524)','71',NULL),
(4,'Whether God Is the Cause of Evil (1526)','86',NULL),
(5,'On Free Will (1527)','112',NULL),
(6,'Trial and Martyrdom of Michael Sattler (1527)','136',NULL),
(7,'A Letter to John Campanus (1531)','145',NULL),
(8,'An Answer to Luther''s Malediction (c. 1544)','161',NULL),
(9,'The Ordinance of God (1530)','182',NULL),
(10,'A Confession (c. 1560)','204',NULL),
(11,'The Church of God (c. 1560)','226',NULL),
(12,'On the Ban: Questions and Answers (1550)','261',NULL),
(13,'Cherished Instructions on Sin, Excommunication, and the Community of Goods (c. 1537)','272',NULL),
(14,'Evangelical Catholicism as Represented by Juan de Valdés: Introduction','297',NULL),
(15,'A Dialogue on Christian Doctrine','320',NULL),
(16,'One Hundred and Ten Considerations','330',NULL),
(17,'The Christian Alphabet','351',NULL)
) v(o, t, ps, pe)
where not exists (select 1 from public.essays e where e.parent_book_id = '566ec3f4-7f36-4b45-8fc0-4f3a511d5ae3'::uuid and lower(e.essay_title) = lower(v.t) and e.deleted_at is null);
insert into public.essay_authors (essay_id, person_id, role, sort_order)
select e.id, (select p.id from public.people p where p.first_name is not distinct from a.f and p.middle_name is not distinct from a.m and p.last_name = a.l and p.suffix is not distinct from a.x and p.deleted_at is null order by p.created_at limit 1), a.role, a.so
from (values
('Documents Illustrative of the Radical Reformation: Introduction','George','H.','Williams',NULL,'author',0),
('Reminiscences of George Blaurock (1525)','George',NULL,'Blaurock',NULL,'author',0),
('Sermon Before the Princes (1524)','Thomas',NULL,'Müntzer',NULL,'author',0),
('Letters to Thomas Müntzer by Conrad Grebel and Friends (1524)','Conrad',NULL,'Grebel',NULL,'author',0),
('Whether God Is the Cause of Evil (1526)','John',NULL,'Denck',NULL,'author',0),
('On Free Will (1527)','Balthasar',NULL,'Hubmaier',NULL,'author',0),
('A Letter to John Campanus (1531)','Sebastian',NULL,'Franck',NULL,'author',0),
('An Answer to Luther''s Malediction (c. 1544)','Caspar',NULL,'Schwenckfeld',NULL,'author',0),
('The Ordinance of God (1530)','Melchior',NULL,'Hofmann',NULL,'author',0),
('A Confession (c. 1560)','Obbe',NULL,'Philips',NULL,'author',0),
('The Church of God (c. 1560)','Dietrich',NULL,'Philips',NULL,'author',0),
('On the Ban: Questions and Answers (1550)','Menno',NULL,'Simons',NULL,'author',0),
('Cherished Instructions on Sin, Excommunication, and the Community of Goods (c. 1537)','Ulrich',NULL,'Stadler',NULL,'author',0),
('Evangelical Catholicism as Represented by Juan de Valdés: Introduction','Angel','M.','Mergal',NULL,'author',0),
('A Dialogue on Christian Doctrine','Juan',NULL,'de Valdés',NULL,'author',0),
('One Hundred and Ten Considerations','Juan',NULL,'de Valdés',NULL,'author',0),
('The Christian Alphabet','Juan',NULL,'de Valdés',NULL,'author',0)
) a(t, f, m, l, x, role, so)
join public.essays e on e.parent_book_id = '566ec3f4-7f36-4b45-8fc0-4f3a511d5ae3'::uuid and e.essay_title = a.t and e.deleted_at is null
where not exists (select 1 from public.essay_authors ea where ea.essay_id = e.id and ea.role = a.role)
on conflict do nothing;
-- The Old Testament Pseudepigrapha, vol. 1: Apocalyptic Literature and Testaments (ed. James H. Charlesworth; Doubleday, 1983): 27 documents with starting page and translator/introducer.
-- Source: the volume's table of contents in the publisher's sample ("first chapters" PDF on the Hendrickson/Tyndale site), https://files.tyndale.com/thpdata/firstChapters/978-1-59856-491-4.pdf
-- The section introductions are not loaded. Idempotent additive insert.

insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Ephraim', NULL, 'Isaac', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Ephraim' and p.middle_name is not distinct from NULL and p.last_name = 'Isaac' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Francis', 'I.', 'Andersen', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Francis' and p.middle_name is not distinct from 'I.' and p.last_name = 'Andersen' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Philip', 'S.', 'Alexander', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Philip' and p.middle_name is not distinct from 'S.' and p.last_name = 'Alexander' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'John', 'J.', 'Collins', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'John' and p.middle_name is not distinct from 'J.' and p.last_name = 'Collins' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'James', 'H.', 'Charlesworth', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'James' and p.middle_name is not distinct from 'H.' and p.last_name = 'Charlesworth' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'James', 'R.', 'Mueller', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'James' and p.middle_name is not distinct from 'R.' and p.last_name = 'Mueller' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Stephen', 'E.', 'Robinson', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Stephen' and p.middle_name is not distinct from 'E.' and p.last_name = 'Robinson' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Orval', 'S.', 'Wintermute', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Orval' and p.middle_name is not distinct from 'S.' and p.last_name = 'Wintermute' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Bruce', NULL, 'Metzger', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Bruce' and p.middle_name is not distinct from NULL and p.last_name = 'Metzger' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Michael', 'E.', 'Stone', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Michael' and p.middle_name is not distinct from 'E.' and p.last_name = 'Stone' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Gregory', 'Allen', 'Robbins', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Gregory' and p.middle_name is not distinct from 'Allen' and p.last_name = 'Robbins' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'David', 'A.', 'Fiensy', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'David' and p.middle_name is not distinct from 'A.' and p.last_name = 'Fiensy' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Savas', NULL, 'Agourides', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Savas' and p.middle_name is not distinct from NULL and p.last_name = 'Agourides' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'A. F. J.', NULL, 'Klijn', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'A. F. J.' and p.middle_name is not distinct from NULL and p.last_name = 'Klijn' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'H. E.', NULL, 'Gaylord', 'Jr.', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'H. E.' and p.middle_name is not distinct from NULL and p.last_name = 'Gaylord' and p.suffix is not distinct from 'Jr.' and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Ryszard', NULL, 'Rubinkiewicz', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Ryszard' and p.middle_name is not distinct from NULL and p.last_name = 'Rubinkiewicz' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'George', 'W.', 'MacRae', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'George' and p.middle_name is not distinct from 'W.' and p.last_name = 'MacRae' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'George', 'T.', 'Zervos', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'George' and p.middle_name is not distinct from 'T.' and p.last_name = 'Zervos' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Howard', 'Clark', 'Kee', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Howard' and p.middle_name is not distinct from 'Clark' and p.last_name = 'Kee' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Russell', 'P.', 'Spittler', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Russell' and p.middle_name is not distinct from 'P.' and p.last_name = 'Spittler' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'E. P.', NULL, 'Sanders', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'E. P.' and p.middle_name is not distinct from NULL and p.last_name = 'Sanders' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'William', 'F.', 'Stinespring', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'William' and p.middle_name is not distinct from 'F.' and p.last_name = 'Stinespring' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'John', 'F.', 'Priest', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'John' and p.middle_name is not distinct from 'F.' and p.last_name = 'Priest' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Dennis', 'C.', 'Duling', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Dennis' and p.middle_name is not distinct from 'C.' and p.last_name = 'Duling' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
select v.t, 'f2cc92d9-a288-4843-957b-b2ce708ddfc0'::uuid, v.ps, v.pe, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
       timestamptz '2026-12-11 08:00:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 08:00:00+00' + (v.o * interval '1 millisecond')
from (values
(0,'1 (Ethiopic Apocalypse of) Enoch','5',NULL),
(1,'2 (Slavonic Apocalypse of) Enoch','91',NULL),
(2,'3 (Hebrew Apocalypse of) Enoch','223',NULL),
(3,'Sibylline Oracles','317',NULL),
(4,'Treatise of Shem','473',NULL),
(5,'Apocryphon of Ezekiel','487',NULL),
(6,'Apocalypse of Zephaniah','497',NULL),
(7,'The Fourth Book of Ezra','517',NULL),
(8,'Greek Apocalypse of Ezra','561',NULL),
(9,'Vision of Ezra','581',NULL),
(10,'Questions of Ezra','591',NULL),
(11,'Revelation of Ezra','601',NULL),
(12,'Apocalypse of Sedrach','605',NULL),
(13,'2 (Syriac Apocalypse of) Baruch','615',NULL),
(14,'3 (Greek Apocalypse of) Baruch','653',NULL),
(15,'Apocalypse of Abraham','681',NULL),
(16,'Apocalypse of Adam','707',NULL),
(17,'Apocalypse of Elijah','721',NULL),
(18,'Apocalypse of Daniel','755',NULL),
(19,'Testaments of the Twelve Patriarchs','775',NULL),
(20,'Testament of Job','829',NULL),
(21,'Testament of Abraham','871',NULL),
(22,'Testament of Isaac','903',NULL),
(23,'Testament of Jacob','913',NULL),
(24,'Testament of Moses','919',NULL),
(25,'Testament of Solomon','935',NULL),
(26,'Testament of Adam','989',NULL)
) v(o, t, ps, pe)
where not exists (select 1 from public.essays e where e.parent_book_id = 'f2cc92d9-a288-4843-957b-b2ce708ddfc0'::uuid and lower(e.essay_title) = lower(v.t) and e.deleted_at is null);
insert into public.essay_authors (essay_id, person_id, role, sort_order)
select e.id, (select p.id from public.people p where p.first_name is not distinct from a.f and p.middle_name is not distinct from a.m and p.last_name = a.l and p.suffix is not distinct from a.x and p.deleted_at is null order by p.created_at limit 1), a.role, a.so
from (values
('1 (Ethiopic Apocalypse of) Enoch','Ephraim',NULL,'Isaac',NULL,'author',0),
('2 (Slavonic Apocalypse of) Enoch','Francis','I.','Andersen',NULL,'author',0),
('3 (Hebrew Apocalypse of) Enoch','Philip','S.','Alexander',NULL,'author',0),
('Sibylline Oracles','John','J.','Collins',NULL,'author',0),
('Treatise of Shem','James','H.','Charlesworth',NULL,'author',0),
('Apocryphon of Ezekiel','James','R.','Mueller',NULL,'author',0),
('Apocryphon of Ezekiel','Stephen','E.','Robinson',NULL,'author',1),
('Apocalypse of Zephaniah','Orval','S.','Wintermute',NULL,'author',0),
('The Fourth Book of Ezra','Bruce',NULL,'Metzger',NULL,'author',0),
('Greek Apocalypse of Ezra','Michael','E.','Stone',NULL,'author',0),
('Vision of Ezra','James','R.','Mueller',NULL,'author',0),
('Vision of Ezra','Gregory','Allen','Robbins',NULL,'author',1),
('Questions of Ezra','Michael','E.','Stone',NULL,'author',0),
('Revelation of Ezra','David','A.','Fiensy',NULL,'author',0),
('Apocalypse of Sedrach','Savas',NULL,'Agourides',NULL,'author',0),
('2 (Syriac Apocalypse of) Baruch','A. F. J.',NULL,'Klijn',NULL,'author',0),
('3 (Greek Apocalypse of) Baruch','H. E.',NULL,'Gaylord','Jr.','author',0),
('Apocalypse of Abraham','Ryszard',NULL,'Rubinkiewicz',NULL,'author',0),
('Apocalypse of Adam','George','W.','MacRae',NULL,'author',0),
('Apocalypse of Elijah','Orval','S.','Wintermute',NULL,'author',0),
('Apocalypse of Daniel','George','T.','Zervos',NULL,'author',0),
('Testaments of the Twelve Patriarchs','Howard','Clark','Kee',NULL,'author',0),
('Testament of Job','Russell','P.','Spittler',NULL,'author',0),
('Testament of Abraham','E. P.',NULL,'Sanders',NULL,'author',0),
('Testament of Isaac','William','F.','Stinespring',NULL,'author',0),
('Testament of Jacob','William','F.','Stinespring',NULL,'author',0),
('Testament of Moses','John','F.','Priest',NULL,'author',0),
('Testament of Solomon','Dennis','C.','Duling',NULL,'author',0),
('Testament of Adam','Stephen','E.','Robinson',NULL,'author',0)
) a(t, f, m, l, x, role, so)
join public.essays e on e.parent_book_id = 'f2cc92d9-a288-4843-957b-b2ce708ddfc0'::uuid and e.essay_title = a.t and e.deleted_at is null
where not exists (select 1 from public.essay_authors ea where ea.essay_id = e.id and ea.role = a.role)
on conflict do nothing;

-- The Old Testament Pseudepigrapha, vol. 2: Expansions of the "Old Testament" and Legends, Wisdom and Philosophical Literature, Prayers, Psalms, and Odes, Fragments of Lost Judeo-Hellenistic Works (ed. Charlesworth; Doubleday, 1985): 38 documents with starting page.
-- Source: Kevin P. Edgecomb, "Old Testament Pseudepigrapha Works by Date" (title and volume.page for every work in both Charlesworth volumes), https://www.bombaxo.com/old-testament-pseudepigrapha-works-by-date/
-- (The Philo the Epic Poet page is printed "281" in that table; 781 is the page that fits the sequence 775 / 781 / 785.) Titles and starting pages only; translators/introducers are not attached because the publisher sample covers only vol. 1.
-- Idempotent additive insert.

insert into public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
select v.t, 'd469e8f7-540a-4bd6-a1a4-fdc9c5dba33c'::uuid, v.ps, v.pe, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
       timestamptz '2026-12-11 08:10:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 08:10:00+00' + (v.o * interval '1 millisecond')
from (values
(0,'Letter of Aristeas','7',NULL),
(1,'Jubilees','35',NULL),
(2,'Martyrdom and Ascension of Isaiah','143',NULL),
(3,'Joseph and Aseneth','177',NULL),
(4,'Life of Adam and Eve','249',NULL),
(5,'Pseudo-Philo','297',NULL),
(6,'The Lives of the Prophets','379',NULL),
(7,'Ladder of Jacob','401',NULL),
(8,'4 Baruch','413',NULL),
(9,'Jannes and Jambres','427',NULL),
(10,'History of the Rechabites','443',NULL),
(11,'Eldad and Modad','463',NULL),
(12,'History of Joseph','467',NULL),
(13,'Ahiqar','479',NULL),
(14,'3 Maccabees','509',NULL),
(15,'4 Maccabees','531',NULL),
(16,'Pseudo-Phocylides','565',NULL),
(17,'The Sentences of the Syriac Menander','583',NULL),
(18,'More Psalms of David','609',NULL),
(19,'Prayer of Manasseh','625',NULL),
(20,'Psalms of Solomon','639',NULL),
(21,'Hellenistic Synagogal Prayers','671',NULL),
(22,'Prayer of Joseph','699',NULL),
(23,'Prayer of Jacob','715',NULL),
(24,'Odes of Solomon','725',NULL),
(25,'Fragments of Lost Judeo-Hellenistic Works: Philo the Epic Poet','781',NULL),
(26,'Fragments of Lost Judeo-Hellenistic Works: Theodotus','785',NULL),
(27,'Fragments of Lost Judeo-Hellenistic Works: Orphica','795',NULL),
(28,'Fragments of Lost Judeo-Hellenistic Works: Ezekiel the Tragedian','803',NULL),
(29,'Fragments of Lost Judeo-Hellenistic Works: Fragments of Pseudo-Greek Poets','821',NULL),
(30,'Fragments of Lost Judeo-Hellenistic Works: Aristobulus','831',NULL),
(31,'Fragments of Lost Judeo-Hellenistic Works: Demetrius the Chronographer','843',NULL),
(32,'Fragments of Lost Judeo-Hellenistic Works: Aristeas the Exegete','855',NULL),
(33,'Fragments of Lost Judeo-Hellenistic Works: Eupolemus','861',NULL),
(34,'Fragments of Lost Judeo-Hellenistic Works: Pseudo-Eupolemus','873',NULL),
(35,'Fragments of Lost Judeo-Hellenistic Works: Cleodemus Malchus','883',NULL),
(36,'Fragments of Lost Judeo-Hellenistic Works: Artapanus','889',NULL),
(37,'Fragments of Lost Judeo-Hellenistic Works: Pseudo-Hecataeus','905',NULL)
) v(o, t, ps, pe)
where not exists (select 1 from public.essays e where e.parent_book_id = 'd469e8f7-540a-4bd6-a1a4-fdc9c5dba33c'::uuid and lower(e.essay_title) = lower(v.t) and e.deleted_at is null);

-- Show Them No Mercy: 4 Views on God and Canaanite Genocide (Counterpoints; ed. Stanley N. Gundry; Zondervan, 2003): the 4 position essays and 12 responses with page ranges.
-- Source: table of contents (Syndetics) on the ISBN record, https://www.ecampus.com/show-them-mercy-4-views-god-canaanite/bk/9780310245681; cross-checked with the WorldCat/ECU catalog contents note. Page ends are the page before the next section starts.
-- Idempotent additive insert.

insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'C.', 'S.', 'Cowles', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'C.' and p.middle_name is not distinct from 'S.' and p.last_name = 'Cowles' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Eugene', 'H.', 'Merrill', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Eugene' and p.middle_name is not distinct from 'H.' and p.last_name = 'Merrill' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Daniel', 'L.', 'Gard', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Daniel' and p.middle_name is not distinct from 'L.' and p.last_name = 'Gard' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Tremper', NULL, 'Longman', 'III', 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Tremper' and p.middle_name is not distinct from NULL and p.last_name = 'Longman' and p.suffix is not distinct from 'III' and p.deleted_at is null);
insert into public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
select v.t, '19c8ea8e-113a-466d-ae96-b44712da8398'::uuid, v.ps, v.pe, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
       timestamptz '2026-12-11 08:20:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 08:20:00+00' + (v.o * interval '1 millisecond')
from (values
(0,'The Case for Radical Discontinuity','11','46'),
(1,'Response to “The Case for Radical Discontinuity” (by Merrill)','47','52'),
(2,'Response to “The Case for Radical Discontinuity” (by Gard)','53','56'),
(3,'Response to “The Case for Radical Discontinuity” (by Longman)','57','60'),
(4,'The Case for Moderate Discontinuity','61','96'),
(5,'Response to “The Case for Moderate Discontinuity” (by Cowles)','97','101'),
(6,'Response to “The Case for Moderate Discontinuity” (by Gard)','102','106'),
(7,'Response to “The Case for Moderate Discontinuity” (by Longman)','107','110'),
(8,'The Case for Eschatological Continuity','111','144'),
(9,'Response to “The Case for Eschatological Continuity” (by Cowles)','145','149'),
(10,'Response to “The Case for Eschatological Continuity” (by Merrill)','150','154'),
(11,'Response to “The Case for Eschatological Continuity” (by Longman)','155','158'),
(12,'The Case for Spiritual Continuity','159','190'),
(13,'Response to “The Case for Spiritual Continuity” (by Cowles)','191','195'),
(14,'Response to “The Case for Spiritual Continuity” (by Merrill)','196','199'),
(15,'Response to “The Case for Spiritual Continuity” (by Gard)','200','204')
) v(o, t, ps, pe)
where not exists (select 1 from public.essays e where e.parent_book_id = '19c8ea8e-113a-466d-ae96-b44712da8398'::uuid and lower(e.essay_title) = lower(v.t) and e.deleted_at is null);
insert into public.essay_authors (essay_id, person_id, role, sort_order)
select e.id, (select p.id from public.people p where p.first_name is not distinct from a.f and p.middle_name is not distinct from a.m and p.last_name = a.l and p.suffix is not distinct from a.x and p.deleted_at is null order by p.created_at limit 1), a.role, a.so
from (values
('The Case for Radical Discontinuity','C.','S.','Cowles',NULL,'author',0),
('Response to “The Case for Radical Discontinuity” (by Merrill)','Eugene','H.','Merrill',NULL,'author',0),
('Response to “The Case for Radical Discontinuity” (by Gard)','Daniel','L.','Gard',NULL,'author',0),
('Response to “The Case for Radical Discontinuity” (by Longman)','Tremper',NULL,'Longman','III','author',0),
('The Case for Moderate Discontinuity','Eugene','H.','Merrill',NULL,'author',0),
('Response to “The Case for Moderate Discontinuity” (by Cowles)','C.','S.','Cowles',NULL,'author',0),
('Response to “The Case for Moderate Discontinuity” (by Gard)','Daniel','L.','Gard',NULL,'author',0),
('Response to “The Case for Moderate Discontinuity” (by Longman)','Tremper',NULL,'Longman','III','author',0),
('The Case for Eschatological Continuity','Daniel','L.','Gard',NULL,'author',0),
('Response to “The Case for Eschatological Continuity” (by Cowles)','C.','S.','Cowles',NULL,'author',0),
('Response to “The Case for Eschatological Continuity” (by Merrill)','Eugene','H.','Merrill',NULL,'author',0),
('Response to “The Case for Eschatological Continuity” (by Longman)','Tremper',NULL,'Longman','III','author',0),
('The Case for Spiritual Continuity','Tremper',NULL,'Longman','III','author',0),
('Response to “The Case for Spiritual Continuity” (by Cowles)','C.','S.','Cowles',NULL,'author',0),
('Response to “The Case for Spiritual Continuity” (by Merrill)','Eugene','H.','Merrill',NULL,'author',0),
('Response to “The Case for Spiritual Continuity” (by Gard)','Daniel','L.','Gard',NULL,'author',0)
) a(t, f, m, l, x, role, so)
join public.essays e on e.parent_book_id = '19c8ea8e-113a-466d-ae96-b44712da8398'::uuid and e.essay_title = a.t and e.deleted_at is null
where not exists (select 1 from public.essay_authors ea where ea.essay_id = e.id and ea.role = a.role)
on conflict do nothing;

-- Readings from the First-Century World: Primary Sources for New Testament Study (ed. Walter A. Elwell and Robert W. Yarbrough; Baker Academic, 1998): the 11 chapters with starting page.
-- Source: table of contents (Syndetics) on the ISBN record, https://www.ecampus.com/readings-from-firstcentury-world-primary/bk/9780801021572
-- No chapter authors are attached (the chapters are compiled readings). Idempotent additive insert.

insert into public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
select v.t, '622a1e00-a991-4a51-a8ba-e1cda69473dc'::uuid, v.ps, v.pe, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
       timestamptz '2026-12-11 08:30:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 08:30:00+00' + (v.o * interval '1 millisecond')
from (values
(0,'Part 1: The Gospels and Jesus: 1. The Land of Palestine','17',NULL),
(1,'Part 1: The Gospels and Jesus: 2. The History of the Jews','25',NULL),
(2,'Part 1: The Gospels and Jesus: 3. Groups of People','57',NULL),
(3,'Part 1: The Gospels and Jesus: 4. The Religious Life of the Jews','77',NULL),
(4,'Part 1: The Gospels and Jesus: 5. Religious Ideas in Judaism','97',NULL),
(5,'Part 1: The Gospels and Jesus: 6. Jesus Outside of the New Testament','123',NULL),
(6,'Part 2: Acts and Paul: 7. Acts','129',NULL),
(7,'Part 2: Acts and Paul: 8. Romans–Galatians','139',NULL),
(8,'Part 2: Acts and Paul: 9. Ephesians–Philemon','155',NULL),
(9,'Part 3: General Epistles and Revelation: 10. Hebrews–2 Peter','179',NULL),
(10,'Part 3: General Epistles and Revelation: 11. 1 John–Revelation','191',NULL)
) v(o, t, ps, pe)
where not exists (select 1 from public.essays e where e.parent_book_id = '622a1e00-a991-4a51-a8ba-e1cda69473dc'::uuid and lower(e.essay_title) = lower(v.t) and e.deleted_at is null);

-- Herman Bavinck, Reformed Dogmatics, vol. 1 (Baker Academic; ed. John Bolt, trans. John Vriend): all 17 chapters, chapter titles only (no pages in the source).
-- Source: https://heritagebooks.org/products/reformed-dogmatics-vol-1-prolegomena
-- Chapter-level only (sub-headings are not loaded). Idempotent additive insert.

insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Herman', NULL, 'Bavinck', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Herman' and p.middle_name is not distinct from NULL and p.last_name = 'Bavinck' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
select v.t, 'dfd01ed5-5158-4fca-8ce8-41dfb1a8921a'::uuid, v.ps, v.pe, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
       timestamptz '2026-12-11 08:40:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 08:40:00+00' + (v.o * interval '1 millisecond')
from (values
(0,'Chapter 1: The Science of Dogmatic Theology',NULL,NULL),
(1,'Chapter 2: The Method and Organization of Dogmatic Theology',NULL,NULL),
(2,'Chapter 3: The Formation of Dogma: East and West',NULL,NULL),
(3,'Chapter 4: Roman Catholic Dogmatics',NULL,NULL),
(4,'Chapter 5: Lutheran Dogmatics',NULL,NULL),
(5,'Chapter 6: Reformed Dogmatics',NULL,NULL),
(6,'Chapter 7: Scientific Foundations',NULL,NULL),
(7,'Chapter 8: Religious Foundations',NULL,NULL),
(8,'Chapter 9: The Idea of Revelation',NULL,NULL),
(9,'Chapter 10: General Revelation',NULL,NULL),
(10,'Chapter 11: Special Revelation',NULL,NULL),
(11,'Chapter 12: Revelation in Nature and Holy Scripture',NULL,NULL),
(12,'Chapter 13: The Inspiration of Scripture',NULL,NULL),
(13,'Chapter 14: The Attributes of Scripture',NULL,NULL),
(14,'Chapter 15: Faith and Theological Method',NULL,NULL),
(15,'Chapter 16: Faith and Its Ground',NULL,NULL),
(16,'Chapter 17: Faith and Theology',NULL,NULL)
) v(o, t, ps, pe)
where not exists (select 1 from public.essays e where e.parent_book_id = 'dfd01ed5-5158-4fca-8ce8-41dfb1a8921a'::uuid and lower(e.essay_title) = lower(v.t) and e.deleted_at is null);
insert into public.essay_authors (essay_id, person_id, role, sort_order)
select e.id, (select p.id from public.people p where p.first_name is not distinct from a.f and p.middle_name is not distinct from a.m and p.last_name = a.l and p.suffix is not distinct from a.x and p.deleted_at is null order by p.created_at limit 1), a.role, a.so
from (values
('Chapter 1: The Science of Dogmatic Theology','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 2: The Method and Organization of Dogmatic Theology','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 3: The Formation of Dogma: East and West','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 4: Roman Catholic Dogmatics','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 5: Lutheran Dogmatics','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 6: Reformed Dogmatics','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 7: Scientific Foundations','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 8: Religious Foundations','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 9: The Idea of Revelation','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 10: General Revelation','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 11: Special Revelation','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 12: Revelation in Nature and Holy Scripture','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 13: The Inspiration of Scripture','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 14: The Attributes of Scripture','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 15: Faith and Theological Method','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 16: Faith and Its Ground','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 17: Faith and Theology','Herman',NULL,'Bavinck',NULL,'author',0)
) a(t, f, m, l, x, role, so)
join public.essays e on e.parent_book_id = 'dfd01ed5-5158-4fca-8ce8-41dfb1a8921a'::uuid and e.essay_title = a.t and e.deleted_at is null
where not exists (select 1 from public.essay_authors ea where ea.essay_id = e.id and ea.role = a.role)
on conflict do nothing;

-- Herman Bavinck, Reformed Dogmatics, vol. 2 (Baker Academic; ed. John Bolt, trans. John Vriend): all 14 chapters, chapter titles with starting pages (Syndetics table of contents).
-- Source: https://www.ecampus.com/reformed-dogmatics-vol-2-bavinck-herman/bk/9780801026553
-- Chapter-level only (sub-headings are not loaded). Idempotent additive insert.

insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Herman', NULL, 'Bavinck', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Herman' and p.middle_name is not distinct from NULL and p.last_name = 'Bavinck' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
select v.t, 'ab764f02-d09e-4a12-b610-90ebd1b21761'::uuid, v.ps, v.pe, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
       timestamptz '2026-12-11 08:41:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 08:41:00+00' + (v.o * interval '1 millisecond')
from (values
(0,'Chapter 1: The Incomprehensibility of God','27',NULL),
(1,'Chapter 2: The Knowledge of God','53',NULL),
(2,'Chapter 3: The Names of God','95',NULL),
(3,'Chapter 4: God’s Incommunicable Attributes','148',NULL),
(4,'Chapter 5: God’s Communicable Attributes','178',NULL),
(5,'Chapter 6: The Holy Trinity','256',NULL),
(6,'Chapter 7: The Divine Counsel','337',NULL),
(7,'Chapter 8: Creation','406',NULL),
(8,'Chapter 9: Heaven: The Spiritual World','443',NULL),
(9,'Chapter 10: Earth: The Material World','473',NULL),
(10,'Chapter 11: Human Origins','511',NULL),
(11,'Chapter 12: Human Nature','530',NULL),
(12,'Chapter 13: Human Destiny','563',NULL),
(13,'Chapter 14: Providence','591',NULL)
) v(o, t, ps, pe)
where not exists (select 1 from public.essays e where e.parent_book_id = 'ab764f02-d09e-4a12-b610-90ebd1b21761'::uuid and lower(e.essay_title) = lower(v.t) and e.deleted_at is null);
insert into public.essay_authors (essay_id, person_id, role, sort_order)
select e.id, (select p.id from public.people p where p.first_name is not distinct from a.f and p.middle_name is not distinct from a.m and p.last_name = a.l and p.suffix is not distinct from a.x and p.deleted_at is null order by p.created_at limit 1), a.role, a.so
from (values
('Chapter 1: The Incomprehensibility of God','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 2: The Knowledge of God','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 3: The Names of God','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 4: God’s Incommunicable Attributes','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 5: God’s Communicable Attributes','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 6: The Holy Trinity','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 7: The Divine Counsel','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 8: Creation','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 9: Heaven: The Spiritual World','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 10: Earth: The Material World','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 11: Human Origins','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 12: Human Nature','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 13: Human Destiny','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 14: Providence','Herman',NULL,'Bavinck',NULL,'author',0)
) a(t, f, m, l, x, role, so)
join public.essays e on e.parent_book_id = 'ab764f02-d09e-4a12-b610-90ebd1b21761'::uuid and e.essay_title = a.t and e.deleted_at is null
where not exists (select 1 from public.essay_authors ea where ea.essay_id = e.id and ea.role = a.role)
on conflict do nothing;

-- Herman Bavinck, Reformed Dogmatics, vol. 3 (Baker Academic; ed. John Bolt, trans. John Vriend): all 9 chapters, chapter titles with starting pages (Syndetics table of contents).
-- Source: https://www.ecampus.com/reformed-dogmatics-vol-3-sin-salvation/bk/9780801026560
-- Chapter-level only (sub-headings are not loaded). Idempotent additive insert.

insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Herman', NULL, 'Bavinck', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Herman' and p.middle_name is not distinct from NULL and p.last_name = 'Bavinck' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
select v.t, '5b2c1bd7-bf02-428e-87b3-8aa81142a7d2'::uuid, v.ps, v.pe, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
       timestamptz '2026-12-11 08:42:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 08:42:00+00' + (v.o * interval '1 millisecond')
from (values
(0,'Chapter 1: The Origin of Sin','25',NULL),
(1,'Chapter 2: The Spread of Sin','75',NULL),
(2,'Chapter 3: The Nature of Sin','126',NULL),
(3,'Chapter 4: The Punishment of Sin','158',NULL),
(4,'Chapter 5: The Covenant of Grace','193',NULL),
(5,'Chapter 6: The Person of Christ','233',NULL),
(6,'Chapter 7: Christ’s Humiliation','323',NULL),
(7,'Chapter 8: Christ’s Exaltation','418',NULL),
(8,'Chapter 9: The Order of Salvation','485',NULL)
) v(o, t, ps, pe)
where not exists (select 1 from public.essays e where e.parent_book_id = '5b2c1bd7-bf02-428e-87b3-8aa81142a7d2'::uuid and lower(e.essay_title) = lower(v.t) and e.deleted_at is null);
insert into public.essay_authors (essay_id, person_id, role, sort_order)
select e.id, (select p.id from public.people p where p.first_name is not distinct from a.f and p.middle_name is not distinct from a.m and p.last_name = a.l and p.suffix is not distinct from a.x and p.deleted_at is null order by p.created_at limit 1), a.role, a.so
from (values
('Chapter 1: The Origin of Sin','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 2: The Spread of Sin','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 3: The Nature of Sin','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 4: The Punishment of Sin','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 5: The Covenant of Grace','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 6: The Person of Christ','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 7: Christ’s Humiliation','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 8: Christ’s Exaltation','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 9: The Order of Salvation','Herman',NULL,'Bavinck',NULL,'author',0)
) a(t, f, m, l, x, role, so)
join public.essays e on e.parent_book_id = '5b2c1bd7-bf02-428e-87b3-8aa81142a7d2'::uuid and e.essay_title = a.t and e.deleted_at is null
where not exists (select 1 from public.essay_authors ea where ea.essay_id = e.id and ea.role = a.role)
on conflict do nothing;

-- Herman Bavinck, Reformed Dogmatics, vol. 4 (Baker Academic; ed. John Bolt, trans. John Vriend): all 18 chapters, chapter titles only (no pages in the source).
-- Source: https://heritagebooks.org/products/reformed-dogmatics-vol-4-holy-spirit-church-and-new-creation
-- Chapter-level only (sub-headings are not loaded). Idempotent additive insert.

insert into public.people (first_name, middle_name, last_name, suffix, created_by)
select 'Herman', NULL, 'Bavinck', NULL, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.people p where p.first_name is not distinct from 'Herman' and p.middle_name is not distinct from NULL and p.last_name = 'Bavinck' and p.suffix is not distinct from NULL and p.deleted_at is null);
insert into public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
select v.t, 'd29ccc81-e593-476a-b139-6c36034f71cc'::uuid, v.ps, v.pe, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
       timestamptz '2026-12-11 08:43:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 08:43:00+00' + (v.o * interval '1 millisecond')
from (values
(0,'Chapter 1: Calling and Regeneration',NULL,NULL),
(1,'Chapter 2: Conversion',NULL,NULL),
(2,'Chapter 3: Justification',NULL,NULL),
(3,'Chapter 4: Sanctification and Perseverance',NULL,NULL),
(4,'Chapter 5: The Church’s Spiritual Essence',NULL,NULL),
(5,'Chapter 6: The Church’s Spiritual Government',NULL,NULL),
(6,'Chapter 7: The Church’s Spiritual Power',NULL,NULL),
(7,'Chapter 8: The Spirit’s Means of Grace: Proclamation',NULL,NULL),
(8,'Chapter 9: The Spirit’s Means of Grace: The Sacraments',NULL,NULL),
(9,'Chapter 10: The Spirit’s Means of Grace: Baptism',NULL,NULL),
(10,'Chapter 11: The Spirit’s Means of Grace: The Lord’s Supper',NULL,NULL),
(11,'Chapter 12: The Question of Immortality',NULL,NULL),
(12,'Chapter 13: After Death, Then What?',NULL,NULL),
(13,'Chapter 14: Between Death and Resurrection',NULL,NULL),
(14,'Chapter 15: Visions of the End',NULL,NULL),
(15,'Chapter 16: Israel, the Millennium, and Christ’s Return',NULL,NULL),
(16,'Chapter 17: The Day of the Lord',NULL,NULL),
(17,'Chapter 18: The Renewal of Creation',NULL,NULL)
) v(o, t, ps, pe)
where not exists (select 1 from public.essays e where e.parent_book_id = 'd29ccc81-e593-476a-b139-6c36034f71cc'::uuid and lower(e.essay_title) = lower(v.t) and e.deleted_at is null);
insert into public.essay_authors (essay_id, person_id, role, sort_order)
select e.id, (select p.id from public.people p where p.first_name is not distinct from a.f and p.middle_name is not distinct from a.m and p.last_name = a.l and p.suffix is not distinct from a.x and p.deleted_at is null order by p.created_at limit 1), a.role, a.so
from (values
('Chapter 1: Calling and Regeneration','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 2: Conversion','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 3: Justification','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 4: Sanctification and Perseverance','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 5: The Church’s Spiritual Essence','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 6: The Church’s Spiritual Government','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 7: The Church’s Spiritual Power','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 8: The Spirit’s Means of Grace: Proclamation','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 9: The Spirit’s Means of Grace: The Sacraments','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 10: The Spirit’s Means of Grace: Baptism','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 11: The Spirit’s Means of Grace: The Lord’s Supper','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 12: The Question of Immortality','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 13: After Death, Then What?','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 14: Between Death and Resurrection','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 15: Visions of the End','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 16: Israel, the Millennium, and Christ’s Return','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 17: The Day of the Lord','Herman',NULL,'Bavinck',NULL,'author',0),
('Chapter 18: The Renewal of Creation','Herman',NULL,'Bavinck',NULL,'author',0)
) a(t, f, m, l, x, role, so)
join public.essays e on e.parent_book_id = 'd29ccc81-e593-476a-b139-6c36034f71cc'::uuid and e.essay_title = a.t and e.deleted_at is null
where not exists (select 1 from public.essay_authors ea where ea.essay_id = e.id and ea.role = a.role)
on conflict do nothing;

-- Synopsis of a Purer Theology (Synopsis Purioris Theologiae), vol. 1: Disputations 1-23 (Brill, 2014; Latin text and English translation): the preface and 23 disputations.
-- Source: Brill's table of contents and chapter page ranges for the volume, https://brill.com/display/title/19513. Disputations XI-XIII have no page range in Brill's listing, so they carry titles only.
-- The Latin disputation titles are kept as Brill prints them. Idempotent additive insert.

insert into public.essays (essay_title, parent_book_id, page_start, page_end, created_by, created_at, updated_at)
select v.t, 'a06e57d1-c4f0-44c0-96ca-1212f9e3dfa2'::uuid, v.ps, v.pe, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid,
       timestamptz '2026-12-11 08:50:00+00' + (v.o * interval '1 millisecond'), timestamptz '2026-12-11 08:50:00+00' + (v.o * interval '1 millisecond')
from (values
(0,'Praefatio ad Illustrissimos, Potentissimosque Hollandiae Westfrisiaeque Ordines','21','29'),
(1,'Disputatio I: De Sacrosancta Theologia','30','47'),
(2,'Disputatio II: De Sacrae Scripturae Necessitate et Auctoritate','48','73'),
(3,'Disputatio III: De Libris Canonicis et Apocryphis','74','105'),
(4,'Disputatio IV: De Sacrae Scripturae Perfectione, et Inutili Traditionum Non Scriptarum ad Eam Adjectione','106','127'),
(5,'Disputatio V: De Sacrae Scripturae Perspicuitate et Interpretatione','128','149'),
(6,'Disputatio VI: De Natura Dei et Divinis Attributis','150','183'),
(7,'Disputatio VII: De Sacrosancta Trinitate','184','201'),
(8,'Disputatio VIII: De Persona Patris et Filii','202','227'),
(9,'Disputatio IX: De Persona Spiritus Sancti','228','245'),
(10,'Disputatio X: De Mundi Creatione','246','259'),
(11,'Disputatio XI: De Providentia Dei',NULL,NULL),
(12,'Disputatio XII: De Angelis Bonis ac Malis',NULL,NULL),
(13,'Disputatio XIII: De Homine ad Imaginem Dei Creato',NULL,NULL),
(14,'Disputatio XIV: De Lapsu Adami','338','349'),
(15,'Disputatio XV: De Peccato Originali','350','383'),
(16,'Disputatio XVI: De Peccato Actuali','384','405'),
(17,'Disputatio XVII: De Libero Arbitrio','406','431'),
(18,'Disputatio XVIII: De Lege Dei','432','451'),
(19,'Disputatio XIX: De Idololatria','452','487'),
(20,'Disputatio XX: De Juramento','488','511'),
(21,'Disputatio XXI: De Sabbatho et Die Dominico','512','555'),
(22,'Disputatio XXII: De Evangelio','556','573'),
(23,'Disputatio XXIII: De Veteri et Novo Testamento','574','602')
) v(o, t, ps, pe)
where not exists (select 1 from public.essays e where e.parent_book_id = 'a06e57d1-c4f0-44c0-96ca-1212f9e3dfa2'::uuid and lower(e.essay_title) = lower(v.t) and e.deleted_at is null);
