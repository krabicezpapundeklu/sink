import { sveltekit } from '@sveltejs/kit/vite';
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
	plugins: [sveltekit()],
	server: {
		proxy: {
			'/sink/api': 'http://127.0.0.1:8080'
		}
	}
};

export default config;
