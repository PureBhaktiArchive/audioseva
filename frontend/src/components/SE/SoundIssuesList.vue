<template>
  <ul>
    <li
      v-for="(value, key, index) in item.soundIssues"
      :key="index"
      :style="{ whiteSpace: 'nowrap' }"
    >
      {{
        `${formatSeconds(value.beginning)}-${formatSeconds(value.ending)} ${
          value.type
        }, ${value.description || ''}`
      }}
    </li>
  </ul>
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';
import moment from 'moment';

@Component({
  name: 'SoundIssuesList',
})
class SoundIssuesList extends Vue {
  @Prop() item!: any;
  @Prop() value!: string;

  formatSeconds(seconds: number) {
    return moment
      .utc(moment.duration(seconds, 'seconds').asMilliseconds())
      .format('mm:ss');
  }
}
export default toNative(SoundIssuesList);
</script>

<style scoped></style>
