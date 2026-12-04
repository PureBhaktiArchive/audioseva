<template>
  <div class="pagination-controls">
    <v-select
      class="mt-0 pt-0"
      hide-details
      :style="{ width: '60px', flex: 'none' }"
      :items="[50, 100, 200]"
      :model-value="modelValue"
      @update:model-value="handlePageSizeChange"
    />
    <v-btn
      class="mx-2 my-1"
      :disabled="pagination.page === 1"
      @click="handlePreviousPage"
      >Previous</v-btn
    >
    <v-btn
      class="mr-0 mx-2 my-1"
      :disabled="pagination.page === lastPageNumber"
      @click="handleNextPage"
      >Next</v-btn
    >
  </div>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';

@Component({
  name: 'PaginationControls',
})
class PaginationControls extends Vue {
  @Prop() pagination!: { [key: string]: any };
  @Prop() lastPageNumber!: number;
  @Prop() modelValue!: number;

  handlePageSizeChange(e: any) {
    this.$emit('update:modelValue', e);
  }
  handlePreviousPage(e: any) {
    this.$emit('previous-page', e);
  }
  handleNextPage(e: any) {
    this.$emit('next-page', e);
  }
}
export default toNative(PaginationControls);
</script>

<style scoped>
.pagination-controls {
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

@media screen and (min-width: 415px) {
  .pagination-controls {
    justify-content: flex-end;
  }
}
</style>
