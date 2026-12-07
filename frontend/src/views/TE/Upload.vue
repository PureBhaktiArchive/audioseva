<template>
  <div>
    <h2>{{ pageTitle }}</h2>
    <div>
      <label
        class="upload-dropzone"
        :class="{ 'upload-dropzone--active': isDragging }"
        @dragover.prevent="isDragging = true"
        @dragleave.prevent="isDragging = false"
        @drop.prevent="handleDrop"
      >
        <input
          class="upload-dropzone__input"
          type="file"
          accept=".mp3,.flac,audio/mpeg,audio/flac"
          multiple
          @change="handleFilesSelected"
        />
        <span>
          Drop files here to upload or click here to pick the files from your
          computer.
        </span>
      </label>
    </div>
    <div>
      <div
        :style="{ alignItems: 'center', justifyContent: 'space-between' }"
        class="d-flex pa-2"
      >
        <span v-if="totalUploadCount" class="pl-2">
          Uploading
          {{ `${totalUploadCount} item${totalUploadCount > 1 ? 's' : ''}` }} |
          {{ getTotalUploadTime() }}
        </span>
        <div
          :style="{
            justifyContent: 'flex-end',
            display: 'flex',
            width: '100%',
          }"
          class="pl-2"
        >
          <v-btn v-if="completedCount" @click="clearCompletedFiles">
            Clear completed
          </v-btn>
          <v-btn v-if="totalUploadCount" class="ml-2" @click="cancelAllFiles"
            >Cancel all</v-btn
          >
        </div>
      </div>
      <v-divider v-if="files.size"></v-divider>
      <v-list v-if="files.size" lines="two">
        <template
          v-for="[file, status] in getFiles()"
          :key="`${file.name}-${file.lastModified}-${file.size}`"
        >
          <v-list-item :title="file.name">
            <template #subtitle>
              <span v-if="status.error" class="text-error">
                {{ status.error }}
              </span>
              <span v-else-if="status.retrying"> Retrying upload </span>
              <span v-else-if="status.state === 'queued'"> Queued </span>
            </template>

            <template #append>
              <v-btn v-if="status.error" @click="deleteFile(file)">
                remove
              </v-btn>
              <div v-else>
                <v-progress-circular
                  v-if="status.state === 'uploading'"
                  :model-value="status.progress"
                  color="green"
                  :style="{ marginRight: '16px' }"
                />
                <v-btn
                  v-if="
                    status.state === 'uploading' || status.state === 'queued'
                  "
                  @click="cancelFile(status, file)"
                >
                  Cancel
                </v-btn>
                <v-icon
                  v-if="status.state === 'completed'"
                  icon="fas fa-check-circle"
                  color="green"
                />
              </div>
            </template>
          </v-list-item>
          <v-divider></v-divider>
        </template>
      </v-list>
    </div>
  </div>
</template>

<script lang="ts">
import { Component, mixins, toNative } from 'vue-facing-decorator';
import * as Spark from 'spark-md5';
import _ from 'lodash';
import moment from 'moment';
import Promise from 'bluebird';
import { type User } from 'firebase/auth';
import { get, getDatabase, ref } from 'firebase/database';
import {
  getMetadata,
  ref as storageRef,
  uploadBytesResumable,
  type FirebaseStorage,
  type UploadTask,
} from 'firebase/storage';
import Pqueue from 'p-queue';
import BaseTaskMixin from '@/components/TE/BaseTaskMixin';
import { getFirebaseStorage } from '@/firebase';
import { store } from '@/store';
import { getTaskId, getProjectDomain } from '@/utility';

Promise.config({ cancellation: true });

const PQueueConstructor =
  (Pqueue as unknown as { default?: typeof Pqueue }).default ?? Pqueue;

interface IFileStatus {
  progress?: number;
  uploadTask?: UploadTask;
  error?: string;
  uploadStartedAt?: Date;
  uploadRemainingTime?: number;
  downloadUrl?: string;
  state?: 'uploading' | 'completed' | 'queued';
  canceled?: boolean;
  timestamp?: number;
  retrying?: boolean;
  retryTimer?: Promise<any>;
  retryDuration?: number;
  retryAttempts?: number;
}

@Component({
  name: 'Upload',
  options: {
    // The `title` option is consumed by the global page-title mixin.
    title: 'Track Editing Upload',
  },
})
class Upload extends mixins(BaseTaskMixin) {
  user: any = null;
  files: Map<File, IFileStatus> = new Map();
  totalUploadCount: number = 0;
  completedCount = 0;
  uploadsBucket: FirebaseStorage = getFirebaseStorage(
    `te.uploads.${getProjectDomain()}`
  );
  pQueue = new PQueueConstructor({ concurrency: 3 });
  maxRetryAttempts = 5;

