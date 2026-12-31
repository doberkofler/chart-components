import {type KnipConfig} from 'knip';

const config: KnipConfig = {
	treatConfigHintsAsErrors: true,
	entry: ['src/lib/*.ts', 'src/test-harness/index.ts', 'tests/**/*.test.ts'],
	project: ['src/**/*.ts', 'tests/**/*.ts', '*.config.ts'],
	ignoreExportsUsedInFile: true,
	ignoreDependencies: ['conventional-changelog-angular'],
};

export default config;
