<template>
  <div>
    <div v-if="state === State.LOADING">
      <v-progress-circular indeterminate></v-progress-circular>
    </div>
    <div v-else-if="state === State.ERROR">
      <v-alert color="warning">
        This task is not available to you. Please contact your coordinator.
      </v-alert>
    </div>
    <v-alert
      v-else-if="!Object.keys(task).length || task['.value'] === null"
      type="warning"
    >
      The task {{ $route.params.taskId }} does not exist in the database.
    </v-alert>
    <div v-else>
      <div>
        <h1>
          Track Editing Task <br />
          {{ $route.params.taskId }} =
        </h1>
      </div>
      <article>
        <task-definition :item="task"></task-definition>
        <div class="status-row">
          <h3>Status:</h3>
          <v-chip :style="getTaskStyle(task)" class="ml-1">
            {{ task.status }}
          </v-chip>
        </div>
      </article>
      <article>
        <h3>History</h3>
        <v-timeline density="compact" truncate-line="end" class="task-history">
          <v-timeline-item
            v-if="task.assignee"
            icon="fas fa-paper-plane"
            dot-color="primary"
            icon-color="white"
            fill-dot
          >
            <v-row justify="space-between" class="history-row">
              <v-col cols="12" sm="9">
                <div class="allotted-row">
                  <p class="mb-0 allotted-text">
                    Allotted to {{ task.assignee.name }} ({{
                      task.assignee.emailAddress
                    }})
                  </p>
                  <v-btn
                    v-if="$can('cancel', $subjects.TE.task)"
                    class="allotted-cancel"
                    color="error"
                    size="small"
                    @click="onCancelClick"
                    >Cancel</v-btn
                  >
                </div>
              </v-col>
              <v-col
                v-if="task.timestampGiven"
                cols="12"
                sm="3"
                class="history-date text-sm-right text-left"
              >
                {{ formatTimestamp(task.timestampGiven) }}
              </v-col>
            </v-row>
          </v-timeline-item>
          <template
            v-for="(version, key, index) in task.versions"
            :key="`version-${key}`"
          >
            <v-timeline-item
              :icon="$icons.upload"
              dot-color="primary"
              icon-color="white"
              fill-dot
            >
              <v-row justify="space-between" class="history-row">
                <v-col cols="12" sm="9">
                  <p class="mb-0">
                    <version-download-link
                      :version-id="key"
                      :task-id="$route.params.taskId"
                    >
                      <span>Version {{ Number(index) + 1 }}</span>
                    </version-download-link>
                    uploaded
                    <template v-if="version.author">
                      by {{ version.author.name }}
                    </template>
                  </p>
                </v-col>
                <v-col
                  v-if="version.timestamp"
                  cols="12"
                  sm="3"
                  class="history-date text-sm-right text-left"
                  >{{ formatTimestamp(version.timestamp) }}</v-col
                >
              </v-row>
            </v-timeline-item>
            <v-timeline-item
              v-if="version.resolution"
              :dot-color="version.resolution.isApproved ? 'green' : 'red'"
              :icon="version.resolution.isApproved ? $icons.check : $icons.undo"
              icon-color="white"
              fill-dot
            >
              <v-row justify="space-between" class="history-row">
                <v-col
                  cols="12"
                  sm="9"
                  :style="{ display: 'flex', alignItems: 'center' }"
                >
                  <div :style="{ width: '100%' }">
                    <template v-if="version.resolution.isApproved">
                      Approved by {{ getAuthor(version) }}
                    </template>
                    <template v-else>
                      Disapproved by {{ getAuthor(version) }}:
                      <span v-if="version.resolution.feedback" class="mb-0">
                        {{ version.resolution.feedback }}
                      </span>
                    </template>
                  </div>
                </v-col>
                <v-col
                  v-if="version.resolution.timestamp"
                  class="history-date text-sm-right text-left"
                  cols="12"
                  sm="3"
                >
                  <p class="mb-0">
                    {{ formatTimestamp(version.resolution.timestamp) }}
                  </p>
                </v-col>
              </v-row>
            </v-timeline-item>
            <v-timeline-item
              v-else-if="
                index === versionsCount - 1 &&
                task.status === 'WIP' &&
                $can('resolve', $subjects.TE.task)
              "
              :key="`resolution-${key}`"
            >
              <template #icon>
                <v-avatar>
                  <img
                    :src="currentUser.photoURL || undefined"
                    alt="user avatar"
                  />
                </v-avatar>
              </template>
              <v-form ref="form">
                <v-textarea
                  v-model="form.feedback"
                  variant="outlined"
                  :rules="rules"
                  label="Feed back"
                ></v-textarea>
                <div :style="{ display: 'flex' }">
                  <v-menu
                    v-model="approveConfirmation"
                    location="end"
                    min-width="200"
                  >
                    <template #activator="{ props }">
                      <v-btn v-bind="props" color="success">Approve</v-btn>
                    </template>
                    <v-card>
                      <v-list>
                        <v-list-item>
                          <v-list-item-title :style="{ whiteSpace: 'normal' }">
                            When you click Approve below, the file will be
                            marked as final.
                          </v-list-item-title>
                        </v-list-item>
                      </v-list>
                      <v-card-actions>
                        <v-spacer></v-spacer>
                        <v-btn
                          variant="text"
                          @click="approveConfirmation = false"
                        >
                          Cancel
                        </v-btn>
                        <v-btn
                          color="success"
                          @click="handleSubmitForm(true, key)"
                        >
                          Approve
                        </v-btn>
                      </v-card-actions>
                    </v-card>
                  </v-menu>
                  <v-menu
                    v-model="disapproveConfirmation"
                    location="end"
                    min-width="200"
                  >
                    <template #activator="{ props }">
                      <v-btn v-bind="props" class="ml-2" color="error">
                        Disapprove
                      </v-btn>
                    </template>
                    <v-card>
                      <v-list>
                        <v-list-item>
                          <v-list-item-title :style="{ whiteSpace: 'normal' }">
                            When you click Disapprove below, another version
                            will be requested from Track Editor.
                          </v-list-item-title>
                        </v-list-item>
                      </v-list>
                      <v-card-actions>
                        <v-spacer></v-spacer>
                        <v-btn
                          variant="text"
                          @click="disapproveConfirmation = false"
                        >
                          Cancel
                        </v-btn>
                        <v-btn
                          color="error"
                          @click="handleSubmitForm(false, key)"
                        >
                          Disapprove
                        </v-btn>
                      </v-card-actions>
                    </v-card>
                  </v-menu>
                </div>
              </v-form>
            </v-timeline-item>
          </template>
        </v-timeline>
      </article>
      <v-btn v-if="$can('upload', $subjects.TE.task)" to="/te/upload">
        Upload
      </v-btn>
    </div>
  </div>
