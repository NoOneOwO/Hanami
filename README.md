# Sakura Garden 🌸

A calm personal productivity garden: tasks with three-dimensional classification, an
importance score from 1–10, deadlines and reminders, a full history, analytics, and a
forest where every completed task grows exactly one plant.

Built with React + TypeScript + Vite + Tailwind, its own account system (PBKDF2 password
hashing + signed JWT sessions), IndexedDB for storage, and Capacitor for the Android app.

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
| Accounts: username, email, password, JWT sessions | working |
| Profiles: avatar upload, bio, search and public profiles | working |
| History archive with timeline + CSV/PDF export | not yet built |
| GitHub repository + Actions APK | workflow added; repository not created |

## 1. Accounts and storage

Hanami runs on its own account system, entirely in the browser for now:

- **Sign-up** takes a username, email and password (at least 8 characters).
- Passwords are salted and hashed with PBKDF2-SHA256 (210k iterations) through WebCrypto.
- Signing in issues an HS256 JWT with a 7-day expiry that is verified on every reload.
- Each account's tasks, categories, trees and profile — including the uploaded picture —
  are stored in IndexedDB on this device.

When the hosted backend is added, `src/lib/auth` and `src/lib/local/workspace.ts` are the
only modules that need to change; the UI already talks to them through plain functions.

Every account created on this device can be found from **Gardeners**, where their
profile picture, bio and completed work are visible to other signed-in users.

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
2. Repository → **Actions → Build Sakura Garden APK → Run workflow**.
3. When it finishes, open the run and download the **sakura-garden-debug-apk** artifact.
4. On the phone, unzip the artifact and tap `app-debug.apk`; allow "Install unknown apps"
   for your browser or file manager when asked.

Release signing is deliberately not configured: create a keystore locally, keep it and
its passwords out of the repository, and add them as Actions secrets only when you are
ready to publish a signed build.

## 5. Deploy the web app on Vercel

The repository is Vercel-ready (`vercel.json`): Vite framework, `npm ci`, `npm run build`,
output `dist`. Navigation uses URL hashes, so no SPA rewrite rule is needed.

1. Vercel → **Add New → Project** → import this GitHub repository.
2. Framework preset stays **Vite** (build/output are already pinned in `vercel.json`).
3. No environment variables are required. Deploy. Every later push to the default branch
   redeploys automatically.

## Project layout

```
src/
  components/   UI shell, task form/detail/card, forest scene, tree shapes
  lib/          auth (crypto, accounts, sessions), local storage, forest + importance rules
  pages/        Home, Tasks, Calendar, Forest, Analytics, Gardeners, Profile, Settings
  store/        AppStore (session, optimistic state, local saves, reminders)
android/        Capacitor Android project (generated, safe to edit res/)
```
