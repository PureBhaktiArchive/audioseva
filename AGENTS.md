# AudioSeva

## Repository layout

- Independent projects share one Firebase project; there is no root npm workspace. Run npm commands from the relevant project directory.
- CI covers `frontend/`, `functions/`, `TR/`, `cli/`, and `gas/`. It does not test `CR/` or `website/`; `CR/` is static Firebase Hosting content, while `website/` is a Drupal theme.
- CI runs `npm ci` → `npx prettier --check .` → `npm run lint --if-present -- --no-fix` → `npm run build --if-present` → `npm run test --if-present -- --ci`.

## Project-specific gotchas

- **Functions:** `src/index.ts` loads compiled `*.functions.js` modules; the filename and exported names determine Firebase function names. `npm run build` also copies `emails/` into `lib/`.
- **Functions local debug:** place the service account key as `credentials.json.local` in the repo root and create `functions/.env.audio-seva` with values for the params in `functions/src/params.ts` (secret params via `firebase functions:secrets:access <SECRET_NAME>`). Build in `functions/` with `npm run build` (or `build:watch`), then run the emulator from the repo root: `GOOGLE_APPLICATION_CREDENTIALS=$PWD/credentials.json.local firebase emulators:start --only functions` (or `firebase functions:shell`).
- **Functions configuration:** `defineString` params are stored as GitHub variables of the `production` environment (same names) and written to `functions/.env` by `deployment.yml`; `defineSecret` params (`EMAIL_CONNECTION`, `DIRECTUS_TOKEN`) live in Secret Manager and are bound per function via `runWith({ secrets: [...] })`.
- **TR:** Local dev needs `localhost.pfx` and `VITE_FIREBASE_CONFIG`; Vite serves HTTPS and proxies Firebase Auth. See `TR/AGENTS.md` for project conventions.
- **Frontend:** `package.json` overrides webpack-related dependencies for Vue CLI 4 compatibility; check compatibility before changing them.
- **Apps Script:** `gas/` contains separate scripts (`CRP/`, `FC/`, `TE/`, `Transcripts/`); run `clasp push` from the script’s directory.
- **Deployment:** The production workflow runs on pushes to `production` (or manual dispatch). It builds `frontend`, `functions`, and `TR`, then deploys Firebase Hosting and Functions; `CR/` is deployed as-is.
