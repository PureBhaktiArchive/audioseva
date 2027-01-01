# Frontend

Vue 3 / Vuetify 4 / Vite.

## Compatibility

- `package.json` overrides `@grpc/grpc-js`, `glob`, and `minimatch`; check compatibility before changing them.

## `vue-facing-decorator`

- Class field initializers run before props are proxied, so never capture `this.<prop>` in a field; it is `undefined`. Use a getter or read the prop in a method instead.
