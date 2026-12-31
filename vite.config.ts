import path from 'node:path';
import {defineConfig} from 'vite';

export default defineConfig({
	resolve: {
		alias: {
			'@/': new URL('src/', import.meta.url).pathname,
		},
	},
	build: {
		lib: {
			entry: path.resolve(import.meta.dirname, 'src/lib/NTChart.ts'),
			name: 'NTChart',
			fileName: 'chart',
			formats: ['es'],
		},
	},
	server: {
		open: true,
	},
});
