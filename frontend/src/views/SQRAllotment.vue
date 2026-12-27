/* * sri sri guru gauranga jayatah */
<template>
  <div>
    <h1>{{ pageTitle }}</h1>
    <v-form v-if="submissionStatus != 'complete'" @submit.stop.prevent>
      <assignee-selector
        v-model="allotment.assignee"
        :hint="
          allotment.assignee
            ? `Languages: ${allotment.assignee.languages.join(', ')}`
            : ''
        "
        :items="assignees || []"
        :loading="assignees === null && !errors.getAssignees"
        item-title="name"
        item-value="id"
        :error-messages="
          errors.getAssignees
            ? `Error getting assignees: ${errors.getAssignees}`
            : ''
        "
        return-object
      >
      </assignee-selector>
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
                <v-row>
                  <v-col
                    class="py-3"
                    :style="{
                      display: 'flex',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                    }"
                  >
                    <v-checkbox
                      v-model="allotment.files"
                      :style="{ flex: 'none' }"
                      :value="file"
                      :loading="!files"
                      class="mr-2"
                      density="compact"
                      hide-details
                    >
                      <template #label>
                        <code>{{ file.name }}</code>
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
      <h4 class="alert-heading">Allotted succesfully</h4>
      <p class="mb-0">
        <v-btn @click="reset">Make another allotment</v-btn>
      </p>
    </v-alert>
  </div>
</template>

<script>
import { getFunctions, httpsCallable } from 'firebase/functions';
import * as _ from 'lodash';

import { initialAllotment, initialAllotmentFilter } from '../utility';
import { ErrorMessagesOptions } from '../mixins/ErrorMessages';
import AssigneeSelector from '../components/AssigneeSelector';

export default {
  name: 'SQRAllotment',
  components: { AssigneeSelector },
  mixins: [ErrorMessagesOptions],
  title: 'SQR Allotment',
  data: () => ({
    assignees: null,
    languages: ['English', 'Hindi', 'Bengali', 'None'],
    lists: null,
    files: null,
    filter: {
      languages: [],
      list: null,
    },
    allotment: {
      assignee: null,
      files: [],
      comment: null,
    },
    submissionStatus: null,
  }),
  watch: {
    'allotment.assignee': function (newValue) {
      if (newValue == null) return;

      this.filter.languages = this.languages;
    },
    filter: {
      deep: true,
      handler: _.debounce(async function () {
        this.files = null;
        this.allotment.files = [];
        if (this.filter.list == null) return;

        const result = await httpsCallable(
          getFunctions(),
          'SQR-getSpareFiles'
        )(this.filter).catch(this.addErrorMessage('getSpareFiles'));
        if (!result) return;
        this.files = result.data;
      }, 1000),
    },
  },
  mounted: function () {
    // Getting assignees
    httpsCallable(
      getFunctions(),
      'User-getAssignees'
    )({
      phase: 'SQR',
    })
      .then((result) => {
        this.assignees = result.data;
        if (this.$route.query.emailAddress) {
          this.allotment.assignee = this.assignees.find(
            (assignee) =>
              assignee.emailAddress === this.$route.query.emailAddress
          );
        }
      })
      .catch(this.addErrorMessage('getAssignees'));

    // Getting lists
    httpsCallable(getFunctions(), 'SQR-getLists')()
      .then((result) => {
        this.lists = result.data;
      })
      .catch(this.addErrorMessage('getLists'));

    this.filter.languages = this.languages;
  },
  methods: {
    async allot() {
      this.submissionStatus = 'inProgress';
      const {
        assignee: { emailAddress, name },
        ...allotment
      } = this.allotment;
      try {
        await httpsCallable(
          getFunctions(),
          'SQR-processAllotment'
        )({
          ...allotment,
          assignee: { emailAddress, name },
        });
        this.errors = {};
        this.submissionStatus = 'complete';
      } catch (error) {
        this.addErrorMessage('processAllotment')(error);
        // alert(error.message);
        this.submissionStatus = 'error';
      }
    },
    reset() {
      this.filter = initialAllotmentFilter();
      this.allotment = initialAllotment();
      this.submissionStatus = null;
    },
  },
};
</script>

<style scoped>
#files pre {
  background-color: #f9f2f4;
  color: #c7254e;
}

:deep(.v-item-group) {
  flex-wrap: wrap;
}
</style>
