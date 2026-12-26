<template>
  <v-app>
    <v-navigation-drawer
      v-if="currentUser"
      v-model="sidebar"
      :permanent="$vuetify.display.lgAndUp"
      :temporary="!$vuetify.display.lgAndUp"
      width="300px"
    >
      <v-list class="pa-0">
        <v-list-item
          :prepend-avatar="currentUser.photoURL"
          :title="currentUser.displayName"
        >
          <template #append>
            <v-btn
              color="rgba(0, 0, 0, 0.87)"
              icon="fas fa-sign-out-alt"
              variant="text"
              @click="signOut"
            />
          </template>
        </v-list-item>
      </v-list>
      <v-list v-model:opened="openedMenuGroups" density="compact" nav>
        <v-divider></v-divider>
        <template v-for="(item, index) in menuItems" :key="index">
          <menu-links
            v-if="item.meta && item.meta.activator"
            :key="index"
            :parent-route="item"
            :active-class="getActiveClass(item.path)"
          >
          </menu-links>
          <v-list-item
            v-else-if="item.meta.menuItem"
            :to="`/${item.path}`"
            :active-class="getActiveClass(item.path)"
            :prepend-icon="item.meta.menuIcon"
            :title="item.meta.menuName"
          />
        </template>
        <v-divider></v-divider>
        <v-list-item v-if="currentUser" title="Sign out" @click="signOut">
          <template #prepend>
            <v-icon icon="fas fa-sign-out-alt" />
          </template>
        </v-list-item>
      </v-list>
    </v-navigation-drawer>

    <v-app-bar>
      <v-app-bar-nav-icon
        v-if="currentUser"
        @click="sidebar = !sidebar"
      ></v-app-bar-nav-icon>
      <v-app-bar-title>
        <router-link to="/" class="app-title-link">{{ appTitle }}</router-link>
      </v-app-bar-title>
    </v-app-bar>
    <v-main>
      <v-container fluid>
        <v-breadcrumbs
          v-if="breadcrumbs.length"
          :items="breadcrumbs"
          divider=">"
        ></v-breadcrumbs>
        <router-view></router-view>
      </v-container>
    </v-main>
  </v-app>
</template>

<script lang="ts">
import { Component, Vue, Watch, toNative } from 'vue-facing-decorator';
import _ from 'lodash';
import { store } from '@/store';
import { getMenuItems } from '@/router';
import MenuLinks from '@/components/MenuLinks.vue';

const pathMap = {
  cr: 'CR',
  sqr: 'SQR',
  te: 'TE',
  allot: 'Allotment',
};

@Component({
  name: 'MainLayout',
  components: {
    MenuLinks,
  },
})
class MainLayout extends Vue {
  appTitle = 'Audio Seva';
  sidebar = false;
  // Route records are accessed loosely (meta is a merge of custom fields).
  menuItems: any[] = [];
  breadcrumbs: any[] = [];
  openedMenuGroups: string[] = [];

  // NOTE: `mapState`/`mapActions` must not be passed via the
  // `@Component({ computed, methods })` option: vue-facing-decorator replaces
  // the whole `computed` section with it, silently dropping every class getter.
  get currentUser() {
    return (store.state as any).user.currentUser;
  }

  get roles() {
    return (store.state as any).user.roles;
  }

  signOut() {
    return store.dispatch('user/signOut');
  }

  @Watch('roles', { immediate: true })
  handleUserRolesChange(newRoles: { [key: string]: any } | null) {
    if (newRoles) {
      this.menuItems = getMenuItems();
      // Keep section groups expanded by default (like Vuetify 2 did with
      // `value: true`), while still letting users collapse them.
      this.openedMenuGroups = this.menuItems
        .filter((item: any) => item.meta?.activator)
        .map((item: any) => item.path.replace(/\/$/, ''));
    } else {
      this.menuItems = [];
      this.openedMenuGroups = [];
    }
  }

  @Watch('$route', { immediate: true, deep: true })
  getBreadcrumbs({ path, params, matched }: any) {
    const breadcrumbs: any[] = [];
    const auth = _.get(
      [...matched].reverse().find(({ meta }) => meta.auth),
      'meta.auth'
    );
    if (path !== '/' && auth && (auth.ability || auth.requireAuth)) {
      const paths = path.split('/');
      const pathsLength = paths.length - 1;
      paths.forEach((item: string, index: number) => {
        breadcrumbs.push({
          title: this.getText(item, params),
          disabled: index === pathsLength,
          to: this.getPath(item, index, paths),
        });
      });
    }
    this.breadcrumbs = breadcrumbs;
  }

  getPath(item: string, index: number, paths: string[]) {
    return `${paths.slice(0, index).join('/')}/${item}`;
  }

  getText(path: string, params: any) {
    if (path) {
      let customText = _.get(
        pathMap,
        path,
        path[0].toUpperCase() + path.substring(1)
      );
      if (typeof customText === 'function') {
        customText = (customText as Function)(params);
      }
      return customText;
    }
    return 'Home';
  }

  getActiveClass(path: string) {
    return this.$route.path.includes(path.substring(0, path.length - 1))
      ? 'text-primary'
      : 'inactive-menu';
  }
}
export default toNative(MainLayout);
</script>

<style scoped>
:deep(.inactive-menu) {
  color: rgba(0, 0, 0, 0.87);
}

.app-title-link {
  color: inherit;
  text-decoration: none;
  cursor: pointer;
}

:deep(.v-breadcrumbs-item--link) {
  color: rgb(var(--v-theme-primary));
}
</style>
