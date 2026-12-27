<template>
  <v-textarea
    :model-value="getValue()"
    v-bind="fieldProps"
    @update:model-value="handleInput"
  ></v-textarea>
</template>

<script lang="ts">
import { Component, Prop, mixins, toNative } from 'vue-facing-decorator';
import ItemPath from '@/mixins/ItemPath';

@Component({
  name: 'TextArea',
})
class TextArea extends mixins(ItemPath) {
  @Prop({ default: () => ({}) })
  fieldProps!: any;
  @Prop() itemIndex!: any;

  handleInput(value: string) {
    this.updateForm(this.itemPath, value);
  }
}
export default toNative(TextArea);
</script>

<style scoped></style>
