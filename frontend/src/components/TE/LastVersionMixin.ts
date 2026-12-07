import BaseTaskMixin from '@/components/TE/BaseTaskMixin';
import { Component, mixins, Prop } from 'vue-facing-decorator';

@Component
export default class LastVersionMixin extends mixins(BaseTaskMixin) {
  @Prop() item!: { [key: string]: any };

  get lastVersion() {
    return this.getLastVersion(this.item);
  }

  get lastResolution() {
    return this.lastVersion && this.lastVersion.resolution;
  }

  get lastIsApproved() {
    return this.lastResolution && this.lastResolution.isApproved;
  }
}
