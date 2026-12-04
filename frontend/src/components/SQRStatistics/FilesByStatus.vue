<template>
  <div>
    <data-table
      :missing-file-cb="missingValueCb"
      :items="items"
      :headers="headers"
      :datatable-props="{ loading: isLoading }"
    >
      <template #table-footer>
        <td
          v-for="(value, key, index) in headers"
          :key="index"
          :style="{ borderTop: 'double', backgroundColor: 'lightgray' }"
        >
          {{ getFooterData(value) }}
        </td>
      </template>
    </data-table>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';
import DataTable from '../DataTable.vue';

@Component({
  name: 'FilesByStatus',
  components: { DataTable },
})
class FilesByStatus extends Vue {
  headers = [
    { text: 'List', value: 'list' },
    { text: 'WIP', value: 'WIP' },
    { text: 'Spare', value: 'Spare' },
    { text: 'Given', value: 'Given' },
    { text: 'GRAND', value: 'GRAND' },
  ];

  @Prop() items: any;
  @Prop() countByStatus!: { [key: string]: number };
  @Prop() isLoading!: boolean;

  missingValueCb() {
    return 0;
  }

  getFooterData({ value }: { value: string }) {
    if (value === 'list') return 'GRAND';
    return this.countByStatus[value] || 0;
  }
}
export default toNative(FilesByStatus);
</script>

<style scoped></style>
