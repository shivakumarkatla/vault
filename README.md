# Vault

Track every course, book, app and subscription you paid for, and how much of it you have actually used.

Vault is an installable PWA. It works fully offline and keeps data on the device in IndexedDB. You can turn on cloud sync across devices with a free Supabase project.

## Features

- **Home**: total invested, % of money put to use, hours logged, and cost per hour. The use-meter shows one block per purchase (width = cost, fill = progress). Also lists what you're continuing, what's gathering dust (no activity for 14+ days), and subscriptions renewing in the next 30 days.
- **Logging**: +15/+30/+45/+60 min buttons, a study timer that keeps running across reloads, and custom sessions with a date and note.
- **Library**: search, category chips, status filter, and sorting (newest, most spent, most progress, best value, idle longest).
- **Insights**: unused money, spending by month for the last 12 months, spending by category and status, active subscription cost per year, and the best value per hour.
- **Subscriptions**: monthly or yearly renewals add up automatically from the purchase date until today or until the date you stopped paying.
- **More**: currency, sync sign-in, backup download/copy/import (the single-page Vault backup format also works), sample data, and erase all.

## Tech stack

- Vite 6, React 18, TypeScript (strict)
- Dexie (IndexedDB) + `dexie-react-hooks` for live queries
- `react-router-dom` with HashRouter (works on any static host)
- `vite-plugin-pwa` (installable, offline, auto-update)
- Optional `@supabase/supabase-js` sync with Row Level Security
- Vitest for logic tests
- Manrope bundled via `@fontsource` (no network needed for fonts)

## Quick start (Windows, macOS or Linux)

Requires Node.js 20 or newer.

```powershell
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests for money/date logic and backups
npm run build      # type-check, then build to dist\
npm run preview    # serve the production build
```

## Deploy

### Netlify
- **Drag and drop:** run `npm run build`, then drag the `dist` folder onto Netlify Drop.
- **From GitHub (auto-deploys on every push):** push this folder to a GitHub repo, then in Netlify choose *Add new site → Import from Git*. `netlify.toml` already sets the build command and output folder.

### Vercel
Push to GitHub, then *Add New → Project* in Vercel and import the repo. Vite is detected automatically, and `vercel.json` sets the output folder.

### Install on your phone
Open the HTTPS URL in Chrome on Android and tap ⋮ → **Install app**. On iPhone, open it in Safari, tap Share, then **Add to Home Screen**.

Keep the same URL. Each address has its own storage on the phone.

## Turn on sync (optional)

1. Create a free project at supabase.com.
2. Open **SQL Editor**, paste `supabase/schema.sql`, and run it. This creates the `resources` table, the private-per-user RLS policies, and the last-write-wins trigger.
3. In **Authentication → URL Configuration**, set *Site URL* to your deployed URL (for example `https://vault-siva.netlify.app`) and add it under *Redirect URLs*. Add `http://localhost:5173` too for local testing.
4. Copy **Project URL** and the **anon public key** from *Project Settings → API*:
   - Locally: copy `.env.example` to `.env` and fill both values.
   - Netlify/Vercel: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables, then redeploy.
5. In the app, go to **More → Sync**, enter your email, and open the sign-in link on each device.

The anon key is meant to be public. RLS is what keeps each user's rows private.

### How sync works
- IndexedDB is always the source the UI reads from, so the app never waits on the network.
- Every local edit marks the row `dirty`. The sync engine runs 1.5 s after a change, when the app comes back online or into view, and every 5 minutes.
- **Pull:** fetches rows whose server `synced_at` is newer than the last pull. A remote row replaces the local copy only if its `updated_at` is newer.
- **Push:** upserts dirty rows. The database trigger ignores a write that is older than what it already has, so an offline device can't overwrite newer edits.
- Deletes are soft (`deleted = true`) so they reach other devices. Undo works the same way.

## Project structure

```
src/
  domain/      pure logic: types, dates, money calculations (+ tests)
  data/        Dexie database, repository hooks, backup/import (+ tests)
  sync/        Supabase client, sync engine, sync status store
  ui/          UI context (sheet, toast, confirm), timer store, shared actions
  components/  Shell (header, tab bar), rows, use-meter, chart, detail, form
  pages/       Home, Library, Insights, More, EmptyState
supabase/schema.sql
public/icons/  PWA icons (regular + maskable)
```

## Extending

- **New field on a resource:** add it to `Resource` in `domain/types.ts`, give it a default in `cleanResource` (`data/backup.ts`), then use it in the form and detail. No database migration is needed, because Dexie stores whole objects and Supabase stores `data` as JSON.
- **New index or table:** add a `this.version(2).stores({...})` block in `data/db.ts`. Never edit version 1.
- **New screen:** add a page in `pages/`, a `<Route>` in `App.tsx`, and a tab in `components/Shell.tsx`.
