import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    include: ['src/__tests__/**/*.test.ts'],
    env: {
      VITE_USE_MOCK_API: 'true',
      VITE_API_BASE_URL: 'https://16.112.220.169.sslip.io',
    },
  },
});
