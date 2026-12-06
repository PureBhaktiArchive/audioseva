<template>
  <div>
    <template v-for="(chunk, index) in item.chunks" :key="index">
      <v-row class="wrap pb-1">
        <v-col v-bind="layout.link">
          <a :href="'/download/' + chunk.fileName" class="mr-2">
            {{ chunk.fileName }}</a
          >
          <restored-chip :is-restored="item.isRestored"></restored-chip>
        </v-col>
        <v-col v-bind="layout.duration">
          <span
            >{{ formatDurationUtc(chunk.beginning, 'HH:mm:ss') }}&ndash;{{
              formatDurationUtc(chunk.ending, 'HH:mm:ss')
            }}</span
          >
        </v-col>
        <v-col v-bind="layout.unwantedParts">
          <div :style="{ whiteSpace: 'pre-wrap' }">
            {{ chunk.unwantedParts }}
          </div>
        </v-col>
      </v-row>
      <v-divider class="mt-2 mb-2"></v-divider>
      <div
        v-if="item.chunks.length !== Number(index) + 1"
        :style="{ fontSize: '2em', fontWeight: 'bold' }"
      >
        +
      </div>
    </template>
  </div>
</template>

<script lang="ts">
import { Component, Prop, mixins, toNative } from 'vue-facing-decorator';
import FormatTime from '@/mixins/FormatTime';
import RestoredChip from '@/components/TE/RestoredChip.vue';

@Component({
  name: 'TaskDefinition',
  components: { RestoredChip },
})
class TaskDefinition extends mixins(FormatTime) {
  @Prop() item!: any;
  @Prop({
    default: () => ({
      link: {
        cols: '4',
        sm: '2',
        md: '2',
        xl: '1',
      },
      duration: {
        cols: '8',
        sm: '4',
        md: '2',
        xl: '1',
      },
      unwantedParts: {
        cols: '12',
        md: '8',
        xl: '9',
      },
    }),
  })
  layout!: { [key: string]: any };
}
export default toNative(TaskDefinition);
</script>

<style scoped></style>
