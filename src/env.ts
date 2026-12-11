import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Kit 3 explicit environment variables (replaces the deprecated `$env/*` modules).
 * Public Supabase values are required and inlined at build time (same as `$env/static/public`).
 * Server secrets are read at runtime and may be missing; callers already handle `undefined`
 * (same as `$env/dynamic/private`).
 */
const optional = (value: string | undefined) => value;

export const variables = defineEnvVars({
	PUBLIC_SUPABASE_URL: { public: true, static: true },
	PUBLIC_SUPABASE_ANON_KEY: { public: true, static: true },
	SUPABASE_SERVICE_ROLE_KEY: { schema: optional },
	CRON_SECRET: { schema: optional },
	LOB_TEST_API_KEY: { schema: optional },
	LOB_LIVE_API_KEY: { schema: optional }
});
