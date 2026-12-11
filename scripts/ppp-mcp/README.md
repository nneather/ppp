# ppp MCP server (read-only v1)

Local **stdio** MCP so Cursor and Claude Code can query hosted ppp without opening the PWA.

Decision: [docs/decisions/144-ppp-mcp-readonly-v1.md](../../docs/decisions/144-ppp-mcp-readonly-v1.md)

## Requirements

In `.env.local` (gitignored):

| Var                         | Purpose                                           |
| --------------------------- | ------------------------------------------------- |
| `PUBLIC_SUPABASE_URL`       | Hosted project URL                                |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role (bypasses RLS; **never** to browser) |
| `POS_OWNER_ID`              | Owner `profiles.id` — asserted at startup         |

The server loads `.env` then `.env.local` from the repo root. Prefer **not** putting secrets in MCP client config JSON.

## Tools (read-only)

| Tool                               | Notes                                                                                                                                                                |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `list_now_tasks`                   | Critical + Opportunity Now; includes `assignment_id` when linked                                                                                                     |
| `list_week_tasks`                  | Split: `starting_this_week` (`start_date` in `[today .. today+days]`, all zones) + `carried_over` (`start_date < today`, Critical/Opportunity only)                  |
| `list_due_soon`                    | Open classwork due within `horizon_days` (default 14; overdue included); `linked_task_ids` for MYN links                                                             |
| `get_assignments_for_course`       | All assignments for a course (fuzzy name/code resolve)                                                                                                               |
| `list_contacts_due`                | Period due list (`limit` default 25); household-collapsed; `frequency` + `frequency_label` (Quarterly / Semester / Annual); `contacts_with_cadence` = scheduled pool |
| `search_contacts`                  | Fuzzy name / household / email / phone; includes `frequency_label` (no rolling cadence_days)                                                                         |
| `search_library`                   | Keyword search (book titles/authors only — not articles inside books)                                                                                                |
| `search_articles`                  | Dictionary/encyclopedia articles + essays inside books (`search_essays` RPC); `terms[]` OR-merged, `kind` defaults to `reference`; volume + pages                    |
| `get_book_citation`                | Turabian footnote + bibliography                                                                                                                                     |
| `list_upcoming_sermons`            | `preached_on >= today`                                                                                                                                               |
| `list_project_health`              | Non-done/archived + latest health; `deferred_until` / `is_deferred`; optional `root` + `changed_only`                                                                |
| `list_commentaries_for_bible_book` | `/sermons/by-book` commentaries                                                                                                                                      |
| `list_systematics_for_passage`     | Systematic theology index hits + TOC labels for a passage                                                                                                            |
| `list_sermons_for_bible_book`      | Sermons touching a Bible book                                                                                                                                        |
| `list_studies`                     | Papers in progress + upcoming sermons. Each row includes `last_note_at` and `days_since_note`. `include_published` / `include_archived` widen papers.                |
| `search_study_notes`               | Reading notes whose body matches a query. Study label, page, verse, and body.                                                                                        |
| `get_study_sources`                | Sources on a paper or sermon (id, title, or passage), with flat and sectioned bibliography text                                                                      |
| `suggest_sources`                  | Resource-set suggestions plus overlapping passage-section books (`passage_sections`; read-only; does not attach)                                                     |

No write/mutate tools in v1.

## Smoke (without MCP client)

```bash
npm run mcp:smoke
# or specific tools:
npx tsx scripts/ppp-mcp/smoke.ts list_now_tasks search_library list_commentaries_for_bible_book
```

## Cursor wiring

Add to `~/.cursor/mcp.json` — **use npm `--prefix` so cwd is always the repo** (required for `$lib` path aliases):

```json
{
	"mcpServers": {
		"ppp": {
			"command": "npm",
			"args": ["run", "mcp:serve", "--prefix", "/Users/Neal/ppp"]
		}
	}
}
```

Restart Cursor (or reload MCP servers). Confirm tools appear under the `ppp` server.

## Claude Code wiring

```bash
claude mcp add --scope user ppp -- npm run mcp:serve --prefix /Users/Neal/ppp
```

(If the CLI already has a `ppp` entry, remove it first: `claude mcp remove ppp -s user`.)

Verify: `claude mcp list` shows `ppp`, then ask a chat to call `list_now_tasks`.

## Auth model

Service role + `POS_OWNER_ID` assert (`profiles.role = owner`, live). Solo local use only. User-JWT auth deferred.
