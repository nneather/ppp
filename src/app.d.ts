import '@unplugin-pwa/core/svelte';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { SessionUser } from '#lib/server/auth-session.ts';

declare global {
	const __APP_BUILD__: string;

	namespace App {
		interface Locals {
			supabase: SupabaseClient;
			safeGetSession: () => Promise<{ user: SessionUser | null }>;
			perf: import('#lib/server/perf.ts').PerfCollector;
		}
	}
}

export {};
