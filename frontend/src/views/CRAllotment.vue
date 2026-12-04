<template>
  <div>
    <h1>{{ $title }}</h1>
    <v-form v-if="submissionStatus != 'complete'" @submit.stop.prevent>
      <v-autocomplete
        v-model="allotment.assignee"
        :hint="assigneeHint"
        :items="assignees || []"
        :loading="assignees === null && !errors.getAssignees"
        item-title="name"
        item-value="id"
        label="Select an assignee"
        :error-messages="
          errors.getAssignees
            ? `Error getting assignees: ${errors.getAssignees}`
            : ''
        "
        persistent-hint
        return-object
        clearable
        density="compact"
      >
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
      </v-autocomplete>
      <v-row class="py-2">
        <!-- Language -->
        <v-col cols="12">
          <v-btn-toggle v-model="filter.languages" multiple>
            <v-btn
              v-for="language in languages"
              :key="language"
              variant="text"
              :value="language"
              >{{ language }}</v-btn
            >
          </v-btn-toggle>
        </v-col>

        <!-- List -->
        <v-col>
          <div v-if="errors.getLists" class="text-error">
            Error getting lists: {{ errors.getLists }}
          </div>
          <v-btn-toggle v-else-if="lists" v-model="filter.list">
            <v-btn
              v-for="list in lists"
              :key="list"
              variant="text"
              :value="list"
              >{{ list }}</v-btn
            >
          </v-btn-toggle>
          <p v-else>Loading lists…</p>
        </v-col>
      </v-row>
      <!-- Files -->
      <div v-if="errors.getSpareFiles" class="text-error">
        Error getting files: {{ errors.getSpareFiles }}
      </div>
      <template v-else-if="filter.list && filter.languages.length">
        <template v-if="files">
          <template v-if="files.length > 0">
            <template v-for="(file, index) in files" :key="file.name">
              <div>
                <v-divider
                  v-if="index > 0 && files[index - 1].date !== file.date"
                />
                <v-row align="center">
                  <v-col>
                    <v-checkbox
                      v-model="allotment.files"
                      :style="{ flex: 'none' }"
                      :value="file"
                      :loading="!files"
                      class="mr-2"
                    >
                      <template #label>
                        <code>{{ file.filename }}</code>
                      </template>
                    </v-checkbox>
                    <span
                      >{{ file.date || 'No date' }}
                      {{ file.language || 'No language' }}
                      {{ file.notes }}</span
                    >
                  </v-col>
                </v-row>
              </div>
            </template>
          </template>
          <p v-else>
            No spare files found for selected language in
            {{ filter.list }} list.
          </p>
        </template>
        <p v-else>Loading files…</p>
      </template>
      <p v-else-if="!errors.getLists">
        Choose list and language to select files.
      </p>
      <!-- Comment -->
      <v-textarea
        v-model="allotment.comment"
        variant="filled"
        label="Comment"
        rows="3"
      ></v-textarea>
      <!-- Buttons -->
      <div>
        <v-btn :loading="submissionStatus === 'inProgress'" @click="allot"
          >Allot</v-btn
        >
        <p v-if="errors.processAllotment" class="mb-0 d-inline text-error">
          Error submitting allotment: {{ errors.processAllotment }}
        </p>
      </div>
    </v-form>
    <v-alert v-else type="success" transition="scale-transition">
      <h4 class="alert-heading">Allotted successfully</h4>
      <p class="mb-0">
        <v-btn @click="reset">Make another allotment</v-btn>
      </p>
    </v-alert>
  </div>
</template>

<script lang="ts">
import { Component, mixins, Watch, toNative } from 'vue-facing-decorator';
import 'firebase/compat/functions';
import _ from 'lodash';

import ErrorMessages from '@/mixins/ErrorMessages';
import { initialAllotment, initialAllotmentFilter } from '@/utility';

@Component({
  name: 'CRAllotment',
  title: 'Content Reporting',
})
class CRAllotment extends mixins(ErrorMessages) {
  assignees: any = null;
  languages: string[] = ['English', 'Hindi', 'Bengali', 'None'];
  lists = null;
  files: any = null;
  filter = initialAllotmentFilter();
  allotment: any = initialAllotment();
  submissionStatus: string | null = null;

  async mounted() {
    this.filter.languages = this.languages;
    this.getAssignees();
    this.getLists();
  }

  async getAssignees() {
    const assignees = await this.$http.get(
      import.meta.env.VUE_APP_ASSIGNEES_URL
    );

    if (!assignees) return;

    this.assignees = assignees.data;
    if (this.$route.query.emailAddress) {
      this.allotment.assignee = this.assignees.find(
        (assignee: any) =>
          assignee.emailAddress === this.$route.query.emailAddress
      );
    }
  }

  async getLists() {
    const lists = await this.$http.jsonp(import.meta.env.VUE_APP_CR_LISTS_URL);

    if (!lists) return;
    this.lists = lists.data;
  }

  get assigneeHint() {
    const languages = _.get(this.allotment, 'assignee.languages', []);
    const hint = languages.join(', ');
    return hint ? `Languages: ${hint}` : '';
  }

  @Watch('allotment.assignee')
  handleAllotmentAssignee(newValue: any) {
    if (newValue === null) return;

    this.filter.languages = this.languages;
  }

  debouncedFilter = _.debounce(async function (this: any) {
    this.files = null;
    this.allotment.files = [];
    if (this.filter.list === null) return;

    const spareFiles = await this.$http.get(
      import.meta.env.VUE_APP_CR_FILES_URL,
      {
        params: this.filter,
      }
    );

    if (!spareFiles) return;
    this.files = spareFiles.data;
  }, 1000);

  @Watch('filter', { deep: true })
  handleFilter() {
    this.debouncedFilter();
  }

  async allot() {
    this.submissionStatus = 'inProgress';
    try {
      await this.$http.post(
        import.meta.env.VUE_APP_CR_ALLOT_URL,
        this.allotment
      );
      this.errors = {};
      this.submissionStatus = 'complete';
    } catch (error) {
      this.addErrorMessage('processAllotment')(error);
      this.submissionStatus = 'error';
    }
  }

  reset() {
    this.filter = initialAllotmentFilter();
    this.allotment = initialAllotment();
    this.submissionStatus = null;
  }
}
export default toNative(CRAllotment);
</script>

<style scoped>
:deep(.v-item-group) {
  flex-wrap: wrap;
}
</style>
