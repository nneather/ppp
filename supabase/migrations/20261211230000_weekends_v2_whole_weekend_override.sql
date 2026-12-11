-- weekends_v2_whole_weekend_override (decision 370)
-- Additive only; no policy or grant changes (weekends_owner / weekend_items_owner cover new columns).
--   weekend_items.whole_weekend  — set by hand for trips with no dates ("Texas"); firm + true → busy.
--   weekends.busy_override       — Parker's manual level; null = computed.
-- Plus: "W) " → "Work: " on the 2022 items, and soft-delete the five 2027 "Preaching: …" items from 369. The week now
-- reads those sermons straight from the sermons table.

begin;

alter table public.weekend_items
  add column if not exists whole_weekend boolean not null default false;

alter table public.weekends
  add column if not exists busy_override text;

alter table public.weekends
  drop constraint if exists weekends_busy_override_check;
alter table public.weekends
  add constraint weekends_busy_override_check
  check (busy_override is null or busy_override in ('open', 'light', 'busy'));

update public.weekend_items i
set deleted_at = now()
from public.weekends w
where w.id = i.weekend_id
  and i.deleted_at is null
  and i.text like 'Preaching: %'
  and w.week_of in ('2027-02-28', '2027-03-28', '2027-04-18', '2027-05-02', '2027-05-16');

-- 2022 list: "W)" meant "Work" (Parker, 2026-12-11). Text change only.
update public.weekend_items i
set text = 'Work: ' || substr(i.text, 4)
from public.weekends w
where w.id = i.weekend_id
  and i.deleted_at is null
  and i.text like 'W) %'
  and w.week_of between '2022-01-01' and '2023-01-01';

commit;
