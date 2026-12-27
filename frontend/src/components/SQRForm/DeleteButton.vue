<template>
  <v-icon
    :icon="$icons.delete"
    :color="disabled ? undefined : 'error'"
    :disabled="disabled"
    @click="handleDelete"
  />
</template>

<script lang="ts">
import { Component, Prop, Vue, toNative } from 'vue-facing-decorator';

@Component({
  name: 'DeleteButton',
})
class Button extends Vue {
  @Prop({ default: false }) disabled!: boolean;
  @Prop() item!: any;
  @Prop() updatePath!: string;
  @Prop() removeField!: any;
  @Prop() value!: any;

  handleDelete() {
    // Vuetify blocks pointer events on disabled icons, but keep the guard for
    // programmatic clicks (for example, from tests).
    if (this.disabled) return;
    this.removeField(`${this.updatePath}.${this.item}`);
  }
}
export default toNative(Button);
</script>

<style scoped></style>
