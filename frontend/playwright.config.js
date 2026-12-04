import { defineConfig } from '@playwright/test';

const projectId = 'demo-audioseva-e2e';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  reporter: 'list',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    browserName: 'chromium',
    headless: true,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run serve -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    env: {
      ...process.env,
      VUE_APP_FIREBASE_API_KEY: 'demo-api-key',
      VUE_APP_FIREBASE_AUTH_DOMAIN: 'localhost',
      VUE_APP_FIREBASE_DATABASE_URL: `https://${projectId}-default-rtdb.firebaseio.com`,
      VUE_APP_FIREBASE_PROJECT_ID: projectId,
      VUE_APP_FIREBASE_STORAGE_BUCKET: `${projectId}.appspot.com`,
      VUE_APP_FIREBASE_MESSAGING_SENDER_ID: '000000000000',
      VUE_APP_PROJECT_DOMAIN: 'e2e.test',
      VITE_USE_FIREBASE_EMULATORS: 'true',
    },
  },
});
