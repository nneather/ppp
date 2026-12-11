# PLAN.md — Parker's Platform (ppp)

**Last updated:** 2026-12-10 — Papers: commentary shelf + Find sources ([363](docs/decisions/363-paper-commentaries-and-find-sources.md)); earlier: Library: Pseudo-Dionysius, Holmes, Calvin LCC 20–21, NBD editions ([362](docs/decisions/362-library-dionysius-holmes-calvin-nbd.md)); earlier: ISBE (5 vols, 6,836 articles with pages) + IVP DOTP/DNTB lists ([361](docs/decisions/361-library-isbe-and-ivp-lists.md)); earlier: Harvard Classics page numbers ([360](docs/decisions/360-library-harvard-classics-page-numbers.md)).

**How to use this file — read this first:**

- **What this file is:** the *current* state of ppp — active focus, live session prompts, and the Next-up queue. **Keep it lean.** It's pasted into every Claude.ai "Parker's Platform" session and auto-read by Cursor, so every line costs context on every session.
- **Where history lives (NOT here):** completed work is recorded in **`docs/decisions/NNN-*.md`** (one per session/decision) and the per-module **`docs/POS_*_Build_Tracker.md`**. This file *points* to them; it does not duplicate them. When you need past detail, look there.
- **At the end of every session, in this order:**
  1. Write/append the decision doc: `docs/decisions/<next-free-number>-*.md` (format: see any recent one).
  2. Tick the module's `docs/POS_*_Build_Tracker.md`.
  3. Update this file: bump **Last updated**; refresh the module row's *state* (a short status, **not** a citation trail); add one line to **Recent decisions** and **trim that list back to the last 5**; and **delete any session prompt you just completed** (its detail now lives in the decision doc).
- **Prompt policy:** keep a full copy-paste prompt only for *Do-now / Next* work. Deferred / someday items get a **one-line pointer** to their decision doc, not a full block.

---

## Current focus

**Fall semester window ([138](docs/decisions/138-fall-semester-priorities.md) / [139](docs/decisions/139-lightweight-crm-fall-priority.md)):** **classwork** + **lightweight CRM/contacts** (meet cadence, Christmas cards; mailing-list send later).

- **Classwork** — Sessions 0–2 shipped ([153](docs/decisions/153-classwork-session-1.md), [161](docs/decisions/161-classwork-session-2.md)). **Papers Sessions 1–2 shipped** ([189](docs/decisions/189-classwork-papers-session-1.md), [190](docs/decisions/190-classwork-papers-session-2.md)). **Canvas FA-26 import applied** ([216](docs/decisions/216-canvas-classwork-import.md)). **List/dashboard quick complete + reschedule** ([242](docs/decisions/242-ritual-checkin-flexible-assignments.md)).
- **Contacts / CRM** — Sessions 1–3 + period cadence / import ([210](docs/decisions/210-contacts-semester-period-cadence.md)) + due integrity ([212](docs/decisions/212-contacts-due-integrity.md)) + frequency labels ([213](docs/decisions/213-contacts-frequency-labels.md)) + roster sort ([214](docs/decisions/214-contacts-roster-sort.md)) + **live search / compact roster** ([223](docs/decisions/223-contacts-roster-search-density.md)) + **green check when current this period** ([230](docs/decisions/230-contacts-roster-current-check.md)) + **saved default grouping** ([231](docs/decisions/231-contacts-default-grouping.md)). Christmas Has-address seed in November; mailing send later.
- **MCP read-only v1** ([144](docs/decisions/144-ppp-mcp-readonly-v1.md)) + classwork tools ([161](docs/decisions/161-classwork-session-2.md)) + health filters ([164](docs/decisions/164-mcp-list-project-health-filters.md)) + `list_week_tasks` ([165](docs/decisions/165-mcp-list-week-tasks.md)/[184](docs/decisions/184-mcp-monday-protocol-finetune.md)) + contacts ([180](docs/decisions/180-contacts-session-2.md)).
- Madison shelf QA after Aug 9. Personal priorities: `~/Neal/context/current-priorities.md`.

Nearest hard dates:
- **2026-08-09** — return from Madison; library Wave 2 execution + shelf QA window opens.
- **2026-08-31** — fall semester starts; classwork ready; fall-semester-ready citations, **incl. article-level** (signed articles/essays: ABD, TDNT, IVP dicts, essay collections).

