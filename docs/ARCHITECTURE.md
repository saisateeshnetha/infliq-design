# Architecture

## Folders

```
src/
  main.tsx       Entry: translations, Firebase, Sentry, render
  app/           App shell code: providers, routes, global pop-ups, lazy pages, useAppController
  layouts/       Frame around signed-in pages (top bar, side menu, right rail) and its parts
  pages/         One folder per area; components/ inside holds parts only that area uses
  components/    Reusable UI: common/, engagement/, notifications/
  hooks/         Reusable hooks; hooks/controllers/ holds the business logic of each area
  services/      Talking to the outside: api/ (backend), realtime, live calls, uploads, push
  store/         Redux store, slices and selectors
  lib/           Configured libraries: HTTP client, tokens, Firebase, Sentry, translations
  utils/         Pure helpers (dates, API shapes, comments, lists, links)
  constants/     Fixed values: menu items, icons, options
  schemas/       Form validation (Zod)
  types/         Shared TypeScript types
  routes/        URL list, signed-in/signed-out guards, lazy loading with retry
  config/        Environment variables
  __tests__/     Tests
```

Imports use `@/` for `src/` (`@/utils/comments`) and `./` for files in the same folder.

## Who may import what

`app` → `layouts`, `pages` → `components`, `hooks` → `services`, `store` → `lib`, `utils`, `constants`, `types`

Import from the same level or further right. When a second area needs something from `pages/<area>/components/`, move it to `src/components/`.

## How data flows

1. A page gets its data and actions from a controller hook (`hooks/controllers/useFeedController.ts`).
2. The controller calls generated API hooks from `@/services/api` and maps the answers to our types.
3. State shared between pages lives in Redux slices; server data stays in the RTK Query cache.
4. `app/useAppController.ts` joins the controllers and holds what crosses pages: open pop-ups, search, page titles.

There is no `contexts/` folder: Redux already covers shared state, and a second mechanism would only duplicate it.

`store/auxSessionStore.ts` (Zustand) holds a few studio and video choices that need no saving.

## API

`services/api/` has one file per area (`authApi.ts`, `feedApi.ts`, `socialApi.ts`…). All of them extend `baseApi.ts`, which adds the access token, renews it, and signs out only when the server rejects the renewal.

- URLs live in `endpoints.ts` only.
- Import hooks from `@/services/api`, not from a single file.
- `adminApi.ts` covers the admin endpoints. The website does not import it, so it is not in the bundle.
- `lib/httpClient.ts` (Axios) is for code outside React, such as uploads and push registration.
- The server replaces the refresh token on every renewal. Always renew through `refreshAccessToken()`, which makes tabs take turns; a second renewal path would sign people out.

## Recipes

**New API call:** add the URL to `endpoints.ts`, the endpoint to the matching `*Api.ts`, and its hook to the export list at the bottom. Set `providesTags`/`invalidatesTags` so lists refresh.

**New page:** create `pages/<area>/<Name>View.tsx`, add it to `app/lazyPages.ts`, add the path to `routes/routePaths.ts`, then the route in `app/AppRoutes.tsx`. Usernames also sit at `/:username`, so a new path becomes a reserved name.

**New settings page:** add `pages/settings/sections/<Name>Section.tsx` and show it in `SettingsPanels.tsx`. Its state goes in `useSettingsPanelState.ts`, so typed text survives switching sections.

## Conventions

- Components `PascalCase.tsx`; hooks `useSomething.ts`; everything else `camelCase.ts`.
- Pages end in `View`, pop-ups in `Modal`, settings pages in `Section`.
- Show the real result of an action: `runAction()` in `utils/apiShapes.ts` shows success only when the server agreed.
- Support light and dark (`dark:` classes) and widths from 320 px.
- Icon-only buttons need an `aria-label`; pop-ups need `role="dialog"` and `aria-modal`.

## Loading speed

Pages load on demand through `lazyPages.ts`. `vite.config.ts` groups only libraries that every page needs. Listing a page-only library there (player, canvas, maps, emoji, live calls) makes every visitor download it on the first page.
