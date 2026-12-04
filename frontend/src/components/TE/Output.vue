<template>
  <div v-if="item.versions" :style="{ paddingTop: '4px' }">
    <div class="pb-2">
      <v-avatar color="blue" size="26">
        <v-icon :icon="$icons.upload" size="14" color="white" />
      </v-avatar>
      <version-download-link
        :task-id="item['.key']"
        :version-id="lastVersion.id"
      >
        Version {{ versionNumber }}
      </version-download-link>
    </div>
    <p class="subtext">{{ timestamp }}</p>
  </div>
</template>

<script lang="ts">
import { Component, mixins, Prop, toNative } from 'vue-facing-decorator';
import LastVersionMixin from '@/components/TE/LastVersionMixin';
import FormatTime from '@/mixins/FormatTime';
import VersionDownloadLink from '@/components/TE/VersionDownloadLink.vue';

@Component({
  name: 'Output',
  components: { VersionDownloadLink },
})
class Output extends mixins(LastVersionMixin, FormatTime) {
  @Prop() item!: any;
  @Prop() value!: string;

  get timestamp() {
    return this.formatTimestamp(this.lastVersion.timestamp);
  }

  get versionNumber() {
    return this.getVersionsCount(this.item);
  }
}
export default toNative(Output);
</script>

<style scoped></style>
