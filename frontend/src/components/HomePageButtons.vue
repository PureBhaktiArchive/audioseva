<template>
  <div>
    <v-btn
      v-for="(button, index) in routeButtons"
      :key="`${button.text}-${index}`"
      class="mx-2"
      v-bind="button.props"
    >
      {{ button.text }}
    </v-btn>
  </div>
</template>

<script lang="ts">
import { Component, Watch, Vue, toNative } from 'vue-facing-decorator';
import type { RouteRecordRaw } from 'vue-router';
import { store } from '@/store';
import { getHomePageRoutes } from '@/router';

@Component({
  name: 'HomePageButtons',
})
class HomePageButtons extends Vue {
  routeButtons: any[] = [];

  // NOTE: `mapState` must not be passed via the `@Component({ computed })`
  // option: vue-facing-decorator replaces the whole `computed` section with
  // it, silently dropping every class getter.
  get roles() {
    return (store.state as any).user.roles;
  }

  @Watch('roles', { immediate: true })
  handleUserRoles(newRoles: { [key: string]: any } | null) {
    this.routeButtons = [];
    if (newRoles) {
      this.makeButtons(getHomePageRoutes());
    }
  }

  makeButtons(routes: RouteRecordRaw[], parentPath: string = '/') {
    const defaultButtonProps = {
      color: 'primary',
    };
    routes.forEach((route) => {
      const fullPath = `${parentPath}${route.path}`;
      const homePageLink = (route.meta as any)?.homePageLink;
      if (homePageLink) {
        this.routeButtons.push({
          text: homePageLink.text,
          props: {
            ...defaultButtonProps,
            ...homePageLink.props,
            to: fullPath,
          },
        });
      }
      if (route.children) {
        this.makeButtons(route.children, fullPath);
      }
    });
  }
}
export default toNative(HomePageButtons);
</script>

<style scoped></style>
