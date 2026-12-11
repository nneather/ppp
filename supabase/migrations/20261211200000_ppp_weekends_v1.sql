-- ppp_weekends_v1.sql
-- Weekends module v1 — rolling "which weeks are busy" planner (decision 369).
--
-- weekends       one row per week, keyed by its Sunday (week_of). Weeks with no
--                row still show as open in the UI; a row is created on first add.
-- weekend_items  the things on a week. Full original text is always kept;
--                starts_on / ends_on are an optional parse of a leading day
--                ("17 Picnic", "22-26 GA").
--
-- Reuses: set_updated_at, write_audit_log, app_is_owner.
-- RLS: owner-only, copied from postcard_designs_owner (contacts postcards),
-- with the helper wrapped as (SELECT ...) per decision 367.
-- Deviation: weekends.week_of is a full UNIQUE (not partial on deleted_at) so
-- PostgREST upsert onConflict works (same reason as sports, decision in v1).

begin;

-- ───────────────────────────────────────────────────────────────────────────
-- 1. module_registry
-- ───────────────────────────────────────────────────────────────────────────
insert into public.module_registry (slug, label, sort_order)
values ('weekends', 'Weekends', 58)
on conflict (slug) do nothing;

-- ───────────────────────────────────────────────────────────────────────────
-- 2. weekends
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.weekends (
  id          uuid primary key default gen_random_uuid(),
  week_of     date not null,
  note        text,
  deleted_at  timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid references public.profiles(id),
  constraint weekends_week_of_key unique (week_of),
  constraint weekends_week_of_sunday check (extract(isodow from week_of) = 7)
);

-- ───────────────────────────────────────────────────────────────────────────
-- 3. weekend_items
-- ───────────────────────────────────────────────────────────────────────────
create table if not exists public.weekend_items (
  id            uuid primary key default gen_random_uuid(),
  weekend_id    uuid not null references public.weekends(id),
  text          text not null,
  is_tentative  boolean not null default false,
  sort_order    int not null default 0,
  starts_on     date,
  ends_on       date,
  deleted_at    timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  created_by    uuid references public.profiles(id),
  constraint weekend_items_text_check check (length(btrim(text)) > 0),
  constraint weekend_items_dates_check
    check (ends_on is null or (starts_on is not null and ends_on >= starts_on))
);

create index if not exists idx_weekend_items_weekend_id
  on public.weekend_items (weekend_id, sort_order);

-- ───────────────────────────────────────────────────────────────────────────
-- 4. Triggers
-- ───────────────────────────────────────────────────────────────────────────
drop trigger if exists trg_weekends_updated_at on public.weekends;
create trigger trg_weekends_updated_at
  before update on public.weekends
  for each row execute function public.set_updated_at();

drop trigger if exists trg_weekend_items_updated_at on public.weekend_items;
create trigger trg_weekend_items_updated_at
  before update on public.weekend_items
  for each row execute function public.set_updated_at();

drop trigger if exists trg_audit_weekends on public.weekends;
create trigger trg_audit_weekends
  after insert or update or delete on public.weekends
  for each row execute function public.write_audit_log();

drop trigger if exists trg_audit_weekend_items on public.weekend_items;
create trigger trg_audit_weekend_items
  after insert or update or delete on public.weekend_items
  for each row execute function public.write_audit_log();

-- ───────────────────────────────────────────────────────────────────────────
-- 5. RLS — owner-only (same shape as postcard_designs_owner)
-- ───────────────────────────────────────────────────────────────────────────
alter table public.weekends      enable row level security;
alter table public.weekend_items enable row level security;

drop policy if exists weekends_owner on public.weekends;
create policy weekends_owner on public.weekends
  for all
  using ((select public.app_is_owner()))
  with check ((select public.app_is_owner()));

drop policy if exists weekend_items_owner on public.weekend_items;
create policy weekend_items_owner on public.weekend_items
  for all
  using ((select public.app_is_owner()))
  with check ((select public.app_is_owner()));

-- ───────────────────────────────────────────────────────────────────────────
-- 6. GRANTs (no anon grant: owner-only, like postcards)
-- ───────────────────────────────────────────────────────────────────────────
grant select, insert, update, delete on public.weekends      to authenticated, service_role;
grant select, insert, update, delete on public.weekend_items to authenticated, service_role;

commit;
