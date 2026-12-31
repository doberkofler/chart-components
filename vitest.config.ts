import {playwright} from '@vitest/browser-playwright';
import {defineConfig} from 'vitest/config';

export default defineConfig({
	test: {
		browser: {
			enabled: true,
			headless: true,
			instances: [
				{
					browser: 'chromium',
					provider: playwright({}),
				},
			],
		},
		coverage: {
			include: ['src/**/*.ts'],
			exclude: ['**/*.test.ts', '**/*.spec.ts'],
			provider: 'v8',
			reporter: ['text', 'json', 'html'],
			reportOnFailure: true,
			thresholds: {
				statements: 90,
				lines: 90,
				functions: 90,
				branches: 75,
			},
		},
	},
});
