<template>
  <v-menu
    :style="{
      maxWidth: '170px',
      width: `${Object.keys(itemRoles).length * 50}px`,
      height: '100%',
    }"
    :close-on-content-click="false"
  >
    <template #activator="{ props }">
      <div v-bind="props">
        <v-chip
          v-for="(role, index) in Object.keys(itemRoles)"
          :key="`${index}-${role}-chip`"
          size="small"
          >{{ getRoleDisplayValue(role) }}</v-chip
        >
      </div>
    </template>
    <v-list>
      <v-list-item v-for="(role, index) in roles" :key="index">
        <template #prepend>
          <v-switch
            :label="getRoleDisplayValue(role)"
            :model-value="itemRoles[role]"
            @update:model-value="handleChange($event, role)"
          />
        </template>
      </v-list-item>
    </v-list>
  </v-menu>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';
import _ from 'lodash';

@Component({
  name: 'InlineRolesEdit',
})
class InlineRolesEdit extends Vue {
  @Prop() item!: any;
  @Prop() roles!: string[];
  @Prop() value!: any;

  handleChange(e: any, role: string) {
    const { item } = this;

    //Object that is use in making of firebase path URL to save data in database.
    const path: any = {};
    path['itemPath'] = `${this.value}/${role}`;

    const updatedRoles = { ...item.roles };
    const addedRole = !!e;
    if (addedRole) {
      updatedRoles[role] = true;
    } else {
      delete updatedRoles[role];
    }
    this.$emit('save', item, path, addedRole === true ? addedRole : null, {
      itemPath: 'roles',
      newValue: updatedRoles,
    });
  }

  get itemRoles() {
    return this.item.roles || {};
  }

  getRoleDisplayValue(role: string) {
    return _.upperFirst(role);
  }
}
export default toNative(InlineRolesEdit);
</script>

<style scoped>
.v-menu__activator {
  height: 100%;
  width: 100%;
}
</style>
