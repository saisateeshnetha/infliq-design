# INFLIQ website

The INFLIQ web app: feed, stories, Explore, Shorts and Vision videos, communities, Buzz, messages, notifications, profiles and settings.

**Stack:** React 19, TypeScript, Vite, Tailwind CSS 4, Redux Toolkit with RTK Query, React Router 7, Vitest, Oxlint.

## Start

You need Node.js 22.12 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | Oxlint |
| `npm test` | All tests once (`npm run test:watch` to keep running) |

Run typecheck, lint, test and build before opening a pull request.

## Settings (`.env`)

Every `VITE_` value ends up in the public JavaScript, so never put a secret here.

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Backend address |
| `VITE_USE_MOCK_API` | `true` answers API calls from `mockApiRouter.ts` instead of the backend |
| `VITE_CDN_BASE_URL` | Address of stored photos and videos |
| `VITE_WS_URL` | Realtime (Socket.IO) server |
| `VITE_LIVEKIT_URL` | Live and call server |
| `VITE_GOOGLE_MAPS_API_KEY` | Explore map |
| `VITE_SENTRY_DSN` | Error reporting |
| `VITE_FIREBASE_*` | Push notifications and phone sign-in |

They are read in one place: `src/config/env.ts`.

## Where things are

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the folder guide, how data flows, and how to add a page or an API call.
