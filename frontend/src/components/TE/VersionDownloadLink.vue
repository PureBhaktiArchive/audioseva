<template>
  <a :href="downloadLink" v-bind="$attrs" @click.stop><slot></slot></a>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';

@Component({
  name: 'VersionDownloadLink',
})
class VersionDownloadLink extends Vue {
  @Prop() taskId!: string;
  @Prop() versionId!: string;

  get downloadLink() {
    return `/te/tasks/${this.taskId}/versions/${this.versionId}/file`;
  }
}
export default toNative(VersionDownloadLink);
</script>

<style scoped></style>
