<template>
  <v-checkbox
    v-bind="fieldProps"
    :model-value="getValue()"
    @update:model-value="handleInput"
  ></v-checkbox>
</template>

<script lang="ts">
import { Component, Prop, mixins, toNative } from 'vue-facing-decorator';
import ItemPath from '@/mixins/ItemPath';

@Component({
  name: 'Checkbox',
})
class Checkbox extends mixins(ItemPath) {
  @Prop({ default: () => ({}) })
  fieldProps!: any;

  handleInput(value: unknown) {
    this.updateForm(this.itemPath, value);
  }
}
export default toNative(Checkbox);
</script>

<style scoped></style>
