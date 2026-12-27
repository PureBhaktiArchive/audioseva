<template>
  <v-expansion-panels class="pt-3" flat variant="accordion">
    <v-expansion-panel>
      <v-expansion-panel-title class="pl-0" hide-actions>
        <template #default="{ expanded }">
          <span class="d-inline-flex align-center">
            Guidelines
            <v-icon
              :icon="expanded ? '$collapse' : '$expand'"
              size="small"
              class="ml-2"
            />
          </span>
        </template>
      </v-expansion-panel-title>
      <v-expansion-panel-text>
        <slot></slot>
      </v-expansion-panel-text>
    </v-expansion-panel>
  </v-expansion-panels>
</template>

<script lang="ts">
import { Component, Vue, toNative } from 'vue-facing-decorator';

@Component({
  name: 'Guidelines',
})
class GuideLines extends Vue {}
export default toNative(GuideLines);
</script>

<style scoped></style>
