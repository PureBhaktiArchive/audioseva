/*
 * sri sri guru gauranga jayatah
 */

import { subjects } from '@/abilities';
import { router } from '@/router';
import { AbilityBuilder, createMongoAbility } from '@casl/ability';
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import _ from 'lodash';
import type { ActionContext } from 'vuex';

export default {
  namespaced: true,
  state: {
    currentUser: null,
    roles: null,
    metadataCallback: null,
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
        ? firebase.database().ref(`users/${state.currentUser.uid}/refreshTime`)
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
    setMetadataCallback: (
      state: any,
      callback: ((snapshot: firebase.database.DataSnapshot) => void) | null
    ) => {
      state.metadataCallback = callback;
    },
    setMetadataTimestamp: (state: any, timestamp: number) => {
      state.metadataTimestamp = timestamp;
    },
  },
  actions: {
    signOut() {
      firebase.auth().signOut();
    },

    async handleAuthStateChanged(
      { dispatch, commit, state, getters }: ActionContext<any, any>,
      user: firebase.User | null
    ) {
      commit('setCurrentUser', user);

      if (state.metadataCallback && getters.metadataRef) {
        getters.metadataRef.off('value', state.metadataCallback);
      }

      if (!state.currentUser) {
        commit('setMetadataCallback', null);
        commit('setMetadataTimestamp', null);
        await router
          .push({
            path: '/login',
            query: { redirect: router.currentRoute.value.fullPath },
          })
          .catch(() => {
            // prevent uncaught promise error
          });
        await dispatch('updateUserRoles');
        return;
      }

      const metadataCallback = (snapshot: firebase.database.DataSnapshot) => {
        const currentTimestamp = state.metadataTimestamp;
        const newTimestamp = snapshot.val();
        commit('setMetadataTimestamp', newTimestamp);
        if (currentTimestamp && currentTimestamp > newTimestamp) {
          return;
        }
        dispatch('updateUserRoles', { forceRefresh: true });
      };
      commit('setMetadataCallback', metadataCallback);
      // After setting the callback, it will be called once initially.
      // So, there is no need to explicitly update roles here.
      getters.metadataRef.on('value', metadataCallback);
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
