import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      '@sellox/config': path.resolve(dirname, '../config/src/index.ts'),
      '@sellox/contracts': path.resolve(dirname, '../contracts/src/core.ts'),
    },
  },
  test: {
    environment: 'node',
    globals: false,
    passWithNoTests: false,
    include: ['test/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.ts'],
    },
  },
});
