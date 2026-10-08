import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import type { UserConfig } from 'vite';

const config: UserConfig = {
	css: {
		preprocessorOptions: {
			scss: {
				silenceDeprecations: ['color-functions', 'global-builtin', 'import'],
				quietDeps: true
			}
		}
	},
	build: {
		minify: 'terser',
		sourcemap: true,
		terserOptions: {
			compress: {
				drop_console: true,
				hoist_funs: true,
				passes: 2,
				unsafe: true
			}
		}
	},
	envPrefix: 'CARGO_',
	plugins: [
		sveltekit({
			adapter: adapter({
				fallback: 'index.html'
			}),
			compilerOptions: {
				runes: true
			},
			output: {
				bundleStrategy: 'single'
			},
			paths: {
				base: '/sink'
			},
			preprocess: vitePreprocess()
		})
	],
	server: {
		proxy: {
			'/sink/api': 'http://127.0.0.1:8080'
		}
	}
};

export default config;