</template>

<script lang="ts">
import { Component, mixins, Watch, toNative } from 'vue-facing-decorator';
import { type User } from 'firebase/auth';
import { getDatabase, ref, serverTimestamp, update } from 'firebase/database';
import { getFunctions, httpsCallable } from 'firebase/functions';
import _ from 'lodash';
import { store } from '@/store';
import TaskDefinition from '@/components/TE/TaskDefinition.vue';
import TaskMixin from '@/components/TE/TaskMixin';
import FormatTime from '@/mixins/FormatTime';
import VersionDownloadLink from '@/components/TE/VersionDownloadLink.vue';

enum State {
  LOADING = 0,
  ERROR = 1,
  LOADED = 2,
}

@Component({
  name: 'Task',
  components: { TaskDefinition, VersionDownloadLink },
  options: {
    // The `title` option is consumed by the global page-title mixin.
    title: ({ $route }: any) => `Track Editing Task ${$route.params.taskId}`,
  },
})
class Task extends mixins(TaskMixin, FormatTime) {
  task: any = {};
  State = State;
  state: State = State.LOADING;
  form = {
    isApproved: false,
    feedback: '',
  };
  rules: any[] = [];
  approveConfirmation = false;
  disapproveConfirmation = false;

  // NOTE: `mapState` must not be passed via the `@Component({ computed })`
  // option: vue-facing-decorator replaces the whole `computed` section with
  // it, silently dropping every class getter (`versionsCount`, `fieldRules`).
  get currentUser(): User {
    return (store.state as any).user.currentUser as User;
  }

  async mounted() {
    this.getTask();
  }

  async getTask() {
    try {
      await this.$rtdbBind(
        'task',
        ref(getDatabase(), `/TE/tasks/${this.$route.params.taskId}`)
      );
      this.state = State.LOADED;
    } catch (_e) {
      this.state = State.ERROR;
    }
  }

  async onCancelClick() {
    try {
      await httpsCallable(
        getFunctions(),
        'TE-cancelAllotment'
      )({
        taskId: this.task['.key'],
      });
      this.task = _.merge({}, this.task, this.cancelData());
    } catch (e) {
      console.error(e);
    }
  }

  @Watch('form.feedback')
  resetRules() {
    this.rules = [];
  }

  activateRules() {
    this.rules = this.fieldRules;
  }

  async handleSubmitForm(isApproved = false, versionKey: string | number) {
    this.form.isApproved = isApproved;
    if (isApproved) {
      this.resetRules();
    } else {
      this.activateRules();
    }
    this.$nextTick(async () => {
      // VForm.validate() is asynchronous in Vuetify 3+.
      const { valid } = await (this.$refs as any).form[0].validate();
      if (valid) {
        const versionToUpdate = `/TE/tasks/${
          this.$route.params.taskId as string
        }/versions/${versionKey}/resolution`;
        await update(ref(getDatabase(), versionToUpdate), {
          ...this.form,
          author: {
            uid: this.currentUser.uid,
            name: this.currentUser.displayName,
            emailAddress: this.currentUser.email,
          },
          timestamp: serverTimestamp(),
        });
      }
    });
  }

  getAuthor(version: any) {
    return _.get(version, 'resolution.author.name', '');
  }

  get fieldRules() {
    return this.form.isApproved ? [] : [(v: string) => !!v || 'Required'];
  }

  get versionsCount() {
    return this.getVersionsCount(this.task);
  }

  @Watch('form.feedback')
  handleFeedback(newValue: string) {
    if (!newValue) {
      (this.$refs as any).form[0].resetValidation();
    }
  }
}
export default toNative(Task);
</script>

<style scoped>
.status-row {
  display: flex;
  align-items: center;
}

.status-row h3 {
  margin-top: 0;
  margin-bottom: 0;
}

.allotted-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.allotted-text {
  flex: 1 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
}

.allotted-cancel {
  flex: 0 0 auto;
}

.task-history {
  max-width: 825px;
  row-gap: 8px;
}

.task-history :deep(.v-timeline-item__body) {
  width: 100%;
  justify-self: stretch;
  min-width: 0;
}

.task-history :deep(.v-timeline-item:first-child > .v-timeline-item__body),
.task-history :deep(.v-timeline-item:first-child > .v-timeline-divider) {
  padding-block-start: 0;
}

.history-row p {
  margin-top: 0;
  margin-bottom: 0;
}

.history-date {
  white-space: nowrap;
}
</style>
