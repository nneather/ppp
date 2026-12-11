-- Metadata fixes found while loading contents for the "academic core" books (2026-12-10). Updates and additive inserts only; nothing deleted.
-- Evidence: publisher/catalog pages noted per statement.

-- Josephus, The Complete Works (Kregel, 1999): Whiston was credited as author. Josephus is the author, Whiston the translator (Whiston's 1737 translation).
insert into public.book_authors (book_id, person_id, role, sort_order)
select b.id, p.id, 'author', 0
from public.books b, public.people p
where b.id::text like 'c1dff6bc-%' and p.first_name = 'Flavius' and p.last_name = 'Josephus' and p.deleted_at is null
on conflict do nothing;
update public.book_authors ba set role = 'translator', sort_order = 1
where ba.book_id::text like 'c1dff6bc-%' and ba.role = 'author'
  and ba.person_id in (select id from public.people where first_name = 'William' and last_name = 'Whiston' and deleted_at is null);
update public.books set publisher_location = 'Grand Rapids, MI', publisher_location_display = 'Grand Rapids, MI'
where id::text like 'c1dff6bc-%' and publisher_location is null;  -- Kregel Academic, Grand Rapids (same imprint city as Discovering the Septuagint)

-- Philo, The Works of Philo (Hendrickson, 1993): C. D. Yonge was credited as author; Yonge is the translator, Philo the author.
insert into public.book_authors (book_id, person_id, role, sort_order)
select b.id, p.id, 'author', 0
from public.books b, public.people p
where b.id::text like 'd004691f-%' and p.first_name is null and p.last_name = 'Philo' and p.deleted_at is null
on conflict do nothing;
update public.book_authors ba set role = 'translator', sort_order = 1
where ba.book_id::text like 'd004691f-%' and ba.role = 'author'
  and ba.person_id in (select id from public.people where last_name = 'Yonge' and deleted_at is null);

-- Readings from the First-Century World (Baker Academic, 1998; ISBN 9780801021572): an edited volume (Elwell and Yarbrough, eds.) with no publisher/year/ISBN on file.
-- Source: Baker Academic product page and Syndetics record, https://www.ecampus.com/readings-from-firstcentury-world-primary/bk/9780801021572
update public.books set work_type = 'edited_volume', publisher = 'Baker Academic', publisher_id = '6cf4d7ef-9825-4f40-8821-ac0f6f56fcbc',
  publisher_location = 'Grand Rapids, MI', publisher_location_display = 'Grand Rapids, MI', publisher_canonical_display = 'Baker Academic',
  year = 1998, isbn = coalesce(isbn, '9780801021572')
where id::text like '622a1e00-%' and publisher is null;
update public.book_authors set role = 'editor' where book_id::text like '622a1e00-%' and role = 'author';

-- Spiritual and Anabaptist Writers (Library of Christian Classics 25; WJK paperback reissue 2006, ISBN 9780664241506; first published 1957 by Westminster Press): edited volume; Williams and Mergal are editors.
-- Source: copyright page of the 2006 reissue ("(c) 1957 The Westminster Press. Paperback reissued 2006 by Westminster John Knox Press") and ISBN 978-0-664-24150-6.
update public.books set work_type = 'edited_volume', year = 2006, original_year = coalesce(original_year, 1957)
where id::text like '566ec3f4-%' and year = 1957 and publisher = 'Westminster John Knox';
update public.book_authors set role = 'editor' where book_id::text like '566ec3f4-%' and role = 'author';

-- Discovering the Septuagint: A Guided Reader (Kregel Academic, 2016): written by Karen H. Jobes (she is the author, not the editor); not an edited volume.
-- Source: Kregel Academic product page, https://www.kregel.com/karen-h-jobes/discovering-the-septuagint/
update public.books set work_type = 'monograph' where id::text like '9d36dddd-%' and work_type = 'edited_volume';
update public.book_authors set role = 'author' where book_id::text like '9d36dddd-%' and role = 'editor';

-- Flags for review (evidence in each note); data left as entered.
update public.books set needs_review = true,
  needs_review_note = 'ISBN 9788185301754 is The Complete Works of Swami Vivekananda (9 vols, Advaita Ashrama), not a Pseudo-Dionysius book. Title, author, publisher and year disagree; check the copyright page (possibly Pseudo-Dionysius: The Complete Works, trans. Colm Luibheid, Paulist Press, 1987).'
where id::text like '5e8661d6-%' and not needs_review;
update public.books set needs_review = true,
  needs_review_note = 'ISBN 9780842346672 is the 1982 second edition (IVP/Tyndale House, ed. J. D. Douglas and N. Hillyer), but this row says 1962 first edition (Eerdmans). Check which edition is on the shelf; the 1st ed. (1962) has no matching ISBN.'
where id::text like 'ee5415ca-%' and not needs_review;
update public.books set needs_review = true,
  needs_review_note = 'Publisher "Gale Ecco, Print Editions" (2018) with ISBN 9781379450610 is an 18th-century reprint imprint and cannot be the New Bible Dictionary. Likely the 1982 2nd ed. (IVP/Tyndale House, ISBN 9780842346672); check the copyright page.'
where id::text like 'c789c3cb-%' and not needs_review;
update public.books set needs_review = true,
  needs_review_note = 'Year 1848 is the first (Bagster) edition; Hendrickson is a reprint and the reprint year is not recorded. Check the copyright page for the Hendrickson printing year and set original year 1848.'
where id::text like '5de28a63-%' and not needs_review;
update public.books set needs_review = true,
  needs_review_note = 'No publisher, year, edition or ISBN on file. Baker Academic published the 3rd ed. (2007, ISBN 9780801034688); the 2nd ed. was Baker Book House (1999). Check the copyright page, and that Holmes is listed as editor/translator.'
where id::text like '01102392-%' and not needs_review;
update public.books set needs_review = true,
  needs_review_note = 'Two identical rows (same title, publisher, year, no volume number). The work is two volumes (Vol. 1: Introduction and Domains; Vol. 2: Indices). Check the spines: set volume numbers 1 and 2, or merge if it is one copy entered twice.'
where id::text like any (array['dc7e1cac-%','53ef95bf-%']) and not needs_review;
