import adapter from '@sveltejs/adapter-auto';
import tailwindcss from '@tailwindcss/vite';
import { withPwa } from '@vite-pwa/sveltekit';
import { execSync } from 'node:child_process';
import { defineConfig } from 'vite';
import { visualizer } from 'rollup-plugin-visualizer';

const VIZ = process.env.PPP_BUNDLE_VIZ === '1';

function resolveAppBuild(): string {
	try {
		return execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
	} catch {
		return new Date().toISOString().slice(0, 10);
	}
}

const APP_BUILD = resolveAppBuild();

export default defineConfig(() => ({
	define: {
		'process.env.NODE_ENV':
			process.env.NODE_ENV === 'production' ? '"production"' : '"development"',
		__APP_BUILD__: JSON.stringify(APP_BUILD)
	},
	plugins: [
		tailwindcss(),
		// Kit 3: SvelteKit options live here (svelte.config.js is gone). withPwa wraps sveltekit()
		// and builds the Workbox service worker (src/sw.ts -> /service-worker.js) before the adapter runs.
		withPwa(
			{
				compilerOptions: {
					// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
					runes: ({ filename }) =>
						filename.split(/[/\\]/).includes('node_modules') ? undefined : true
				},
				// adapter-auto picks adapter-vercel on Vercel.
				adapter: adapter()
			},
			{
				strategies: 'buildSW',
				filename: 'service-worker.js',
				registerType: 'prompt',
				manifest: false,
				devOptions: {
					enabled: false
				},
				buildSW: {
					swSrc: 'src/sw.ts',
					// withPwa appends prerendered/** and *.webmanifest globs; PPP has neither in the precache.
					globStrict: false,
					// Only strip the `client/` prefix. The plugin's default transform also rewrites
					// `offline.html` -> `offline` (prerendered-page style), which breaks
					// `matchPrecache('/offline.html')` in src/sw.ts.
					manifestTransforms: [
						async (entries) => ({
							manifest: entries.map((e) => ({
								...e,
								url: e.url.startsWith('client/') ? e.url.slice('client/'.length) : e.url
							}))
						})
					],
					globPatterns: ['client/**/*.{js,css,ico,svg,webp,woff,woff2}', 'client/offline.html'],
					globIgnores: [
						'client/manifest.webmanifest',
						'client/icon-*.png',
						'client/apple-touch-icon.png'
					]
				}
			}
		),
		...(VIZ
			? [
					visualizer({
						filename: '.bundle-viz/treemap.html',
						template: 'treemap',
						gzipSize: true,
						brotliSize: true,
						emitFile: false
					})
				]
			: [])
	],
	test: {
		include: [
			'src/**/*.test.ts',
			'scripts/ocr-index-eval/**/*.test.ts',
			'scripts/library-import/**/*.test.ts'
		]
	}
	// Kit 3 + Vite 8 (rolldown) own code splitting; the old manualChunks (supabase/lucide) is ignored, so it was removed.
}));
