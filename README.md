# Sakura Garden 🌸

A calm personal productivity garden: tasks with three-dimensional classification, an
importance score from 1–10, deadlines and reminders, a full history, analytics, and a
forest where every completed task grows exactly one plant.

Built with React + TypeScript + Vite + Tailwind, Supabase (PostgreSQL + Auth) as the
source of truth, IndexedDB for offline cache and an outbox queue, and Capacitor for the
Android app.

## What exists today

| Area | Status |
| --- | --- |
| Tasks (create, edit, delete, complete, reopen, search, filter, sort) | working |
| 3-D classification (effort × time × difficulty) | working |
| Importance score 1–10 + four levels | working, needs migration `0002` |
| Forest: grass / pine / cherry blossom / mythical tree by score | working, needs migration `0002` |
| Reminders (in-app scheduler + Android local notifications) | working on device after `cap sync` |
| Calendar (month / week / day, completion indicators) | working |
| Analytics | working |
| Offline queue + auto-sync | working |
| History archive with timeline + CSV/PDF export | not yet built |
| GitHub repository + Actions APK | workflow added; repository not created |

## 1. Configure Supabase

1. Create a project at [supabase.com](https://supabase.com) (or reuse the existing one).
2. SQL Editor → run `supabase/migrations/0001_hanami_schema.sql`, then
   `supabase/migrations/0002_importance_and_plants.sql`.
3. **Authentication → Sign In / Providers → Email → turn "Confirm email" OFF.**
   Sakura Garden signs users in immediately after sign-up, and the built-in mailer is
   limited to 2 emails per hour, so confirmation emails only get in the way.
4. Copy `.env.example` to `.env.local` and fill in the project URL and the **anon** key.
   Never put the service-role key in the client.

## 2. Run the web app

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck
npm run build
```

## 3. Android app

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
# → android/app/build/outputs/apk/debug/app-debug.apk
```

The project is already configured in `capacitor.config.ts` (`com.sakuragarden.app`),
with a generated app icon and splash screen in `android/app/src/main/res/`.

Reminders use `@capacitor/local-notifications`: real OS alarms that fire with the app
closed. On Android 12+ the user may need to allow "Alarms & reminders" for the app;
Android 13+ asks for notification permission on first use.

## 4. Build the APK from a phone with GitHub Actions

The workflow is `.github/workflows/android-debug-apk.yml` and produces an installable
debug APK.

1. Push this project to GitHub (see `docs` note below if you have no repository yet).
2. Repository → **Settings → Secrets and variables → Actions** → add
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the public anon key).
3. Repository → **Actions → Build Sakura Garden APK → Run workflow**.
4. When it finishes, open the run and download the **sakura-garden-debug-apk** artifact.
5. On the phone, unzip the artifact and tap `app-debug.apk`; allow "Install unknown apps"
   for your browser or file manager when asked.

Release signing is deliberately not configured: create a keystore locally, keep it and
its passwords out of the repository, and add them as Actions secrets only when you are
ready to publish a signed build.

## 5. Deploy the web app on Vercel

The repository is Vercel-ready (`vercel.json`): Vite framework, `npm ci`, `npm run build`,
output `dist`. Navigation uses URL hashes, so no SPA rewrite rule is needed.

1. Vercel → **Add New → Project** → import this GitHub repository.
2. Framework preset stays **Vite** (build/output are already pinned in `vercel.json`).
3. **Settings → Environment Variables** → add both for Production, Preview and Development:
   - `VITE_SUPABASE_URL` — your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` — the anon / publishable key (never the service-role key)
4. Deploy. Every later push to the default branch redeploys automatically.

Because `VITE_*` values are inlined at build time, changing them requires a redeploy.
In Supabase, add the Vercel domain under **Authentication → URL Configuration** if you
enable email confirmation or redirects later.

## Project layout

```
src/
  components/   UI shell, task form/detail/card, forest scene, tree shapes
  lib/          supabase client, data layer (api/mappers/ops/sync/offline), forest + importance rules
  pages/        Home, Tasks, Calendar, Forest, Analytics, Settings
  store/        AppStore (auth session, optimistic state, offline queue, reminders)
supabase/migrations/
  0001_hanami_schema.sql          tables, RLS, RPCs
  0002_importance_and_plants.sql  importance score, plant families, persistent plants
android/        Capacitor Android project (generated, safe to edit res/)
```
