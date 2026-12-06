<template>
  <div>
    <header>
      <h1>{{ pageTitle }}</h1>
    </header>
    <v-row align="end">
      <v-col><v-btn class="ml-0" to="allot">Allot</v-btn></v-col>
      <v-col>
        <pagination-controls
          v-model="pagination.itemsPerPage"
          :pagination="pagination"
          :last-page-number="lastPageNumber"
          @update:model-value="handlePageSizeChange"
          @previous-page="handlePreviousPage"
          @next-page="handleNextPage"
        >
        </pagination-controls>
      </v-col>
    </v-row>
    <data-table
      v-model:page="pagination.page"
      v-model:items-per-page="pagination.itemsPerPage"
      :headers="headers"
      :items="items"
      :table-row-style="getTaskStyle"
      :classes="classes"
      v-bind="datatableProps"
      @click:row="onRowClicked"
    >
      <!-- eslint-disable vue/no-parsing-error -->
      <template #[keyColumnSlot]="{ item }">
        <router-link :to="getTaskLink(item)" @click.stop>
          {{ item['.key'] }}
        </router-link>
      </template>
      <template #timestampGiven="{ item, value }">
        <date-given :item="item" :value="value"></date-given>
      </template>
      <template #assignee="{ item, value }">
        <assignee :item="item" :value="value"></assignee>
      </template>
      <template #output="{ item, value }">
        <task-output :item="item" :value="value"></task-output>
      </template>
      <template #resolution="{ item, value }">
        <resolution :item="item" :value="value"></resolution>
      </template>
      <template #table-no-data>
        <div class="no-results">
          <div v-if="!datatableProps.loading">No records available</div>
        </div>
      </template>
      <template #table-no-results>
        <div class="no-results">
          <div v-if="!datatableProps.loading">No records available</div>
        </div>
      </template>
    </data-table>
    <pagination-controls
      v-model="pagination.itemsPerPage"
      :pagination="pagination"
      :last-page-number="lastPageNumber"
      @update:model-value="handlePageSizeChange"
      @previous-page="handlePreviousPage"
      @next-page="handleNextPage"
    >
    </pagination-controls>
  </div>
</template>

<script lang="ts">
import { Component, mixins, toNative } from 'vue-facing-decorator';
import '@/styles/subtext.css';
import _ from 'lodash';
import DataTable from '@/components/DataTable.vue';
import PaginationControls from '@/components/TE/PaginationControls.vue';
import TaskDefinition from '@/components/TE/TaskDefinition.vue';
import TaskOutput from '@/components/TE/Output.vue';
import Resolution from '@/components/TE/Resolution.vue';
import DateGiven from '@/components/DataTable/TimestampGiven.vue';
import Assignee from '@/components/Assignee.vue';
import TaskMixin from '@/components/TE/TaskMixin';
import {
  endAt,
  getDatabase,
  limitToLast,
  orderByKey,
  query,
  ref,
} from 'firebase/database';
import { type Query } from 'firebase/database';

@Component({
  name: 'Tasks',
  components: {
    TaskOutput,
    PaginationControls,
    TaskDefinition,
    DataTable,
    DateGiven,
    Resolution,
    Assignee,
  },
  options: {
    // The `title` option is consumed by the global page-title mixin.
    title: 'Track Editing Tasks',
  },
})
class Tasks extends mixins(TaskMixin) {
  keyColumnSlot = '.key';

  headers = [
    { text: 'Task ID', value: '.key', sortable: false },
    { text: 'Status', value: 'status', sortable: false },
    { text: 'Date Given', value: 'timestampGiven', sortable: false },
    { text: 'Assignee', value: 'assignee', sortable: false },
    { text: 'Output', value: 'output', sortable: false },
    { text: 'Resolution', value: 'resolution', sortable: false },
  ];

  pagination = {
    page: 1,
    itemsPerPage: 50,
  };

  datatableProps = {
    hideDefaultFooter: true,
    loading: true,
  };
  currentPage: any[] = [];
  pages: any = {};
  lastPageNumber: number = 0;
  flattenedPages: any[] = [];

  itemsKey = 'flattenedPages';
  itemComparePath = '.key';

  classes = {
    '.key': {
      'font-weight-bold': true,
      'text-no-wrap': true,
    },
  };

  mounted() {
    this.loadNewPage(1);
  }

  onRowClicked(item: any) {
    this.$router.push(`/te/tasks/${item['.key']}`);
  }

  private paginationHandler() {
    const entries = [...this.currentPage];
    const isLastPage = entries.length < this.pagination.itemsPerPage;
    const id = !isLastPage ? entries.splice(0, 1)[0]['.key'] : '__lastPage__';
    if (isLastPage) {
      this.lastPageNumber = this.pagination.page;
    }
    const reversedEntries = entries.reverse();
    this.pages[id] = reversedEntries;
    this.datatableProps.loading = false;
    this.flattenedPages = [...this.flattenedPages, ...reversedEntries];
  }

  handlePageSizeChange() {
    this.pagination.page = 1;
    this.pages = {};
    this.lastPageNumber = 0;
    this.currentPage = [];
    this.flattenedPages = [];
    this.loadNewPage(1);
  }

  handlePreviousPage() {
    const currentPage = _.get(this.pagination, 'page', 1);
    if (currentPage < 2) return;
    this.pagination.page -= 1;
  }

  handleNextPage() {
    const nextPage = _.get(this.pagination, 'page', 0) + 1;
    const pageKeys = Object.keys(this.pages);
    this.datatableProps.loading = true;
    if (!pageKeys[nextPage - 1]) {
      this.loadNewPage(nextPage);
    } else {
      this.pagination.page = nextPage;
      this.datatableProps.loading = false;
    }
  }

  async loadNewPage(page: number) {
    let taskQuery: Query = query(ref(getDatabase(), '/TE/tasks'), orderByKey());
    const pageKeys = Object.keys(this.pages);
    if (pageKeys.length > 0) {
      taskQuery = query(taskQuery, endAt(_.last(pageKeys) ?? ''));
    }
    this.datatableProps.loading = true;
    await this.$rtdbBind(
      'currentPage',
      query(taskQuery, limitToLast(this.pagination.itemsPerPage + 1))
    );
    this.pagination.page = page;
    this.paginationHandler();
  }

  get items() {
    return this.flattenedPages;
  }
}
export default toNative(Tasks);
</script>

<style scoped>
:deep(th:nth-child(n + 4):nth-child(-n + 6)) {
  padding: 0 6px;
}

:deep(td:nth-child(n + 4):nth-child(-n + 6)) {
  padding: 0 6px;
}
.no-results {
  display: flex;
  justify-content: center;
  align-items: center;
}
</style>
