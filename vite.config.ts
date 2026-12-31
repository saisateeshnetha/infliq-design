import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Connect, type Plugin } from 'vite';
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

/** Serves /privacy-policy, /terms and the other public pages locally at the addresses vercel.json gives them. */
function publicPages(): Plugin {
  const { rewrites } = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as {
    rewrites: Array<{ source: string; destination: string }>;
  };
  const pages = new Map(
    rewrites.filter((r) => r.destination !== '/index.html').map((r) => [r.source, r.destination])
  );
  const usePage: Connect.NextHandleFunction = (req, _res, next) => {
    req.url = pages.get(req.url?.split('?')[0] ?? '') ?? req.url;
    next();
  };
  return {
    name: 'public-pages',
    configureServer: ({ middlewares }) => void middlewares.use(usePage),
    configurePreviewServer: ({ middlewares }) => void middlewares.use(usePage),
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), publicPages()],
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
