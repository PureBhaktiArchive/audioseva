import { createRequire } from 'node:module';
import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';
import vuetify from 'vite-plugin-vuetify';

const require = createRequire(import.meta.url);
const vuetifyImportMap = require('vuetify/dist/json/importMap.json');
const vuetifyDeps = [
  ...new Set([
    ...Object.values(vuetifyImportMap.components).map(
      ({ from }) => `vuetify/${from}`
    ),
    'vuetify/directives',
  ]),
];

export default defineConfig({
  plugins: [vue(), vuetify({ autoImport: true })],
  envPrefix: ['VITE_', 'VUE_APP_'],
  // Pre-bundle dependencies of lazy routes and Vuetify components injected
  // during SFC compilation, so the dev server used by Playwright doesn't
  // trigger a dependency re-optimization reload in the middle of a test.
  optimizeDeps: {
    entries: ['index.html', 'src/**/*.vue', 'src/**/*.ts', 'src/**/*.js'],
    include: vuetifyDeps,
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
    extensions: ['.mjs', '.js', '.mts', '.ts', '.jsx', '.tsx', '.json', '.vue'],
  },
});
