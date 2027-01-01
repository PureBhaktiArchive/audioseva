# Functions

## Function naming

- `src/index.ts` loads compiled `*.functions.js` modules; the filename and exported names determine the deployed Firebase function names.
- `npm run build` also copies `emails/` into `lib/`.

## Configuration

- `defineString` parameters are stored as GitHub variables of the `production` environment under the same names and written to `functions/.env` by `deployment.yml`.
- `defineSecret` parameters (`EMAIL_CONNECTION`, `DIRECTUS_TOKEN`) live in Secret Manager and are bound per function via `runWith({ secrets: [...] })`.
