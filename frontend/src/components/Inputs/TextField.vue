<template>
  <v-text-field
    :model-value="getValue()"
    v-bind="fieldProps"
    @update:model-value="handleInput"
  ></v-text-field>
</template>

<script lang="ts">
import { Component, Prop, mixins, toNative } from 'vue-facing-decorator';
import ItemPath from '@/mixins/ItemPath';

@Component({
  name: 'TextField',
})
class TextField extends mixins(ItemPath) {
  @Prop({ default: () => ({}) })
  fieldProps!: any;
  @Prop() form!: any;

  handleInput(value: string) {
    this.updateForm(this.itemPath, value);
  }
}
export default toNative(TextField);
</script>

<style scoped></style>
