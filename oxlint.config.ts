import {linter as defaults} from './oxc.config.ts';

// Project-specific Oxlint overrides.
const rules: Partial<typeof defaults.rules> = {};
type OverrideType = Readonly<{files: readonly string[]; rules: Readonly<Record<string, 'off' | 'warn' | 'error'>>}>;
const overrides: OverrideType[] = [
	{
		// The logger adapter is the single supported destination for debug output.
		files: ['src/lib/logger.ts'],
		rules: {
			'eslint/no-console': 'off',
		},
	},
	{
		// Tests group actions and assertions by behavior. Keep the individual
		// hook and test-block padding rules; the aggregate also enforces assertion padding.
		files: ['**/*.test.ts', '**/*.test.tsx', '**/*.spec.ts', '**/*.spec.tsx'],
		rules: {
			'vitest/padding-around-all': 'off',
			'vitest/padding-around-expect-groups': 'off',
			// A describe callback is a container for independent test cases, not a function unit.
			'eslint/max-lines-per-function': 'off',
		},
	},
];

const config = {
	...defaults,
	rules: {...defaults.rules, ...rules},
	overrides: [...defaults.overrides, ...overrides],
};

export default config;
