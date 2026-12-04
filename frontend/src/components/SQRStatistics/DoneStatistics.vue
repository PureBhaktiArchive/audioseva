<template>
  <div>
    <span class=".font-weight-medium">Done statistics:</span>
    <data-table
      :datatable-props="{ hideHeaders: true }"
      :items="statistics"
      :headers="headers"
    ></data-table>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';
import DataTable from '../DataTable.vue';
import { mergeDoneStatistics } from '@/utility';

@Component({
  name: 'DoneStatistics',
  components: { DataTable },
})
class DoneStatistics extends Vue {
  @Prop() doneStatistics!: { [key: string]: number };

  get statsArray() {
    return Object.entries(mergeDoneStatistics(this.doneStatistics));
  }

  headers = [{ value: 'doneText' }, { value: 'statistic' }];

  get statistics() {
    return this.statsArray.map(([date, statistic]) => ({
      doneText: this.getDoneText(date),
      statistic,
    }));
  }

  getDoneText(date: string) {
    return `Done ${date === 'today' ? 'today' : `on ${date}`}`;
  }
}
export default toNative(DoneStatistics);
</script>

<style scoped></style>