---

## Active modules

| Module | Tracker | State |
|---|---|---|
| Invoicing | [docs/POS_Invoicing_Build_Tracker.md](docs/POS_Invoicing_Build_Tracker.md) | ✅ Code complete + analytics, one-offs, and list mark-paid. The send email is the `invoicing.invoice` template; the note typed at send fills `{{invoice.message}}` ([323](docs/decisions/323-email-template-uses.md)). **Open:** key rotation (#4, Sep 2026). |
| Library | [docs/POS_Library_Build_Tracker.md](docs/POS_Library_Build_Tracker.md) | ✅ Trip build + Wave 2. Passage sections live. **Turretin and Calvin scripture indexes imported.** Nov 14 shelf is in ([318](docs/decisions/318-library-nov14-shelf-batch.md)). Dec 3 paperback shelf batch in ([343](docs/decisions/343-library-dec3-shelf-batch.md)). Tolkien Collected Poems (3 vols) in ([344](docs/decisions/344-library-tolkien-collected-poems.md)). Cosper *The Church in Dark Times* in ([351](docs/decisions/351-library-church-in-dark-times.md)). **Checkout** can send several books to one person in one email. Each copy has its own due date; one reminder per person lists what is still out ([327](docs/decisions/327-batch-checkout-due-dates.md)). **Open:** van Mastricht source; August shelf QA — Madison. |
| Projects | [docs/POS_Projects_Build_Tracker.md](docs/POS_Projects_Build_Tracker.md) | ✅ v1 complete + fall MYN polish + desktop home dashboard + **Outlook-style right Now pane** ([206](docs/decisions/206-outlook-right-now-pane.md)) + MCP week/health finetune ([184](docs/decisions/184-mcp-monday-protocol-finetune.md)). **Weekly Status auto-completes when check-in is done** ([242](docs/decisions/242-ritual-checkin-flexible-assignments.md)). Owner E2E smoke 2026-07-22 passed. Viewer access owner-only by design. |
| Sports | [docs/POS_Sports_Build_Tracker.md](docs/POS_Sports_Build_Tracker.md) | Scores, Standings, and Teams. Standings and the follow list use conference dropdowns; college football is subdivision then conference ([300](docs/decisions/300-sports-navigation.md)). |
| Sermons | [docs/POS_Sermons_Build_Tracker.md](docs/POS_Sermons_Build_Tracker.md) | ✅ v1 + venue logistics. List and by-book now live under Studies ([244](docs/decisions/244-studies-session-1.md)). Venues stay in settings. Dashboard panel is the next three; header → list, row → sermon ([293](docs/decisions/293-dashboard-upcoming-sermons.md)). |
| Studies | [docs/POS_Studies_Build_Tracker.md](docs/POS_Studies_Build_Tracker.md) | Sessions 0–4 shipped. Notes lead the page. Add source takes a DOI, ISBN, or title. Record fills the capture line for review. Copy notes is plain text. Footnote and Short mark cited. Copy bibliography and .docx include candidates while every source is still a candidate ([320](docs/decisions/320-psalm-23-bibliography-export.md)). Papers show a closed Commentaries row for every passage's Bible book, and a **Find sources** drawer that ranks library hits and adds them as candidates ([363](docs/decisions/363-paper-commentaries-and-find-sources.md)). |
| Classwork | [docs/POS_Classwork_Build_Tracker.md](docs/POS_Classwork_Build_Tracker.md) | ✅ Sessions 0–2 + papers history + Canvas import + quick complete ([242](docs/decisions/242-ritual-checkin-flexible-assignments.md)). Papers UI is `/studies/papers`; classwork keeps a Papers link. Phone: desktop sidebar + dashboard glance ([292](docs/decisions/292-mobile-tab-studies.md)). |
| Contacts / CRM | [docs/POS_Contacts_Build_Tracker.md](docs/POS_Contacts_Build_Tracker.md) | ✅ Sessions 1–3 + period cadence + roster sort / search / current check + **saved default grouping** ([231](docs/decisions/231-contacts-default-grouping.md)). Due lists group Quarterly → Semester → Annual, with up/down to step one frequency ([296](docs/decisions/296-due-frequency-nudge.md)). Each list is its own page, with quick links from Contacts ([326](docs/decisions/326-contact-list-pages.md)). Combined import lists are split onto 229, STL, and Timothy ([331](docs/decisions/331-split-comma-contact-lists.md)). Open: Christmas Has-address seed (Nov); mailing send later; **≠ library `people`.** |
| MCP | [scripts/ppp-mcp/README.md](scripts/ppp-mcp/README.md) | ✅ Read-only v1 + Monday-protocol finetune ([184](docs/decisions/184-mcp-monday-protocol-finetune.md)) + study tools ([248](docs/decisions/248-studies-session-4.md)). `suggest_sources` includes `passage_sections` ([251](docs/decisions/251-studies-passage-section-import.md)). `list_systematics_for_passage` ([253](docs/decisions/253-systematics-by-passage-s1-s5.md)). Reload the MCP client to pick that up. |

Operating guide: [AGENTS.md](AGENTS.md). Cursor rules: [.cursor/rules/](.cursor/rules/). Full decision archive: [docs/decisions/](docs/decisions/).

---

## Recent decisions (last 5 — full archive in `docs/decisions/`)

- [368 — Sports history cleanup](docs/decisions/368-sports-history-cleanup.md) (2026-12-11) — Owner-approved one-time delete of 75,563 no-op `sports_teams` audit rows + VACUUM FULL: audit_log 160 → 81 MB, database 206 → 127 MB. Other history untouched.
- [367 — RLS initplan speedup (applied)](docs/decisions/367-rls-initplan-wrap.md) (2026-12-11) — 145 `ALTER POLICY` statements wrapping RLS helpers in `(SELECT …)`; independent review PASS, equivalence + rolled-back prod dry run PASS (identical row counts; all tables as Parker 19.6 s → ~0.06–0.5 s). Applied as `20261211142221`; owned-books count 524 ms → 20 ms.
- [366 — Sports: skip no-op team writes](docs/decisions/366-sports-skip-noop-writes.md) (2026-12-11) — BEFORE UPDATE trigger on `sports_teams` skips rows that differ only by `updated_at`, so the daily sync stops adding ~860 identical audit_log rows/day (99.96% of the 75.6k team update rows were no-ops). History left untouched.
- [365 — Page-number gaps](docs/decisions/365-library-page-gaps.md) (2026-12-10) — Start/end pages on 51 ESV Expository Commentary book rows (8 vols) and 4 *Two Views on Women in Ministry* essays; ISBE *Stones, Precious* (the real gem/pearl article) added. Bavinck vol. 4, IVP dictionaries and 4 ESVEC vols. have no legitimate page source yet.
- [364 — DB health audit](docs/decisions/364-db-health-audit.md) (2026-12-10) — Security clean (RLS on all tables, fixed search_paths); 17 FK indexes added; proposed (not applied, needs review): wrap RLS helpers in `(SELECT …)` for ~200× faster list queries ([SQL](docs/proposals/364-rls-initplan-wrap.sql)), revoke stray function EXECUTE grants; audit_log is 158 MB, mostly daily sports sync.
- [363 — Papers: commentaries + Find sources](docs/decisions/363-paper-commentaries-and-find-sources.md) (2026-12-10) — Paper page gets a closed Commentaries row (every passage's Bible book) and a Find sources drawer that ranks exact-verse index hits, commentary tags, article titles, and outline labels, with one-tap add and attached ones hidden. No database change.
- [362 — Dionysius, Holmes, Calvin, NBD](docs/decisions/362-library-dionysius-holmes-calvin-nbd.md) (2026-12-10) — Pseudo-Dionysius fixed (Luibheid, Paulist 1987, CWS; 10 contents rows); Apostolic Fathers set to Holmes 3rd ed. 2007 (24 rows; edition to confirm); Calvin McNeill/Battles gets Battles chapter titles (57 + 26) and cites "LCC 20–21" via new `series.parent_series_*`; NBD 1st (Eerdmans 1962) and 2nd (Tyndale 1982, Douglas & Hillyer) fixed.
- [361 — ISBE + IVP lists](docs/decisions/361-library-isbe-and-ivp-lists.md) (2026-12-10) — International Standard Bible Encyclopedia (Eerdmans 1955, 5 vols, Orr) added with 6,836 articles with start/end pages and 2,430 signed contributors (148 new people); IVP DOTP (157) and DNTB (99, partial) article titles loaded.
- [359 — LCC series](docs/decisions/359-library-lcc-series.md) (2026-12-10) — New series *Library of Christian Classics* (`LCC`, citation on); LCC 3 and LCC 25 attached, notes read "LCC 3". Calvin McNeill/Battles left in its set-series (one series per book).

---

## Session handoff

**Projects (use weekly):**
- `/projects` — inline tree + weekly check-in (`depends('app:projects:tree')`), optional **progress tracking** per check-in (value / of / note — [048](docs/decisions/048-projects-checkin-progress.md)).
- `/dashboard` — desktop two-column home (status, Invoicing beside Library, sermons, sports; Due soon + Due to meet); **Now tasks** are the persistent **right** pane on `md+`, collapsible ([206](docs/decisions/206-outlook-right-now-pane.md)). Phone stack: Project status, Tasks, Library, Upcoming sermons, Contacts, Classwork, Sports, Invoicing ([298](docs/decisions/298-dashboard-phone-order.md)).
- `/tasks` — MYN zones (Critical / Opportunity / OTH), FRESH sort, defer/promote; `?project=` / `?view=` / `?all=1` ([128](docs/decisions/128-myn-fall-polish.md)). Legacy `/projects/tasks` 308-redirects here.
- `/settings/projects` — default New Task project + named saved views.
- Edit project Sheet — metadata + **links** (edit mode only).
- `/settings/audit-log?module=projects` — includes `project_tasks` soft-delete revert.

**Projects helpers:** `src/lib/projects/` — `week.ts`, `filter.ts` (`countMissingWeekCheckIns`), `progress.ts` ([048]), `carry-forward.ts` ([048]), `health-appearance.ts` ([047b](docs/decisions/047-projects-status-appearance.md)), `project-colors.ts` + `email-inbound.ts` ([077](docs/decisions/077-email-to-task-and-domain-colors.md)), `task-views.ts` ([128](docs/decisions/128-myn-fall-polish.md)), `deferred.ts` + `week-tasks.ts` ([184](docs/decisions/184-mcp-monday-protocol-finetune.md)), `now-task-rail.ts` ([205](docs/decisions/205-desktop-now-task-rail.md)/[206](docs/decisions/206-outlook-right-now-pane.md)), `server/loaders.ts`, `server/actions.ts`, `server/task-loaders.ts` (`loadDashboardNowTasks` — [132](docs/decisions/132-desktop-home-dashboard.md); `loadNowTaskRail` — [205](docs/decisions/205-desktop-now-task-rail.md); `loadWeekTasks` — [165](docs/decisions/165-mcp-list-week-tasks.md)/[184](docs/decisions/184-mcp-monday-protocol-finetune.md)), `server/task-actions.ts`, `server/task-prefs-actions.ts`. Design: [MYN_TASKS_DESIGN.md](docs/MYN_TASKS_DESIGN.md).

**Projects migrations (prod):** `20260603170000_ppp_projects_v1.sql`, `20260603200000_projects_add_not_started_lifecycle.sql`, `20260604030000_ppp_project_tasks_myn.sql`, `20260604100000_project_updates_progress.sql`, `20260709164016_projects_email_inbox_and_domain_colors.sql`, `20260723170000_profiles_task_prefs.sql`, `20260727155538_mcp_monday_protocol_finetune.sql` ([184](docs/decisions/184-mcp-monday-protocol-finetune.md)), `20260926111500_projects_grants_backfill_service_role_anon.sql` ([039](docs/decisions/039-supabase-postgrest-api-grants.md)).

**Sports:** `/sports` Scores | Standings | Teams ([300](docs/decisions/300-sports-navigation.md)); follow stars + owner Refresh; dashboard glance; GHA `.github/workflows/sports-sync.yml` every 10m (`npx tsx` — no `npm ci`, script must not import npm packages — [227](docs/decisions/227-sports-sync-gha-dotenv.md)); scoreboard `dates=` is one YYYYMMDD per request ([228](docs/decisions/228-sports-espn-scoreboard-date-range.md)); CFB catalog is FBS–NAIA ([221](docs/decisions/221-sports-cfb-beyond-fbs.md)); standings store subdivision + conference ([300](docs/decisions/300-sports-navigation.md)); Vercel daily cron is Hobby backup only. Helpers `src/lib/sports/`; migrations `20260902221000_ppp_sports_v1.sql`, `20261023220902_sports_standings_org.sql`.

**Sermons:** `/studies/sermons` list + Sheet (308 from `/sermons`; venue type — [217](docs/decisions/217-sermon-venues-context-type.md); venue logistics — [241](docs/decisions/241-sermon-venue-logistics.md)); `/studies/by-book`; `/settings/sermons/venues`. Helpers `src/lib/sermons/`.

**Classwork:** `/classwork` list + Sheets; dashboard Due soon under Now + mobile Classwork tile ([161](docs/decisions/161-classwork-session-2.md)); helpers `src/lib/classwork/` + MCP course resolve; Canvas CLI import `npm run classwork:canvas-import` ([216](docs/decisions/216-canvas-classwork-import.md)); migrations `20260724220000_ppp_classwork_v1.sql`, `20260801120600_ppp_classwork_papers_v1.sql`, `20260831220000_classwork_canvas_ids.sql`. **Papers:** `/studies/papers` (308 from `/classwork/papers`) research home (attach books/essays/stubs, per-row cite + page, per-source notes, merged compiled bib; P1 stamp+lock; **research groups** — CRUD + per-row select + Ungrouped-first buckets, G1 null-out) ([189](docs/decisions/189-classwork-papers-session-1.md), [190](docs/decisions/190-classwork-papers-session-2.md)).

**Contacts:** `/contacts` tabs Contacts \| Households \| Lists + **live search** / compact roster / group jump ([223](docs/decisions/223-contacts-roster-search-density.md)/[225](docs/decisions/225-contacts-az-jump-duplicate-keys.md)/[226](docs/decisions/226-contacts-couple-last-name-backfill.md)) + **green check when current this period** ([230](docs/decisions/230-contacts-roster-current-check.md)) + collapsed due strip **grouped Quarterly → Semester → Annual** with **up/down one frequency** left of Log ([289](docs/decisions/289-due-group-by-frequency.md)/[296](docs/decisions/296-due-frequency-nudge.md)) / Skip (household fan-out) / list filter + **Group / then** with a **saved default** ([214](docs/decisions/214-contacts-roster-sort.md)/[231](docs/decisions/231-contacts-default-grouping.md)); Sheets with frequency (**Quarterly / Semester / Annual**), grades, children; import CSV + vCard ([210](docs/decisions/210-contacts-semester-period-cadence.md)/[212](docs/decisions/212-contacts-due-integrity.md)/[213](docs/decisions/213-contacts-frequency-labels.md)); dashboard Due to meet; helpers `src/lib/contacts/`; migrations incl. `20260824190000_contacts_period_cadence_v1.sql`, `20260926203859_profiles_contacts_default_sort.sql`. Desktop sidebar only.

**Invoicing helpers:** `src/lib/invoicing/` — `chicago-date.ts` (incl. `firstOfYearThroughYmd`), `hours.ts`, `consultation-lines.ts` ([050](docs/decisions/050-invoicing-client-billing-preferences.md)), `analytics.ts` ([197](docs/decisions/197-invoicing-analytics.md)/[201](docs/decisions/201-invoicing-analytics-range-one-offs.md)), `one-off.ts` ([201](docs/decisions/201-invoicing-analytics-range-one-offs.md)), `mark-paid.ts` ([202](docs/decisions/202-invoicing-list-mark-paid.md)). Routes: `/invoicing`, `/invoicing/invoices`, `/invoicing/analytics` (Time \| Invoices \| Analytics toggle; analytics default range YTD). Loaders/actions live inline in route `+page.server.ts` files **by design** (see AGENTS.md › Module structure).

**Library (maintenance only):** [docs/library-trip-qa-runbook.md](docs/library-trip-qa-runbook.md) — complete; viewer §B still deferred without collaborator.

**Supabase workflow:** Hosted `db push` / `deploy-functions` only — [supabase/README.md](supabase/README.md). Library schema: **`npm run ship-library:apply`**. **API grants:** new tables need explicit `GRANT`s in the migration — Supabase auto-expose ends **2026-10-30** ([039](docs/decisions/039-supabase-postgrest-api-grants.md)). Verified clean 2026-09-26: 0 of 48 tables missing role SELECT, toggle still ON, Projects v1 backfilled.

**Repo gate:** Child last name default [335](docs/decisions/335-child-last-name-default.md) — `npm run check` clean (2026-11-24). Verified on the Cravens household: the child Last field opens as Cravens.

**Data safety (R2 export):** Project is on the Supabase **Free plan** ([066](docs/decisions/066-operational-resilience-review.md)), so the R2 dumps are the **only** backup. **Pipeline live + restore proven** ([079](docs/decisions/079-ops-hardening-backups-restore-revoke.md)). `pg_dump -F c` to **private Cloudflare R2** via [`.github/workflows/backup.yml`](.github/workflows/backup.yml) (`workflow_dispatch` + **weekly** cron `0 8 * * 1`):

- `ppp-invoicing-YYYY-MM.dump` — **profiles**, clients, client_rates, time_entries, invoices, invoice_line_items
- `ppp-library-YYYY-MM.dump` — books, people, series, publishers, bible_books, ancient_texts, book_authors, book_bible_coverage, book_ancient_coverage, book_topics, essays, essay_authors, scripture_references
- `ppp-projects-YYYY-MM.dump` — projects, project_updates, project_tasks, project_links
- `ppp-contacts-YYYY-MM.dump` — households, contacts, contact_touches, contact_lists, contact_list_members, contact_period_skips, household_children, household_grade_changes

**Restore smoke green** ([`restore-smoke.sh`](scripts/backup-restore-verify/restore-smoke.sh)): pre-data + data into scratch Postgres 17; invoicing 2 clients / 1 profile; library 1379 books / 1509 book_authors / 555 scripture_references. Owner runbook: [docs/reviews/2026-07-07-operational-resilience.md](docs/reviews/2026-07-07-operational-resilience.md). PITR add-on intentionally skipped. Retention: keep all for now.

---

## Session prompts (copy-paste) — LIVE only

*Completed prompts are deleted; their detail lives in the cited decision doc. Deferred items are pointers in "Next up," not full blocks. **Full fences** (avoid chat split): [docs/session-prompts/](docs/session-prompts/).*

### Library — ISBN prefill: Google Books cross-check — from [151](docs/decisions/151-book-metadata-source-strategy.md)

```
Session: library — ISBN prefill Google Books cross-check
Tracker: ad-hoc (docs/POS_Library_Build_Tracker.md maintenance)
Read: AGENTS.md, docs/decisions/151-book-metadata-source-strategy.md,
  docs/decisions/084-isbn-lookup-csp-openlibrary.md, docs/decisions/143-ol-edition-prefill-person-edit.md,
  src/lib/library/open-library-prefill.ts, src/lib/library/book-form-ol.ts, src/hooks.server.ts (CSP)
Supabase: no schema change expected
Goal: Add Google Books (volumes?q=isbn:) as a parallel prefill source with per-field merge +
  disagreement flags so plausible-junk stops sailing through confirmation.
Acceptance:
 - [ ] CSP connect-src allows https://www.googleapis.com (same one-origin pattern as 084)
 - [ ] fetchGoogleBooksPrefill (client fetch, AbortSignal.timeout, no key; note quota fallback = API key)
 - [ ] Parallel OL + GB fetch; pure merge helper with policy: GB preferred for
       title/subtitle/authors/year/pages/language; OL kept for publisher_location/series;
       publisher via registry match (matchPublisher) before either raw string
 - [ ] Provenance in <BookForm>: sources agree = silent autofill; disagree or single-source =
       visible flag with both values pickable
 - [ ] OL 404 → GB-only prefill still works (niche seminary ISBN gap from 084)
 - [ ] Decide in-session: does <BookOlRefreshDialog> get the same cross-check (optional scope)
 - [ ] Unit tests for the merge helper (no fetch); npm run check + npm run test pass
 - [ ] Owner phone smoke: one scan on /library/add end-to-end
End-of-session: docs/decisions/<next-free>-*.md; PLAN.md refreshed; AGENTS.md inventory + components.mdc
  updated for the new helper
```

### Library Wave 2 — August shelf QA Track B (owner + agent; Madison)

Track A (Covenant expected strings) ✅ [102](docs/decisions/102-august-qa-covenant-fixtures.md). **Track B = physical books only.**

```
Session: library — Wave 2 August shelf QA Track B
Tracker: docs/POS_Library_Build_Tracker.md, Wave 2 "August" row
Read: AGENTS.md, docs/library-turabian-fixtures.md, docs/decisions/102-august-qa-covenant-fixtures.md,
  docs/decisions/063-library-wave2-session4-docx-export.md, docs/decisions/065-writing-workflow-review.md,
  .claude/skills/turabian-qa/
Goal: For each of the 20 fixture shelf examples, confirm live DB metadata + in-app citations match the physical book.
Per row (use the Shelf example column in docs/library-turabian-fixtures.md):
 - [ ] Find the volume on the shelf; open title page (and essay/lemma locus for rows 16–19)
 - [ ] Open matching book (or essay) in ppp; fix any wrong author/title/edition/publisher/year/series/volume/work_type
 - [ ] Copy Footnote + Bibliography (+ Short form / page where applicable); confirm vs fixture expected string
       and vs title page (do not invent ISBNs)
 - [ ] Article rows: ABD (17) abbreviated `in ABD, …`; TDNT (18) `in TDNT, …`; BDAG (16) unsigned s.v.;
       chapter-in-edited-volume (19) title-then-ed. form — series_abbreviation must be on parent book
 - [ ] Spot-check work_type on reference works (handbooks/concordances left monograph is OK per 094)
Fix formatter bugs only when real shelf metadata exposes a gap; otherwise correct the book record.
End-of-session: fixture doc statuses re-confirmed, docs/decisions/<next-free>-*.md, tracker August row ticked, PLAN.md refreshed
```

### Library — Madison Needs the shelf (50 books, [087](docs/decisions/087-library-review-queue-research-cleanup.md))

```
Session: library — Needs the shelf deck (Madison)
Read: AGENTS.md, docs/decisions/087-library-review-queue-research-cleanup.md, PLAN.md
Goal: Clear the 50 shelf-bound needs_review books (ISBN / year / publisher / edition).
Workflow: /library/review?deck=shelf (or Needs the shelf); confirm title pages; clear needs_review when verified.
Do not invent ISBNs — leave null when pre-ISBN or binding-ambiguous.
End-of-session: decision log + PLAN.md; note remaining count.
```

### Security hardening — review 051, Session R2 (open items remain)

```
Session: cross-module — security hardening (review 051, Session R2)
Read: AGENTS.md, docs/decisions/051-product-review.md, .cursor/rules/edge-functions.mdc,
  src/hooks.server.ts, src/lib/server/auth-session.ts,
  supabase/functions/send-invoice/index.ts, supabase/functions/generate-invoice-pdf/index.ts,
  supabase/functions/ocr_scripture_refs/index.ts (CORS pattern lines ~10-24),
  supabase/migrations/20260428200000_library_scripture_images_bucket.sql,
  supabase/migrations/20260521120000_publishers.sql
Goal: Close the five medium security findings from 051.
Acceptance:
 - [ ] Security headers (X-Frame-Options DENY, Referrer-Policy, baseline CSP) in hooks.server.ts handle
 - [ ] Invoicing Edge Functions use the OCR origin-allowlist CORS pattern (SITE_URL)
 - [ ] OCR rate limit fails closed on library_ocr_usage read error
 - [ ] Storage SELECT policy migration: app_has_module_read('library'); publishers_select regated same
 - [x] resolveSessionUser moved to getClaims()
 - [x] ECC JWT rotated to Current + re-login smoke (2026-07-06)
 - [ ] npm run check + npm run test pass; npm run test:rls on staging after policy migrations
 - [ ] npm run supabase:deploy-functions after Edge changes
```

---

## Next up

### Do now (fall — [138](docs/decisions/138-fall-semester-priorities.md) / [139](docs/decisions/139-lightweight-crm-fall-priority.md))
1. **Calvin review list** — 103 flagged index rows (Prefatory Address, plus Acts 14:16–17) in [docs/calvin-index-needs-review.md](docs/calvin-index-needs-review.md). van Mastricht is still not chosen ([267](docs/decisions/267-systematics-index-sources.md)).

### Next / parallel
5. **Systematics capture** — Calvin ([297](docs/decisions/297-calvin-index-import.md)) and Bavinck ([361](docs/decisions/361-bavinck-index-import.md)) indexes imported. Next is van Mastricht; sources in [267](docs/decisions/267-systematics-index-sources.md) and [docs/systematics-capture-checklist.md](docs/systematics-capture-checklist.md).
6. **Library — ISBN prefill Google Books cross-check** ([151](docs/decisions/151-book-metadata-source-strategy.md)) — prompt above.
7. **Security hardening (051 R2)** — open medium findings; prompt above.
8. **Optional** — OCR matrix when next touching a scripture batch ([030](docs/decisions/030-ocr-pdf-input.md)).
9. **Classwork backlog** — bulk/quick-add if syllabus entry still hurts after Canvas import ([216](docs/decisions/216-canvas-classwork-import.md)).
10. **Invoicing — key rotation** (tracker #4, Sep 2026) — JWT + Resend when convenient; runbook in [Supabase_deployment_and_go_live.md](docs/Supabase_deployment_and_go_live.md#key-rotation-runbook).

### Wait for Madison / August
11. **August shelf QA Track B** — 20 fixture rows ([docs/library-turabian-fixtures.md](docs/library-turabian-fixtures.md)); Track A done ([102](docs/decisions/102-august-qa-covenant-fixtures.md)). Prompt above.
12. **Needs the shelf** — 50 shelf-bound needs_review ([087](docs/decisions/087-library-review-queue-research-cleanup.md)) + Goodreads leftovers ([096](docs/decisions/096-goodreads-owned-adds-enrichment.md)); plus Research-deck phone smoke at ~673 proposals + the 45 no-AI-signal books ([068](docs/decisions/068-library-review-ai-research-pass.md)). Prompt above.
13. **Shared ISBN shelf barcodes** ([194](docs/decisions/194-library-isbn-integrity-collins-dups.md)) — Lost Tales 1 vs 2 (`9780780715462`); Foundation vs Second Foundation (`9789993068808`). Data audit [365](docs/decisions/365-library-data-audit.md) left both alone; also open there: foreign-language ISBN rows, *Execution*, *Ecclesiastical History*, *Work* pair.
14. **Harvard Classics full essay breakout** ([093](docs/decisions/093-goodreads-triage-execution.md)) — with other Madison library cleanup.
15. **Writing smoke** — one paper/sermon path: footnote → short form → page → `.docx` into Word.
16. **Classwork — Canvas re-pull** ([216](docs/decisions/216-canvas-classwork-import.md)) — weeks 1–3 as drops/adds and professor due dates settle: `npm run classwork:canvas-import` then `--apply`. Mint a new token if the ~1 mo life lapses.

### Deferred / someday (pointer only — detail in the cited decision doc)
- **Studies tables in the weekly R2 dump** — papers, sources, and notes are not in `backup.yml` ([311](docs/decisions/311-studies-notes-capture.md)).
- **Journal article form** — the add-source sheet creates one from a DOI ([312](docs/decisions/312-studies-add-source.md)). Copy and import already worked ([310](docs/decisions/310-journal-articles.md)).
- **Hit-rate epoch** — next time Used-in is touched, catalog-default books start 2027-01-01. A hand backfill of an earlier year extends that one book ([288](docs/decisions/288-hit-rate-epoch-2027.md)).
- **Study attachments** — handwritten sermon/paper scans, audio (links first), `.docx` on `/studies` detail; `study_attachments` + `studies-attachments` bucket, two sessions ([258](docs/decisions/258-study-attachments-parked.md)).
- **PWA branded icons** ([057](docs/decisions/057-pwa-consistency.md)) — replace placeholder squares with a monogram set.
- **Contacts Christmas Has-address seed** ([211](docs/decisions/211-contacts-module-review.md)) — November; list exists, import did not fill it.
- **CRM mailing-list send pipeline** (Resend campaigns + unsubscribe) — designed-for in Contacts v1, not built.
- **MARC-source prefill proxy** (LoC SRU / Harvard LibraryCloud) — only if GB cross-check + registries leave gaps ([151](docs/decisions/151-book-metadata-source-strategy.md)).
- **Ops phone smoke** — cold-start / nav watchdog / chunk recovery ([072](docs/decisions/072-pwa-cold-start-resilience.md)); glance backup Actions after a Monday 08:00 UTC run.
- **Classwork Canvas OAuth / continuous sync** — rejected; semester-start token + occasional `classwork:canvas-import` re-pull ([216](docs/decisions/216-canvas-classwork-import.md)).
