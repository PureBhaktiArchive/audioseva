<template>
  <v-container class="fill-height d-flex align-center justify-center">
    <v-card class="pa-6" max-width="420" width="100%">
      <v-card-title>Sign in to Audio Seva</v-card-title>
      <v-card-text>
        <v-alert v-if="errorMessage" type="error" class="mb-4">
          {{ errorMessage }}
        </v-alert>
        <v-btn color="primary" block :loading="isSigningIn" @click="signIn">
          Continue with Google
        </v-btn>
      </v-card-text>
    </v-card>
  </v-container>
</template>

<script>
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';

export default {
  name: 'LoginView',
  title: 'Login',
  data: () => ({
    errorMessage: '',
    isSigningIn: false,
  }),
  methods: {
    async signIn() {
      this.errorMessage = '';
      this.isSigningIn = true;

      try {
        await firebase
          .auth()
          .signInWithPopup(new firebase.auth.GoogleAuthProvider());
        await this.$router.replace(
          typeof this.$route.query.redirect === 'string'
            ? this.$route.query.redirect
            : '/'
        );
      } catch (error) {
        this.errorMessage = error.message || 'Unable to sign in.';
      } finally {
        this.isSigningIn = false;
      }
    },
  },
};
</script>
