import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    globals: true,
    environmentMatchGlobs: [
      ['src/catalog/components/**', 'jsdom'],
      ['src/catalog/__tests__/acceptance*', 'jsdom'],
      ['src/budget/components/**', 'jsdom'],
      ['src/budget/__tests__/acceptance*', 'jsdom'],
      ['src/execution/components/**', 'jsdom'],
      ['src/execution/__tests__/acceptance*', 'jsdom'],
      ['src/analytics/components/**', 'jsdom'],
      ['src/analytics/__tests__/acceptance*', 'jsdom'],
      ['src/app/**', 'jsdom'],
    ],
    setupFiles: ['./src/test-setup.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
