<template>
  <v-list-group :value="currentPath">
    <template #activator="{ props }">
      <v-list-item
        v-bind="props"
        :title="parentRoute.meta.activatorName"
        :prepend-icon="parentRoute.meta.menuIcon"
        :active-class="activeClass"
      />
    </template>

    <template
      v-for="(route, index) in parentRoute.children"
      :key="`${currentPath}-${index}-${route.path}`"
    >
      <menu-links
        v-if="route.meta?.activator"
        :parent-route="route"
        :base-path="`${currentPath}/${route.path.replace(/\/$/, '')}`"
        :active-class="activeClass"
      />
      <v-list-item
        v-else-if="route.meta?.menuItem"
        :to="`/${currentPath}${route.path ? `/${route.path}` : ''}`"
        :title="getMenuLink(route)"
        :active-class="activeClass"
        exact
      />
    </template>
  </v-list-group>
</template>

<script>
export default {
  name: 'MenuLinks',
  props: {
    parentRoute: {
      type: Object,
      required: true,
    },
    activeClass: {
      type: String,
      default: '',
    },
    basePath: {
      type: String,
      default: '',
    },
  },
  computed: {
    currentPath() {
      return this.basePath || this.parentRoute.path.replace(/\/$/, '');
    },
  },
  methods: {
    getMenuLink({ meta, path }) {
      if (meta?.menuLinkName) return meta.menuLinkName;
      return path === '' ? 'List' : `${path[0].toUpperCase()}${path.slice(1)}`;
    },
  },
};
</script>
