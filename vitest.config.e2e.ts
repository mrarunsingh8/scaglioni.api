import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Loads .env, then .env.test (and .env.test.local) on top, so e2e tests use the test database.
    env: { ...loadEnv('test', process.cwd(), ''), NODE_ENV: 'test' },
    fileParallelism: false, // suites share one database
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
