import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import {
	countBooksNeedingReview,
	countLiveBooks
} from '#lib/library/server/loaders.ts';
import {
	ymdInChicago,
	mondaySundayWeekContainingYmd,
	previousMondaySundayWeekChicago
} from '#lib/invoicing/chicago-date.ts';
import { currentSundayChicago } from '#lib/projects/week.ts';
import { countMissingWeekCheckIns } from '#lib/projects/filter.ts';
import { loadProjectTree, loadLatestHealth } from '#lib/projects/server/loaders.ts';
import { loadDashboardNowTasks } from '#lib/projects/server/task-loaders.ts';
import { reconcileWeeklyCheckinRitual } from '#lib/projects/server/ritual-checkin-reconcile.ts';
import { loadDueSoonAssignments } from '#lib/classwork/server/loaders.ts';
import { loadContactsDue } from '#lib/contacts/server/loaders.ts';
import { loadUpcomingSermons } from '#lib/sermons/server/loaders.ts';
import { loadFollowedSportsGlance } from '#lib/sports/server/loaders.ts';
import type { LatestHealth } from '#lib/types/projects.ts';
import type { LastWeekInvoiceCandidate } from '#lib/types/invoicing.ts';

type LastWeekClientRel = { name: string; billing_cadence: string; deleted_at: string | null };

function parseLastWeekClientRel(raw: unknown): LastWeekClientRel | null {
	const rel = raw as LastWeekClientRel | LastWeekClientRel[] | null;
	const row = Array.isArray(rel) ? rel[0] : rel;
	if (!row || typeof row.name !== 'string') return null;
	return row;
}

function aggregateLastWeekInvoiceCandidates(
	rows: Array<{ client_id: string; hours: number | string; clients: unknown }>,
	periodStart: string,
	periodEnd: string
): LastWeekInvoiceCandidate[] {
	const byClient = new Map<string, { clientName: string; entryCount: number; hours: number }>();

	for (const row of rows) {
		const client = parseLastWeekClientRel(row.clients);
		if (!client) continue;
		if (client.deleted_at != null) continue;
		if (client.billing_cadence !== 'weekly') continue;
		const hours = Number(row.hours);
		const existing = byClient.get(row.client_id);
		if (existing) {
			existing.entryCount += 1;
			existing.hours += hours;
		} else {
			byClient.set(row.client_id, {
				clientName: client.name,
				entryCount: 1,
				hours
			});
		}
	}

	return [...byClient.entries()]
		.map(([clientId, value]) => ({
			clientId,
			clientName: value.clientName,
			entryCount: value.entryCount,
			hours: Math.round(value.hours * 100) / 100,
			periodStart,
			periodEnd
		}))
		.sort((a, b) => a.clientName.localeCompare(b.clientName));
}

