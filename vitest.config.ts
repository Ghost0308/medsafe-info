import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		include: ['tests/**/*.test.ts'],
		coverage: {
			provider: 'v8',
			include: ['server/utils/**/*.ts', 'app/utils/**/*.ts'],
			// CI fails if coverage drops below these.
			thresholds: { statements: 95, branches: 90, functions: 95, lines: 95 },
		},
	},
});
