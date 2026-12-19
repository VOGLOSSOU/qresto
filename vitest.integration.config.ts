/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import path from 'node:path';

// Tests d'intégration du vrai adaptateur API (src/services/api/**) contre un
// vrai backend QResto local (voir README/docs : npm run dev côté
// juna-backend, port 5000 par défaut). Jamais exécutés par `npm test` :
// lancer explicitement via `npm run test:integration`.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['**/*.integration.test.ts'],
    testTimeout: 30000,
  },
});
