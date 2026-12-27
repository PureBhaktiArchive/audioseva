<template>
  <v-icon
    :icon="$icons.delete"
    :color="buttonProps?.disabled ? undefined : 'error'"
    v-bind="buttonProps"
    @click="handleDelete"
  />
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';

@Component({
  name: 'DeleteButton',
})
class Button extends Vue {
  @Prop() buttonProps!: any;
  @Prop() item!: any;
  @Prop() updatePath!: string;
  @Prop() removeField!: any;
  @Prop() value!: any;

  handleDelete() {
    if (this.buttonProps?.disabled) return;
    this.removeField(`${this.updatePath}.${this.item}`);
  }
}
export default toNative(Button);
</script>

<style scoped></style>
