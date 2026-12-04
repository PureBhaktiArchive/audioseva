<template>
  <div>
    <span class=".font-weight-medium">Spare by language:</span>
    <data-table
      :headers="headers"
      :items="statistics"
      :datatable-props="{ hideHeaders: true }"
    ></data-table>
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';
import DataTable from '../DataTable.vue';
import { mergeLanguageStatistics } from '@/utility';

@Component({
  name: 'SpareByLanguage',
  components: { DataTable },
})
class SpareByLanguage extends Vue {
  @Prop() spareByLanguage!: { [key: string]: number };

  headers = [{ value: 'language' }, { value: 'statistic' }];

  get statsArray() {
    return Object.entries(mergeLanguageStatistics(this.spareByLanguage));
  }

  get statistics() {
    return this.statsArray.map(([language, statistic]) => ({
      language,
      statistic,
    }));
  }
}
export default toNative(SpareByLanguage);
</script>

<style scoped></style>