  isDragging = false;

  // NOTE: `mapState` must not be passed via the `@Component({ computed })`
  // option: vue-facing-decorator replaces the whole `computed` section with
  // it, silently dropping every class getter.
  get currentUser(): User {
    return (store.state as any).user.currentUser as User;
  }

  getFile(file: File): IFileStatus {
    return this.files.get(file) || {};
  }

  getFiles() {
    return Array.from(this.files);
  }

  deleteFile(file: File) {
    this.files.delete(file);
    this.$forceUpdate();
  }

  updateFileStatus(file: File, path: any, value: any) {
    this.updateFileFields(file, { [path]: value });
  }

  updateFileFields(file: File, obj: IFileStatus) {
    const selectedFile = this.getFile(file);
    const newFile = { ...selectedFile, ...obj };
    if (selectedFile.state !== newFile.state) {
      newFile.timestamp = new Date().valueOf();
    }
    this.files.set(file, newFile);
    this.$forceUpdate();
  }

  cancelFile(
    { uploadTask, retrying, retryTimer, state }: IFileStatus = {},
    file: File
  ) {
    this.updateFileFields(file, { canceled: true });
    if (retrying || state === 'queued') {
      retryTimer && retryTimer.cancel();
      this.emitFileError(file, 'Canceled upload');
      return;
    }
    uploadTask && uploadTask.cancel();
  }

  cancelAllFiles() {
    this.files.forEach((status, file) => {
      this.cancelFile(status, file);
    });
  }

  clearCompletedFiles() {
    for (let [file, status] of this.files) {
      if (status.state === 'completed') {
        this.files.delete(file);
      }
    }
    this.completedCount = 0;
  }

  async handleFile(file: File, timestamp: number) {
    const taskId = getTaskId(file.name);
    if (taskId) {
      this.pQueue
        .add(() =>
          this.uploadFile(
            `${this.currentUser.uid}/${timestamp}/${taskId}.${file.name
              .split('.')
              .pop()}`,
            file
          )
        )
        .catch((e) => {
          this.emitFileError(file, e.message);
        });
    }
  }

  getFileHash(file: File) {
    return new Promise((resolve) => {
      const fileReader = new FileReader();
      fileReader.onload = function (event: any) {
        const spark = new Spark.ArrayBuffer();
        spark.append(event.target.result);
        resolve(btoa(spark.end(true)));
      };
      fileReader.readAsArrayBuffer(file);
    });
  }

  async validateFile(file: File) {
    const taskId = getTaskId(file.name);

    if (!taskId) throw new Error('The file name is not a correct task ID');

    if (!file.type.startsWith('audio/'))
      throw new Error('File is not an audio file.');

    if (
      !file.name
        .toUpperCase()
        .endsWith(taskId.startsWith('DIGI') ? '.MP3' : '.FLAC')
    )
      throw new Error(
        `File type must be ${taskId.startsWith('DIGI') ? 'MP3' : 'FLAC'}`
      );

    const taskSnapshot = await get(
      ref(getDatabase(), `/TE/tasks/${taskId}`)
    ).catch(() => 'error');
    if (typeof taskSnapshot === 'string') {
      throw new Error(
        `The task ${taskId} does not exist or is not assigned to you.`
      );
    }
    const task = taskSnapshot.val();
    if (!task) {
      throw new Error(`The task ${taskId} does not exist.`);
    }
    if (task.status === 'Done') {
      throw new Error(
        `The task ${taskId} is marked as Done. Uploads are not allowed.`
      );
    }
    if (!task.versions) return;
    const lastVersionResolutionTimestamp = _.get(
      this.getLastVersion(task),
      'resolution.timestamp'
    );
    if (
      lastVersionResolutionTimestamp &&
      lastVersionResolutionTimestamp > file.lastModified
    ) {
      throw new Error('File is older than the latest feedback on the task.');
    }
    const fileHash = await this.getFileHash(file);
    const versions = Object.values<any>(task.versions);
    for (const i in versions) {
      const version = versions[i];
      // The version may be fake (without `uploadPath`)
      if (!version.uploadPath) continue;
      const fileReference = storageRef(this.uploadsBucket, version.uploadPath);
      const metadata = await getMetadata(fileReference).catch(() => null);
      if (!metadata) continue;
      if (fileHash === metadata.md5Hash) {
        throw new Error(
          `You had uploaded the same file earlier. Version: ${
            parseInt(i) + 1
          } on ${moment(version.timestamp).local().format('LLL')}`
        );
      }
    }
  }

