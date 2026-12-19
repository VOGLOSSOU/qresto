/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: true,
    testTimeout: 15000,
    // Les tests *.integration.test.ts exercent le vrai adaptateur API contre
    // un vrai backend local (voir vitest.integration.config.ts) : jamais dans
    // cette suite par défaut, qui doit rester exécutable sans backend.
    exclude: ['**/node_modules/**', '**/*.integration.test.ts'],
  },
});
