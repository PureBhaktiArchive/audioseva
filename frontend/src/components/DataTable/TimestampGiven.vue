<template>
  <div>
    {{ timestamp }}
    <p v-if="timestamp && daysPassed" class="subtext">{{ daysPassed }}</p>
  </div>
</template>

<script lang="ts">
import { Component, Prop, mixins, toNative } from 'vue-facing-decorator';
import moment from 'moment';
import FormatTime from '@/mixins/FormatTime';

@Component({
  name: 'TimestampGiven',
})
class TimestampGiven extends mixins(FormatTime) {
  @Prop() item!: any;
  @Prop() value!: any;

  get daysPassed() {
    return this.item.status !== 'Done'
      ? moment(this.item.timestampGiven).from(moment())
      : '';
  }

  get timestamp() {
    if (!this.item.timestampGiven) return '';
    return this.formatTimestamp(this.item.timestampGiven);
  }
}
export default toNative(TimestampGiven);
</script>

<style scoped></style>
