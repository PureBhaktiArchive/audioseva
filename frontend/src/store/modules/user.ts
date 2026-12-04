/*
 * sri sri guru gauranga jayatah
 */

import { subjects } from '@/abilities';
import { router } from '@/router';
import { AbilityBuilder, createMongoAbility } from '@casl/ability';
import { getAuth, signOut, type User } from 'firebase/auth';
import {
  getDatabase,
  onValue,
  ref,
  type DataSnapshot,
  type Unsubscribe,
} from 'firebase/database';
import _ from 'lodash';
import type { ActionContext } from 'vuex';

export default {
  namespaced: true,
  state: {
    currentUser: null,
    roles: null,
    metadataUnsubscribe: null,
    metadataTimestamp: null,
  },
  getters: {
    isSignedIn: (state: any) => state.currentUser !== null,
    ability: () => {
      return createMongoAbility([], {
        detectSubjectType(subject: any) {
          if (!subject || typeof subject === 'string') return subject;

          return (
            subject.modelName ||
            subject.constructor?.modelName ||
            subject.constructor?.name
          );
        },
      });
    },
    metadataRef: (state: any) => {
      return state.currentUser
        ? ref(getDatabase(), `users/${state.currentUser.uid}/refreshTime`)
        : null;
    },
  },
  mutations: {
    setCurrentUser: (state: any, user: any) => {
      state.currentUser = user;
    },
    setUserRoles: (state: any, roles: { [key: string]: any } | null) => {
      state.roles = roles;
    },
    setMetadataUnsubscribe: (state: any, unsubscribe: Unsubscribe | null) => {
      state.metadataUnsubscribe = unsubscribe;
    },
    setMetadataTimestamp: (state: any, timestamp: number) => {
      state.metadataTimestamp = timestamp;
    },
  },
  actions: {
    signOut() {
      return signOut(getAuth());
    },

    async handleAuthStateChanged(
      { dispatch, commit, state, getters }: ActionContext<any, any>,
      { user, initial = false }: { user: User | null; initial?: boolean }
    ) {
      commit('setCurrentUser', user);

      state.metadataUnsubscribe?.();
      commit('setMetadataUnsubscribe', null);

      if (!state.currentUser) {
        commit('setMetadataTimestamp', null);
        if (!initial) {
          await router.isReady();
          const currentRoute = router.currentRoute.value;
          const requiresAuth = currentRoute.matched.some(({ meta }) => {
            const auth = (meta as any).auth;
            return auth?.requireAuth || auth?.ability;
          });

          if (requiresAuth) {
            await router
              .replace({
                path: '/login',
                query: { redirect: currentRoute.fullPath },
              })
              .catch(() => {
                // prevent uncaught promise error
              });
          }
        }
        await dispatch('updateUserRoles');
        return;
      }

      const metadataCallback = (snapshot: DataSnapshot) => {
        const currentTimestamp = state.metadataTimestamp;
        const newTimestamp = snapshot.val();
        commit('setMetadataTimestamp', newTimestamp);
        if (currentTimestamp && currentTimestamp > newTimestamp) {
          return;
        }
        dispatch('updateUserRoles', { forceRefresh: true });
      };
      const unsubscribe = onValue(getters.metadataRef, metadataCallback);
      commit('setMetadataUnsubscribe', unsubscribe);
      if (initial) await dispatch('updateUserRoles');
    },

    async updateUserRoles(
      { commit, getters, state }: ActionContext<any, any>,
      { forceRefresh = false } = {}
    ) {
      const roles = state.currentUser
        ? (await state.currentUser.getIdTokenResult(forceRefresh)).claims.roles
        : null;
      commit('setUserRoles', roles);

      const { rules, can } = new AbilityBuilder(createMongoAbility);
      const hasRole = (role: string) => _.get(state.roles, role) === true;

      // TE rules
      if (hasRole('TE.coordinator')) {
        can('manage', [subjects.TE.task, subjects.TE.tasks]);
      }

      if (hasRole('TE.checker')) {
        can(['upload', 'resolve', 'view'], subjects.TE.task);
        can('view', subjects.TE.tasks);
      }
      if (hasRole('TE.editor')) {
        can(['upload', 'view'], subjects.TE.task);
        can('view', subjects.TE.myTasks);
      }

      // SQR abilities
      can('submit', subjects.SQR.form, { isMarkedDone: false });

      if (hasRole('SQR.coordinator')) {
        can('manage', [subjects.SQR.form, subjects.SQR.tasks]);
      }

      if (hasRole('SQR.checker')) {
        can('submit', subjects.SQR.form);
      }

      getters.ability.update(rules);
    },
  },
};
