<template>
  <div :style="{ paddingTop: '4px' }">
    <div v-if="lastResolution">
      <div
        class="pb-2"
        :style="{
          display: 'inline-flex',
          alignItems: 'center',
        }"
      >
        <v-avatar size="26" class="mr-2" :color="icon.color">
          <v-icon :icon="icon.icon" size="14" color="white" />
        </v-avatar>
        {{ text }}
      </div>
      <p class="subtext">{{ timestamp }}</p>
    </div>
    <v-btn
      v-else-if="shouldShowReviewButton"
      class="ml-0"
      :to="`tasks/${item['.key']}`"
    >
      Review
    </v-btn>
  </div>
</template>

<script lang="ts">
import { Component, mixins, Prop, toNative } from 'vue-facing-decorator';
import _ from 'lodash';
import LastVersionMixin from '@/components/TE/LastVersionMixin';
import FormatTime from '@/mixins/FormatTime';

@Component({
  name: 'Resolution',
})
class Resolution extends mixins(LastVersionMixin, FormatTime) {
  @Prop() item!: any;
  @Prop() value!: string;
  @Prop({ default: true })
  showReviewButton!: boolean;

  get timestamp() {
    return this.formatTimestamp(this.lastResolution.timestamp);
  }

  get shouldShowReviewButton() {
    return (
      this.showReviewButton &&
      !this.lastResolution &&
      this.lastVersion &&
      this.item.status === 'WIP'
    );
  }

  get icon() {
    return {
      icon: this.lastIsApproved ? this.$icons.check : this.$icons.undo,
      color: this.lastIsApproved ? 'green' : 'red',
    };
  }

  get text() {
    const author = _.get(this.lastResolution || {}, 'author.name', '');
    const feedback = _.get(this.lastResolution || {}, 'feedback', '');
    return `${this.lastIsApproved ? 'Approved' : 'Disapproved'} by ${author}${
      feedback ? `: ${feedback}` : ''
    }`;
  }
}
export default toNative(Resolution);
</script>

<style scoped></style>
