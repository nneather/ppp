# 370 — Weekends v2: sermons from the sermons table, whole-weekend rule, manual override

**Date:** 2026-12-11
**Module:** weekends (builds on [369](369-weekends-module.md))
**Asked by:** Parker — "Sermons can just pull from the sermon tab … the letter S … in the corner. Then one firm multidate plan should mark a weekend as busy (eg Timothy weekend, other trips, etc.) but this would need to avoid weekday plans."

## What shipped

- **Migration** `20261211222606_weekends_v2_whole_weekend_override` (additive; no policy or grant changes — `weekends_owner` / `weekend_items_owner` are `FOR ALL` and cover the new columns):
  - `weekend_items.whole_weekend boolean not null default false` — set by hand ("Whole weekend" checkbox in the item editor) for trips without dates ("Texas").
  - `weekends.busy_override text` + check (`null` / `open` / `light` / `busy`). `null` = computed.
  - Soft-deleted the five 2027 `Preaching: …` items from 369 (the week now reads those sermons from `sermons`).
  - 2022 list: `W) ` meant **Work** → 6 items rewritten to `Work: …` (text only). `scripts/weekends/overrides.json` updated so a re-import matches.
- **Sermons**: `/weekends` reads `sermons` (user client, RLS) with venue. Sermon date → week: Thu–Sun → that Sunday, Mon–Wed → the previous Sunday (`weekKeyForEvent`). Square gets an **S** badge (top right); the week sheet and "Next 8 weekends" show "S: venue · passage" linking to `/studies/sermons/[id]` (read-only here).
- **Week override**: Auto / Open / Light / Busy segmented control in the week sheet (creates the week row if needed). Override wins; overridden squares get a small dot (top left).
- **"Next 6 months"** now starts at the first week of the current month and runs six month rows forward (no weeks back).

## Busy level (`busyLevel`)

| Level      | Rule                                                                       |
| ---------- | -------------------------------------------------------------------------- |
| Busy       | 2+ firm plans (a sermon counts as one), **or** one firm whole-weekend plan |
| Light      | one firm plan, or only maybes                                              |
| Open       | nothing                                                                    |
| (override) | Parker's pick wins                                                         |

- **Whole-weekend plan** = firm item whose `starts_on`–`ends_on` covers 2+ days and touches Saturday or Sunday of that week (Timothy Thu–Sun, NCAA Thu–Sat count; TGC Mon–Wed, ETS Tue–Thu, GA Mon–Fri don't), or `whole_weekend = true`. Maybes never make a week busy on their own. Nothing else sets `whole_weekend` automatically (Presbytery weekends are a one-tap override).
- **No double counting**: a firm list line on a sermon's week is treated as that sermon when it names the sermon's church (first distinctive word of the venue, consonant match so "Grandcoate" = "Grandcote"; "Mt."/"Presbyterian"/"Church" ignored) or is a preaching note ("Preach", "Preaching"). Shown as "· same as sermon". Applied on **29 weeks** of current data.

## Effect on current data

12 weeks changed colour: 11 light → busy, 1 open → light (2025-02-02, Covenant Seminary sermon with no list line). Busy by date rule: Chris in town (May 2025), Sam in MO (Jan 27–31 2026), Mt. Zion/Gma/Mom (Oct 8–11 2026), Timothy (Jan 7–10 2027). Others are a sermon plus a separate plan (e.g. Jimmy's Wedding, Hannah's Graduation, Naples, Fly to Baltimore). Known gap: "Coulterville Illinois" (Jan 18 2026) is the Grandcote sermon town, so that week counts twice — override or edit if it matters.

## Tests

`weeks.test.ts` / `loaders.test.ts`: whole-weekend spans incl. weekday-only exclusions, manual flag, maybes never busy, sermon = one firm plan, dedupe (Mt. Zion, Grandcoate, Preaching, Res Pres), venue keyword, sermon week mapping (Tue → previous Sunday), override wins, month-start rolling window.
