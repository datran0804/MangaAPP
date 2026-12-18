# MangaApp

A cross-platform manga reader built with **Expo Router** (iOS, Android, and Web), powered by the **MangaDex API** and **Supabase** for authentication, bookmarks, reading history, and profile sync.

## Features

- **Home & Discovery:** Spotlight carousel, trending titles, recently updated chapters, and genre/status filtering.
- **Comic Details:** Localized titles/descriptions, chapter list with language switcher and sort order, bookmarking.
- **Reader:** Webtoon (vertical scroll) and Manga (paged) modes, auto-hiding toolbars, chapter picker modal, and reading progress tracking.
- **Cloud Sync (Supabase):** Optional sign-in/sign-up, profile & avatar upload, bi-directional bookmark and reading history sync across devices.
- **Web Proxy (Expo Server / Vercel):** Built-in `/api/mangadex`, `/api/cover`, and `/api/page` routes with SSRF allowlisting, timeout handling, and edge caching.

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables** (optional for guest browsing; required for auth & cloud sync)

   ```bash
   cp .env.example .env
   ```

   Fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

3. **Set up Supabase** (if using auth & sync)

   Run the contents of [`supabase/schema.sql`](./supabase/schema.sql) in **Supabase Dashboard -> SQL Editor -> New Query**.

4. **Start the app**

   ```bash
   npm start
   ```

   Or target a specific platform:

   ```bash
   npm run web
   npm run ios
   npm run android
   ```

## Scripts

- `npm start` — Start Expo dev server
- `npm run web` / `ios` / `android` — Launch on a specific platform
- `npm run lint` — Run ESLint (`expo lint`)
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm test` — Run unit tests (`node --test tests/*.test.ts`)

## Deployment (Web / Vercel)

The project is configured for Vercel via `vercel.json` and `api/index.js` (`expo export --platform web` with server output). Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in your Vercel project environment variables.
