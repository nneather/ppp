/**
 * ppp MCP server — local stdio, read-only tools against hosted prod.
 *
 * Run (Cursor / Claude Code spawn this):
 *   npx tsx scripts/ppp-mcp/index.ts
 *
 * Secrets: PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, POS_OWNER_ID
 * from repo .env / .env.local (loaded in client.ts). Do not put service role in mcp.json.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { getPppMcpClient } from './client.ts';
import {
	getBookCitation,
	getAssignmentsForCourse,
	getStudySources,
	listCommentariesForBibleBook,
	listContactsDue,
	listDueSoon,
	listNowTasks,
	listProjectHealth,
	listSermonsForBibleBook,
	listSystematicsForPassage,
	listStudies,
	listUpcomingSermonsTool,
	listWeekTasks,
	searchArticles,
	searchContactsTool,
	searchLibrary,
	searchStudyNotes,
	suggestSources
} from './tools.ts';

const server = new McpServer({
	name: 'ppp',
	version: '1.0.0'
});

server.registerTool(
	'list_now_tasks',
	{
		description: 'List Critical Now + Opportunity Now MYN tasks (same as desktop /dashboard pane).'
	},
	async () => {
		const { supabase } = await getPppMcpClient();
		return listNowTasks(supabase);
	}
);

server.registerTool(
	'list_week_tasks',
	{
		description:
			'Week task picture: starting_this_week (start_date in [today..today+days], all zones) + carried_over (start_date < today, Critical/Opportunity only — OTH excluded). Excludes done/archived parents. Prefer this over unioning with list_now_tasks.',
		inputSchema: {
			days: z
				.number()
				.int()
				.min(1)
				.max(31)
				.optional()
				.describe('Inclusive days ahead from Chicago today (default 7, max 31).')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return listWeekTasks(supabase, args);
	}
);

server.registerTool(
	'list_due_soon',
	{
		description:
			'Open classwork assignments due within horizon_days (default 14). Overdue included first. Includes linked_task_ids when a MYN task points at the assignment (dedupe with list_now_tasks / list_week_tasks).',
		inputSchema: {
			horizon_days: z
				.number()
				.int()
				.min(0)
				.max(365)
				.optional()
				.describe('Days ahead from Chicago today (default 14). Overdue always included.')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return listDueSoon(supabase, args);
	}
);

server.registerTool(
	'get_assignments_for_course',
	{
		description:
			'All assignments for a course (resolve by name or code; fuzzy prefix/substring). Includes parent grouping fields and courses.project_id for health joins.',
		inputSchema: {
			course: z.string().describe('Course name or code (e.g. "Psalms", "OT512")')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return getAssignmentsForCourse(supabase, args);
	}
);

server.registerTool(
	'list_contacts_due',
	{
		description:
			'Contacts due for a meet this calendar period (Quarterly / Semester / Annual). Households collapse to one row; Log/Skip in the app fans out to all active scheduled spouses. Includes contacts_with_cadence (scheduled pool, household-collapsed) so count=0 is unambiguous. Sorted never-touched first, then oldest last meet. Period fields: frequency, frequency_label, period_key, period_end, days_left. days_overdue is set only after period_end (usually null while the window is open). No rolling cadence_days.',
		inputSchema: {
			limit: z.number().int().min(1).max(100).optional().describe('Max rows (default 25).')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return listContactsDue(supabase, args);
	}
);

server.registerTool(
	'search_contacts',
	{
		description:
			'Search contacts by name, household name, email, or phone. Returns card fields including frequency (Quarterly / Semester / Annual), address summary, and last touch. No rolling cadence_days.',
		inputSchema: {
			q: z.string().describe('Search query (partial names OK)'),
			limit: z.number().int().min(1).max(50).optional().describe('Max rows (default 20).')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return searchContactsTool(supabase, args);
	}
);

server.registerTool(
	'search_library',
	{
		description:
			'Search owned library books by keyword (prefix FTS on title/authors/etc.). Returns compact list rows.',
		inputSchema: {
			q: z.string().describe('Search query (partial last names / titles OK)'),
			limit: z.number().int().min(1).max(50).optional().describe('Max rows (default 20)'),
			include_unowned: z
				.boolean()
				.optional()
				.describe('Include research stubs (owned=false). Default false.')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return searchLibrary(supabase, args);
	}
);

server.registerTool(
	'search_articles',
	{
		description:
			'Search dictionary / encyclopedia ARTICLES and essays inside books (ABD, ISBE, IVP dictionaries, multi-author volumes) by title words or contributor. search_library only sees book titles — use this for topical research (e.g. terms ["gold","pearl","adorn","dress","Babylon"]). Each term is matched separately and results merged (any term); words within one term must all match. Returns volume + page range. Not yet itemized: TDNT, NIDNTTE, Dictionary of the Later NT.',
		inputSchema: {
			terms: z
				.array(z.string())
				.min(1)
				.max(12)
				.describe('Search terms; each is its own search, results merged (OR). Partial words OK.'),
			kind: z
				.enum(['reference', 'essay', 'harvard', 'all'])
				.optional()
				.describe(
					'reference = dictionaries/encyclopedias (default); essay = multi-author volumes; all = everything.'
				),
			limit_per_term: z
				.number()
				.int()
				.min(1)
				.max(100)
				.optional()
				.describe('Max rows per term (default 40). `truncated` lists terms that hit the cap.'),
			include_unowned: z
				.boolean()
				.optional()
				.describe('Include research stubs (owned=false). Default false.')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return searchArticles(supabase, args);
	}
);

server.registerTool(
	'get_book_citation',
	{
		description:
			'Turabian 9th-ed footnote + bibliography for a book id (plain text). Optional page for the footnote.',
		inputSchema: {
			book_id: z.string().uuid().describe('books.id UUID'),
			page: z.string().optional().describe('Page or page range for the footnote')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return getBookCitation(supabase, args);
	}
);

server.registerTool(
	'list_upcoming_sermons',
	{
		description: 'Upcoming sermons with preached_on >= today (Chicago), soonest first.',
		inputSchema: {
			limit: z.number().int().min(1).max(20).optional().describe('Max rows (default 5)')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return listUpcomingSermonsTool(supabase, args);
	}
);

server.registerTool(
	'list_project_health',
	{
		description:
			'Non-done/archived projects with latest weekly check-in health (and previous when present). Includes deferred_until + is_deferred (parked when deferred_until > today — suppress from degraded reads; health_status unchanged). Optional root (id or name) limits to that subtree; changed_only keeps week-over-week health changes only.',
		inputSchema: {
			root: z
				.string()
				.optional()
				.describe(
					'Project id or name — return that project and all descendants (e.g. "Education").'
				),
			changed_only: z
				.boolean()
				.optional()
				.describe('When true, only projects where health_status differs from previous_health.')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return listProjectHealth(supabase, args);
	}
);

server.registerTool(
	'list_commentaries_for_bible_book',
	{
		description:
			'Commentaries (and also-on-shelf hits) for a Protestant Bible book — same data as /sermons/by-book.',
		inputSchema: {
			bible_book: z
				.string()
				.describe('Bible book name, e.g. Matthew, Romans, 1 Corinthians (aliases OK)')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return listCommentariesForBibleBook(supabase, args);
	}
);

server.registerTool(
	'list_systematics_for_passage',
	{
		description:
			'Systematic theology scripture-index hits for a passage, grouped by set with TOC labels (e.g. Turretin 2:620 Full Assurance). Same data as the Systematic theologies band on /library/search-passage. Accepts the Protestant canon and the NRSV Apocrypha (Sirach, Tobit, Wisdom of Solomon, 2 Esdras; aliases ecclesiasticus, sir, wis, tob, jdt, bar, 1 macc, 2 macc, 4 ezra).',
		inputSchema: {
			bible_book: z.string().describe('Bible book name, e.g. 1 Thessalonians, Romans'),
			chapter: z.number().int().min(1).max(199).optional(),
			verse: z.number().int().min(1).max(999).optional(),
			chapter_end: z.number().int().min(1).max(199).optional(),
			verse_end: z.number().int().min(1).max(999).optional()
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return listSystematicsForPassage(supabase, args);
	}
);

server.registerTool(
	'list_studies',
	{
		description:
			'Studies overview: papers in progress (researching, drafting, submitted) and upcoming sermons (preached_on >= today, Chicago). include_published adds published papers. include_archived adds completed papers. kind limits to paper or sermon.',
		inputSchema: {
			limit: z
				.number()
				.int()
				.min(1)
				.max(50)
				.optional()
				.describe('Max papers and max sermons (default 20).'),
			include_published: z
				.boolean()
				.optional()
				.describe('Include published papers. Default false.'),
			include_archived: z
				.boolean()
				.optional()
				.describe('Include completed (archived) papers. Default false.'),
			kind: z.enum(['paper', 'sermon']).optional().describe('Limit to papers or sermons.')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return listStudies(supabase, args);
	}
);

server.registerTool(
	'get_study_sources',
	{
		description:
			'Sources on a paper or sermon (resolve by id, title, or passage). Includes usage, triage_rating (key/maybe/skip gut feel, null = unrated), research group, and Turabian bibliography lines. bibliography is flat consulted+cited; bibliography_by_group adds research-group headings. include_candidates widens both.',
		inputSchema: {
			study: z.string().describe('Paper or sermon id, title, or passage (e.g. "Romans 8")'),
			include_candidates: z
				.boolean()
				.optional()
				.describe('Include candidate rows in the compiled bibliography. Default false.')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return getStudySources(supabase, args);
	}
);

server.registerTool(
	'suggest_sources',
	{
		description:
			'Suggest resource sets for a paper or sermon (commentary set for the passage, NT/OT language tools, Systematic Theology when expository; topic matches when topical). Also lists books whose curated passage sections overlap the study (commentary coverage omitted; already-attached books are flagged). Read-only; does not attach sources.',
		inputSchema: {
			study: z.string().describe('Paper or sermon id, title, or passage')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return suggestSources(supabase, args);
	}
);

server.registerTool(
	'search_study_notes',
	{
		description:
			'Search reading notes on papers and sermons by the note text or quoted passage. Returns the study, page, verse, body, and quote (quote entries may have an empty body). Read-only. Does not include a notes search page in the app.',
		inputSchema: {
			query: z.string().describe('Words from the note, at least two characters.'),
			limit: z.number().int().min(1).max(40).optional().describe('Max notes. Default 20.')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return searchStudyNotes(supabase, args);
	}
);

server.registerTool(
	'list_sermons_for_bible_book',
	{
		description: 'Sermons preached that include a passage in the given Bible book.',
		inputSchema: {
			bible_book: z.string().describe('Bible book name, e.g. Mark, Isaiah (aliases OK)')
		}
	},
	async (args) => {
		const { supabase } = await getPppMcpClient();
		return listSermonsForBibleBook(supabase, args);
	}
);

async function main() {
	const transport = new StdioServerTransport();
	await server.connect(transport);
}

main().catch((err) => {
	console.error('[ppp-mcp]', err);
	process.exit(1);
});
