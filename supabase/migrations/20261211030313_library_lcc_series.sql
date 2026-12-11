-- Library of Christian Classics series (Westminster Press / WJK, 26 vols., 1953-69). Citation on, abbreviation LCC, so notes read "LCC 3".
-- books.total_volumes stays NULL on these rows: in the Turabian formatter total_volumes > 1 marks a multi-volume set and suppresses the series number (publication.ts formatSeriesSegment). The series table has no total-volumes column.
insert into public.series (name, abbreviation, include_in_citation, created_by)
select 'Library of Christian Classics', 'LCC', true, 'a14833c9-459e-4667-aef3-dae698734f6d'::uuid
where not exists (select 1 from public.series s where s.deleted_at is null and (s.name = 'Library of Christian Classics' or s.abbreviation = 'LCC'));

-- LCC 3: Christology of the Later Fathers (ed. Hardy with Richardson). LCC 25: Spiritual and Anabaptist Writers (ed. Williams and Mergal).
update public.books b set series_id = s.id, volume_number = v.vol
from public.series s, (values ('2a24eb12-c917-4ed4-aedc-e4d5cdb4a64c'::uuid, '3'), ('566ec3f4-7f36-4b45-8fc0-4f3a511d5ae3'::uuid, '25')) v(id, vol)
where s.name = 'Library of Christian Classics' and s.deleted_at is null
  and b.id = v.id and b.series_id is null and b.deleted_at is null;
