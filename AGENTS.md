# AudioSeva

## Repository layout

- Independent projects share one Firebase project; there is no root npm workspace. Run npm commands from the relevant project directory.
- CI and deployment build on the latest Node.js LTS (`lts/*`). Do not add `engines` to project `package.json` files: the Cloud Functions runtime is selected in `firebase.json` (`functions.runtime`) and is updated manually when Firebase supports a new runtime.
- CI covers `frontend/`, `functions/`, `TR/`, `cli/`, and `gas/`. It does not test `CR/` or `website/`; `CR/` is static Firebase Hosting content, while `website/` is a Drupal theme.
- CI runs `npm ci` → `npx prettier --check .` → `npm run lint --if-present -- --no-fix` → `npm run typecheck --if-present` → `npm run build --if-present` → `npm run test --if-present -- --ci` (for `frontend`: `npm run test` without `--ci`, then Playwright e2e via `npm run test:e2e`).

## Project-specific gotchas

- **Functions:** `src/index.ts` loads compiled `*.functions.js` modules; the filename and exported names determine Firebase function names. `npm run build` also copies `emails/` into `lib/`.
- **Functions configuration:** `defineString` params are stored as GitHub variables of the `production` environment (same names) and written to `functions/.env` by `deployment.yml`; `defineSecret` params (`EMAIL_CONNECTION`, `DIRECTUS_TOKEN`) live in Secret Manager and are bound per function via `runWith({ secrets: [...] })`.
- **TR:** Local dev needs `localhost.pfx` and `VITE_FIREBASE_CONFIG`; Vite serves HTTPS and proxies Firebase Auth. See `TR/AGENTS.md` for project conventions.
- **Frontend:** Vue 3 / Vuetify 4 / Vite. `package.json` overrides `@grpc/grpc-js`, `glob`, and `minimatch`; check compatibility before changing them. With `vue-facing-decorator`, class field initializers run before props are proxied, so never capture `this.<prop>` in a field (it is `undefined`); use a getter or read the prop in a method instead.
- **Apps Script:** `gas/` contains separate scripts (`CRP/`, `FC/`, `TE/`, `Transcripts/`); run `clasp push` from the script’s directory.
- **Deployment:** The production workflow is started manually via `workflow_dispatch` on `master` (`gh workflow run deploy-production.yml --ref master`). It builds `frontend`, `functions`, and `TR`, then deploys Firebase Hosting and Functions; `CR/` is deployed as-is.
