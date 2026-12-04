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
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/database';
import 'firebase/compat/storage';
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
  app.use(abilitiesPlugin, store.getters['user/ability']);
  app.use(SubjectsPlugin);
  app.use(firebaseBindings);
  app.use(httpPlugin);

  app.config.globalProperties.$icons = iconAliases;
  app.mixin({
    data() {
      const optionTitle = (this.$options as any).title;
      return {
        $title:
          typeof optionTitle === 'function'
            ? optionTitle(this)
            : optionTitle || '',
      };
    },
    watch: {
      $title(title: string) {
        if (title) {
          document.title =
            title === 'Home' ? 'Audio Seva' : `${title} | Audio Seva`;
        }
      },
    },
  });

  return app;
}

getFirebaseConfig().then((config) => {
  firebase.initializeApp(config);
  firebase.auth().onAuthStateChanged(async (user) => {
    await store.dispatch('user/handleAuthStateChanged', user);
  });

  const app = createApplication();
  const unsubscribe = firebase.auth().onAuthStateChanged(() => {
    app.mount('#app');
    unsubscribe();
  });
});