export const load: PageServerLoad = async ({ locals, depends }) => {
	const { user } = await locals.safeGetSession();
	if (!user) redirect(303, '/login');

	depends('app:classwork:list');
	depends('app:contacts:list');

	const supabase = locals.supabase;
	const today = ymdInChicago();
	const thisMonday = mondaySundayWeekContainingYmd(today).start;
	const lastWeek = previousMondaySundayWeekChicago();
	const weekOf = currentSundayChicago();

	const [
		unbilledRes,
		lastWeekEntriesRes,
		libraryNeedsReview,
		libraryBookCount,
		projectTree,
		latestHealthMap,
		nowTasks,
		upcomingSermonsRes,
		sportsGlanceRes,
		dueSoonRes,
		profileRes
	] = await Promise.all([
		supabase
			.from('time_entries')
			.select('id', { count: 'exact', head: true })
			.is('invoice_id', null)
			.is('deleted_at', null)
			.lt('date', thisMonday),
		supabase
			.from('time_entries')
			.select('client_id, hours, clients!inner ( name, billing_cadence, deleted_at )')
			.is('invoice_id', null)
			.is('deleted_at', null)
			.gte('date', lastWeek.start)
			.lte('date', lastWeek.end),
		countBooksNeedingReview(supabase),
		countLiveBooks(supabase),
		locals.perf.measure('db', () => loadProjectTree(supabase)),
		locals.perf.measure('db', () => loadLatestHealth(supabase)),
		locals.perf.measure('db', () => loadDashboardNowTasks(supabase, { todayYmd: today })),
		locals.perf.measure('db', () => loadUpcomingSermons(supabase, { todayYmd: today, limit: 3 })),
		locals.perf.measure('db', () => loadFollowedSportsGlance(supabase)),
		locals.perf.measure('db', () =>
			loadDueSoonAssignments(supabase, { todayYmd: today, horizonDays: 14 })
		),
		supabase
			.from('profiles')
			.select('role, contact_cadence_days_default')
			.eq('id', user.id)
			.maybeSingle()
	]);

	if (profileRes.error) console.error(profileRes.error);
	if (upcomingSermonsRes.error) console.error(upcomingSermonsRes.error);
	if (sportsGlanceRes.error) console.error(sportsGlanceRes.error);
	if (dueSoonRes.error) console.error(dueSoonRes.error);

	let criticalNowTaskCount = nowTasks.criticalNowCount;
	let opportunityNowTaskCount = nowTasks.opportunityNowCount;

	if (profileRes.data?.role === 'owner') {
		const ritual = await reconcileWeeklyCheckinRitual(supabase, { weekOf, todayYmd: today });
		if (ritual.kind === 'error') console.error('[dashboard] ritual reconcile', ritual.message);
		// Recompute Now counts after a possible ritual complete.
		if (ritual.kind === 'completed') {
			const refreshed = await locals.perf.measure('db', () =>
				loadDashboardNowTasks(supabase, { todayYmd: today })
			);
			criticalNowTaskCount = refreshed.criticalNowCount;
			opportunityNowTaskCount = refreshed.opportunityNowCount;
		}
	}

	const contactsDueRes = await locals.perf.measure('db', () =>
		loadContactsDue(supabase, {
			todayYmd: today,
			profileCadenceDefault: profileRes.data?.contact_cadence_days_default ?? null,
			limit: 25
		})
	);
	if (contactsDueRes.error) console.error(contactsDueRes.error);

	const latestHealth = Object.fromEntries(latestHealthMap) as Record<string, LatestHealth>;
	const missingCheckInCount = countMissingWeekCheckIns(
		projectTree,
		latestHealth,
		weekOf,
		today
	);

	let lastWeekInvoiceCandidates: LastWeekInvoiceCandidate[] = [];
	if (lastWeekEntriesRes.error) {
		console.error(lastWeekEntriesRes.error);
	} else {
		lastWeekInvoiceCandidates = aggregateLastWeekInvoiceCandidates(
			lastWeekEntriesRes.data ?? [],
			lastWeek.start,
			lastWeek.end
		);
	}

	const dueSoonAssignments = dueSoonRes.assignments;
	const dueSoonOverdueCount = dueSoonAssignments.filter((a) => a.days_until < 0).length;
	const contactsDue = contactsDueRes.contacts;
	const contactsDueNeverCount = contactsDue.filter((c) => c.last_touched_on == null).length;
	const isOwner = profileRes.data?.role === 'owner';

	if (unbilledRes.error) {
		console.error(unbilledRes.error);
		return {
			unbilledPriorCount: null as number | null,
			lastWeekInvoiceCandidates,
			libraryNeedsReviewCount: libraryNeedsReview,
			libraryBookCount,
			projectTree,
			latestHealth,
			criticalNowTaskCount,
			opportunityNowTaskCount,
			upcomingSermons: upcomingSermonsRes.sermons,
			sportsGlanceGames: sportsGlanceRes.games,
			dueSoonAssignments,
			dueSoonOverdueCount,
			contactsDue,
			contactsDueNeverCount,
			missingCheckInCount,
			weekOf,
			isOwner,
			dashboardError: 'Could not load unbilled count.' as string | null
		};
	}

	return {
		unbilledPriorCount: unbilledRes.count ?? 0,
		lastWeekInvoiceCandidates,
		libraryNeedsReviewCount: libraryNeedsReview,
		libraryBookCount,
		projectTree,
		latestHealth,
		criticalNowTaskCount,
		opportunityNowTaskCount,
		upcomingSermons: upcomingSermonsRes.sermons,
		sportsGlanceGames: sportsGlanceRes.games,
		dueSoonAssignments,
		dueSoonOverdueCount,
		contactsDue,
		contactsDueNeverCount,
		missingCheckInCount,
		weekOf,
		isOwner,
		dashboardError: null as string | null
	};
};
