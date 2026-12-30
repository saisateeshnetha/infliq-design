import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

/**
 * Libraries every page needs, each in its own long-cached file: chunk name -> packages.
 * Do not list page-only libraries (players, canvas, maps, emoji, live calls) here: the bundler
 * already keeps them with their page, and listing them makes the first page load download them.
 */
const VENDOR_CHUNKS: Record<string, string[]> = {
  'vendor-react': ['react/', 'react-dom/', 'scheduler/', 'react-router'],
  'vendor-state': ['@reduxjs/', 'react-redux/', 'zustand/'],
  'vendor-ui': ['framer-motion/', 'lucide-react/'],
  'vendor-socket': ['socket.io-client/'],
  'vendor-firebase': ['firebase/', '@firebase/'],
  'vendor-sentry': ['@sentry/'],
  'vendor-http': ['axios/'],
  'vendor-i18n': ['i18next/', 'date-fns/'],
  'vendor-forms': ['zod/'],
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: (id: string) =>
          Object.keys(VENDOR_CHUNKS).find((chunk) =>
            VENDOR_CHUNKS[chunk].some((pkg) => id.includes(`node_modules/${pkg}`))
          ),
      },
    },
  },
});