  filesAdded(selectedFiles: File[] | FileList) {
    const timestamp = new Date().valueOf();
    let files = Array.isArray(selectedFiles)
      ? [...selectedFiles]
      : Object.values(selectedFiles);
    for (const file of files) {
      this.updateFileFields(file, {
        state: 'queued',
      });
      this.validateFile(file)
        .then(() => this.handleFile(file, timestamp))
        .catch((e) => this.emitFileError(file, e.message));
    }
  }

  handleFilesSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) this.filesAdded(input.files);
    input.value = '';
  }

  handleDrop(event: DragEvent) {
    this.isDragging = false;
    if (event.dataTransfer?.files.length) {
      this.filesAdded(event.dataTransfer.files);
    }
  }

  emitFileError(file: File, message: string) {
    this.updateFileFields(file, { error: message });
  }

  getTotalUploadTime() {
    let totalUploadTime = 0;
    this.files.forEach(({ uploadRemainingTime: uploadTime = 0 }) => {
      totalUploadTime += uploadTime === Infinity ? 0 : uploadTime;
    });
    return totalUploadTime < 60
      ? 'Less than a minute left'
      : moment.duration(totalUploadTime, 'seconds').humanize();
  }

  backOff(delay: number) {
    return new Promise((resolve, reject, onCancel) => {
      const timer = setTimeout(resolve, delay);
      onCancel &&
        onCancel(() => {
          clearTimeout(timer);
        });
    });
  }

  uploadFile(path: string, file: File) {
    return new Promise((resolve, reject) => {
      const status = this.getFile(file);
      if (status.canceled || !Object.keys(status).length) {
        resolve();
        return;
      }
      if (!status.retrying) {
        this.totalUploadCount += 1;
      }
      const uploadTask = uploadBytesResumable(
        storageRef(this.uploadsBucket, path),
        file
      );
      this.updateFileFields(file, {
        state: 'uploading',
        uploadTask: uploadTask,
        uploadStartedAt: new Date(),
        retrying: false,
      });
      uploadTask.on(
        'state_changed',
        ({ bytesTransferred, totalBytes }: any) => {
          const { uploadStartedAt } = this.getFile(file);
          const startedAt = uploadStartedAt ? uploadStartedAt.getTime() : 0;
          const secondsElapsed = (new Date().getTime() - startedAt) / 1000;
          const bytesPerSecond = secondsElapsed
            ? bytesTransferred / secondsElapsed
            : 0;
          const remainingBytes = totalBytes - bytesTransferred;
          const progress = (bytesTransferred / totalBytes) * 100;
          this.updateFileFields(file, {
            progress: Math.round(progress),
            uploadRemainingTime: secondsElapsed
              ? remainingBytes / bytesPerSecond
              : 0,
          });
        },
        async (error: any) => {
          if (error.code === 'storage/retry-limit-exceeded') {
            const { retryAttempts = 0, retryDuration = 1000 } =
              this.getFile(file);
            if (retryAttempts < this.maxRetryAttempts) {
              const retry = this.backOff(retryDuration);
              this.updateFileFields(file, {
                retryAttempts: retryAttempts + 1,
                retryDuration: retryDuration * 2,
                retryTimer: retry,
                retrying: true,
              });
              await retry;
              await this.uploadFile(path, file).catch((e) => reject(e));
            } else {
              this.totalUploadCount -= 1;
              reject(new Error('Max retry limit has been reached.'));
            }
            return;
          }
          this.totalUploadCount -= 1;
          let errorMessage: string;
          switch (error.code) {
            case 'storage/canceled':
              errorMessage = 'Canceled upload';
              break;
            case 'storage/unauthorized':
              errorMessage = 'You are not authorized to upload this file';
              break;
            default:
              errorMessage = error.message;
          }
          reject(new Error(errorMessage));
        },
        () => {
          this.updateFileFields(file, { state: 'completed' });
          this.totalUploadCount -= 1;
          this.completedCount += 1;
          resolve();
        }
      );
    });
  }
}
export default toNative(Upload);
</script>

<style scoped>
.upload-dropzone {
  display: flex;
  min-height: 120px;
  align-items: center;
  justify-content: center;
  border: 2px dashed #9e9e9e;
  border-radius: 4px;
  cursor: pointer;
  padding: 24px;
  text-align: center;
}

.upload-dropzone--active {
  border-color: #1976d2;
  background: #e3f2fd;
}

.upload-dropzone__input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
}
</style>
