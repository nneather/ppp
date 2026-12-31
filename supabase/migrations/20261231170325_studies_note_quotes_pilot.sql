-- Pilot quote entries for the ABD "Dress and Ornamentation" study source
-- (study_sources a397c165-41bf-4ca3-877a-23df372370b8) on the Gold and Pearls
-- paper (d402664b-ca63-48fe-8a90-9d2978c643c2). DML only.
-- Fixed ids; each row inserts only when the source row exists on that paper and
-- the id is not already present. created_by is the source row's created_by.
-- study_sources (including its notes column) is not touched.

insert into public.study_notes
  (id, paper_id, sermon_id, source_id, page, quote, body, sort_order, created_by)
select v.id::uuid, s.paper_id, null, s.id, v.page, v.quote, v.body, v.sort_order, s.created_by
from (values
  (
    '6f3b2c1e-8d4a-4f7b-9c2e-5a1d7e3b9f04',
    1,
    '235',
    'Roman citizens were especially status conscious, and this was reflected in the quality color and design of their clothing.',
    'This means I need to make sure that I check where each letter was written to.'
  ),
  (
    'b81e4a7d-2c93-4e5f-a6d1-0f8c3b7e2a95',
    2,
    '236',
    'by the time of the empire, however, the wearing of tunics with purple bands was widespread (Bonfante and Jaunzems 1988: 1402–1403).',
    ''
  ),
  (
    '3d9a7f12-e4b6-4c08-8b5a-c27e1f6d4a83',
    3,
    '236',
    'As with men, outer garments of wealthy women could be made of linen with gold woven into the fabric (T. Job 25:7; Jos. Asen. 5:5)',
    ''
  )
) as v(id, sort_order, page, quote, body)
join public.study_sources s
  on s.id = 'a397c165-41bf-4ca3-877a-23df372370b8'::uuid
 and s.paper_id = 'd402664b-ca63-48fe-8a90-9d2978c643c2'::uuid
where not exists (
  select 1 from public.study_notes n where n.id = v.id::uuid
)
on conflict (id) do nothing;
