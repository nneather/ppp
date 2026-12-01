-- =============================================================================
-- "Need to add" moves from contacts to households
-- Filed: 2026-12-01
--
-- The missing person (spouse, kid) belongs to the family, not one member, and
-- the Christmas list works by household. Step 1 of 2: add the household column
-- and copy any existing contact flags onto their household (distinct values,
-- comma-joined). Non-breaking: contacts.needs_to_add stays until step 2
-- (20261201200000) drops it after the new code is deployed.
--
-- HOW TO APPLY:
--   npm run supabase:db:push:dry → review → npm run supabase:db:push
-- =============================================================================

alter table public.households
  add column if not exists needs_to_add text;

comment on column public.households.needs_to_add is
  'Who still needs adding to this household (e.g. "spouse", "kid"). NULL = nothing pending.';

update public.households h
set needs_to_add = f.flags
from (
  select household_id, string_agg(distinct trim(needs_to_add), ', ') as flags
  from public.contacts
  where deleted_at is null
    and household_id is not null
    and nullif(trim(needs_to_add), '') is not null
  group by household_id
) f
where h.id = f.household_id
  and h.needs_to_add is null;
