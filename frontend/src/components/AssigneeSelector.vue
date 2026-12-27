<template>
  <v-autocomplete
    label="Select an assignee"
    clearable
    density="compact"
    persistent-hint
    v-bind="$attrs"
    :loading="loading"
  >
    <template #selection="{ item }">
      <slot name="selection" v-bind="{ item }">
        {{ getSelectionTitle(item) }}
      </slot>
    </template>
    <template #item="{ props, item }">
      <v-list-item v-bind="props">
        <v-list-item-title>
          {{ typeof item.raw === 'object' ? item.raw.name : item.raw }}
        </v-list-item-title>
        <v-list-item-subtitle v-if="item.raw?.emailAddress">
          {{ item.raw.emailAddress }}
        </v-list-item-subtitle>
      </v-list-item>
    </template>
    <template #message="{ message }">
      <slot name="message">{{ message }}</slot>
    </template>
    <template #no-data>
      <div v-if="loading" class="pa-2">Loading Assignees</div>
      <div v-else class="pa-2">No data available</div>
    </template>
  </v-autocomplete>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';

@Component({
  name: 'AssigneeSelector',
})
class AssigneeSelector extends Vue {
  @Prop({ default: false }) loading!: boolean;

  getSelectionTitle(item: unknown) {
    const { name, title } = (item ?? {}) as {
      name?: string;
      title?: string;
    };
    return name ?? title ?? '';
  }
}
export default toNative(AssigneeSelector);
</script>

<style scoped></style>
