/*
 * sri sri guru gauranga jayatah
 */

import { router } from '@/router';
import { SubjectsPlugin } from '@/abilities';
import { store } from '@/store';
import { firebaseBindings } from '@/plugins/firebaseBindings';
import { httpPlugin } from '@/plugins/http';
import vuetifyOptions, { iconAliases } from '@/vuetifyOptions';
import { abilitiesPlugin } from '@casl/vue';
import { initializeFirebase } from '@/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { createApp } from 'vue';
import { createVuetify } from 'vuetify';
import type { FirebaseOptions } from 'firebase/app';
import 'vuetify/styles';
import App from './App.vue';
import '@/styles/main.css';

async function getFirebaseConfig(): Promise<FirebaseOptions> {
  return import.meta.env.PROD
    ? /// loading config from Firebase Hosting reserved URL
      /// https://firebase.google.com/docs/hosting/reserved-urls#sdk_auto-configuration
      (await fetch('/__/firebase/init.json')).json()
    : {
        apiKey: import.meta.env.VUE_APP_FIREBASE_API_KEY,
        authDomain: import.meta.env.VUE_APP_FIREBASE_AUTH_DOMAIN,
        databaseURL: import.meta.env.VUE_APP_FIREBASE_DATABASE_URL,
        projectId: import.meta.env.VUE_APP_FIREBASE_PROJECT_ID,
        storageBucket: import.meta.env.VUE_APP_FIREBASE_STORAGE_BUCKET,
        messagingSenderId: import.meta.env.VUE_APP_FIREBASE_MESSAGING_SENDER_ID,
      };
}

function createApplication() {
  const app = createApp(App);

  app.use(router);
  app.use(store);
  app.use(createVuetify(vuetifyOptions));
  app.use(abilitiesPlugin, store.getters['user/ability'], {
    useGlobalProperties: true,
  });
  app.use(SubjectsPlugin);
  app.use(firebaseBindings);
  app.use(httpPlugin);

  app.config.globalProperties.$icons = iconAliases;
  app.mixin({
    data() {
      const optionTitle = (this.$options as any).title;
      return {
        pageTitle:
          typeof optionTitle === 'function'
            ? optionTitle(this)
            : optionTitle || '',
      };
    },
    watch: {
      pageTitle(title: string) {
        if (title) {
          document.title =
            title === 'Home' ? 'Audio Seva' : `${title} | Audio Seva`;
        }
      },
    },
  });

  return app;
}

getFirebaseConfig().then(async (config) => {
  const { auth } = initializeFirebase(
    config,
    import.meta.env.DEV &&
      import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true'
  );

  let isInitialAuthState = true;
  let resolveInitialAuthState!: () => void;
  const initialAuthStateReady = new Promise<void>((resolve) => {
    resolveInitialAuthState = resolve;
  });

  onAuthStateChanged(auth, (user) => {
    const isInitialState = isInitialAuthState;
    isInitialAuthState = false;
    void store
      .dispatch('user/handleAuthStateChanged', {
        user,
        initial: isInitialState,
      })
      .catch((error) => console.error(error))
      .finally(() => {
        if (isInitialState) resolveInitialAuthState();
      });
  });

  await initialAuthStateReady;
  createApplication().mount('#app');
});
