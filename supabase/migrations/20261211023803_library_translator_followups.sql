-- library_translator_followups (2026-12-10)
-- Follow-ups from the translator research (Dec 10). Additive inserts and small corrective updates only.

-- Keil & Delitzsch vol. 8 (Jeremiah, Lamentations): the Eerdmans/Hendrickson reprint credits two translators,
-- David Patrick (Jeremiah, vol. 1) and James Kennedy (vol. 2: rest of Jeremiah and Lamentations).
-- David Patrick is already linked; add James Kennedy (a different person from the existing 'James M. Kennedy').
INSERT INTO public.people (id, first_name, middle_name, last_name, suffix, aliases, created_by)
SELECT '284cfc24-8bdd-5f56-9564-fb4c67f2fdf5'::uuid, 'James', NULL, 'Kennedy', NULL, '{}'::text[], 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
WHERE NOT EXISTS (SELECT 1 FROM public.people p WHERE p.id = '284cfc24-8bdd-5f56-9564-fb4c67f2fdf5'::uuid);

INSERT INTO public.book_authors (book_id, person_id, role, sort_order)
SELECT b.id, '284cfc24-8bdd-5f56-9564-fb4c67f2fdf5'::uuid, 'translator', 2
FROM public.books b
JOIN public.series s ON s.id = b.series_id AND s.name = 'Keil and Delitzsch Commentary' AND s.deleted_at IS NULL
WHERE b.volume_number = '8' AND b.title = 'Jeremiah, Lamentations' AND b.deleted_at IS NULL
ON CONFLICT DO NOTHING;

-- The Count of Monte Cristo (Book League of America, 1940) was filed under the Barnes & Noble Classics series by mistake
-- (The Book League's The Three Musketeers has no series). Take it out of that series.
UPDATE public.books b SET series_id = NULL, updated_at = now()
FROM public.series s
WHERE s.id = b.series_id AND s.name = 'Barnes and Noble Classics' AND s.deleted_at IS NULL
  AND b.id = '45d6ace9-da55-43ea-b0a1-2b0874063413' AND b.publisher = 'The Book League of America';

-- Second 'The Idiot' row (AST, ISBN 9789750527388): the ISBN belongs to Elif Batuman's Turkish-language 'Budala'
-- (Iletisim Yayinlari, 403 pp., trans. Hande Donmez), not to Dostoevsky. The AST / 1969 / 432-page facts look like an
-- Open Library title-only mash-up. It is not a Barnes & Noble Classics book: take it out of that series and flag it for a copyright-page check.
UPDATE public.books b SET series_id = NULL, needs_review = true,
  needs_review_note = 'ISBN 9789750527388 is Elif Batuman''s Turkish edition "Budala" (Iletisim, 403 pp., trans. Hande Donmez), not Dostoevsky. Publisher/year (AST, 1969) came from a title-only match. Check the copyright page: is this Dostoevsky''s Idiot (which edition/translator?) or Batuman''s The Idiot (Penguin)?',
  updated_at = now()
FROM public.series s
WHERE s.id = b.series_id AND s.name = 'Barnes and Noble Classics' AND s.deleted_at IS NULL
  AND b.id = '3bde9e34-8261-478f-aae2-b51a0c28fc12' AND b.isbn = '9789750527388';
